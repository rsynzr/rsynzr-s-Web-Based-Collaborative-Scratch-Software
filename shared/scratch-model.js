// The rules by which edits change a Scratch project. The server and every browser use these same rules on plain data, in the
// same order, so they always hold the same project. An edit that makes no sense any more, because someone else removed the
// block it is about, changes nothing.
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
export const STAGE = '\u0000stage';
export const keyOf = (target) => (target.isStage ? STAGE : target.name);
export const findTarget = (project, key) => project.targets.find((target) => keyOf(target) === key);
const NAMED = { VARIABLE: 'variables', LIST: 'lists', BROADCAST_OPTION: 'broadcasts' };
const KINDS = { '': 'variables', list: 'lists', broadcast_msg: 'broadcasts' };
const CORE = new Set(['argument', 'colour', 'control', 'data', 'event', 'looks', 'math', 'motion', 'operator', 'procedures', 'sensing', 'sound', 'text']);

// ---- the XML that blocks travel in ----------------------------------------------------------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (text) => text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, code) => {
  if (code[0] !== '#') return ENTITIES[code] ?? whole;
  const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
  return point > 0 && point < 0x110000 ? String.fromCodePoint(point) : '';
});
/** @returns {{name: string, attributes: Record<string, string>, children: object[], text: string}|null} */
export function parseXml(source) {
  const root = { name: '', attributes: {}, children: [], text: '' };
  const open = [root];
  const pattern = /<\/([\w:-]+)\s*>|<([\w:-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (const [, closing, name, attributes, empty, text] of source.matchAll(pattern)) {
    const top = open.at(-1);
    if (text !== undefined) top.text += decode(text);
    else if (closing) { if (open.length > 1) open.pop(); } else if (name) {
      const node = { name: name.toLowerCase(), attributes: {}, children: [], text: '' };
      for (const [, key, double, single] of attributes.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) if (key !== '__proto__') node.attributes[key] = decode(double ?? single);
      top.children.push(node);
      if (!empty) open.push(node);
      if (open.length > 600) return null;
    }
  }
  return root.children[0] || null;
}

function mutationOf(node) {
  return { tagName: node.name, children: node.children.map(mutationOf), ...node.attributes };
}

/** Turns <block> into the form of project.json. */
function readBlocks(node, parent, found) {
  const { id, type, x, y } = node.attributes;
  if (!id || id === '__proto__' || !type) return null;
  const block = { opcode: type, next: null, parent, inputs: {}, fields: {}, shadow: node.name === 'shadow', topLevel: !parent };
  if (!parent) Object.assign(block, { x: Math.round(Number(x)) || 0, y: Math.round(Number(y)) || 0 });
  found[id] = block;
  for (const child of node.children) {
    const inner = child.children.find((part) => part.name === 'block');
    const shadow = child.children.find((part) => part.name === 'shadow');
    const { name } = child.attributes;
    if (child.name === 'field') block.fields[name] = own(child.attributes, 'id') ? [child.text, child.attributes.id] : [child.text];
    else if (child.name === 'comment') block.comment = child.attributes.id;
    else if (child.name === 'mutation') block.mutation = mutationOf(child);
    else if (child.name === 'next') block.next = inner ? readBlocks(inner, id, found) : null;
    else if (child.name === 'value' || child.name === 'statement') {
      const covered = shadow ? readBlocks(shadow, id, found) : null;
      const shown = inner ? readBlocks(inner, id, found) : covered;
      if (shown) block.inputs[name] = shown === covered ? [1, shown] : covered ? [3, shown, covered] : [2, shown];
    }
  }
  return id;
}

// ---- moving blocks --------------------------------------------------------------------------
/** Everything that hangs on a block: inputs, what is under them, and the blocks below. */
function family(blocks, id, found = new Set()) {
  const waiting = [id];
  while (waiting.length) {
    const current = waiting.pop();
    const block = own(blocks, current) && blocks[current];
    if (!block || found.has(current)) continue;
    found.add(current);
    if (block.next) waiting.push(block.next);
    for (const input of Object.values(block.inputs)) waiting.push(...input.slice(1).filter(Boolean));
  }
  return found;
}

function detach(blocks, id) {
  const block = blocks[id];
  const parent = block.parent && blocks[block.parent];
  if (parent) {
    if (parent.next === id) parent.next = null;
    for (const [name, input] of Object.entries(parent.inputs)) {
      if (input[1] !== id) continue;
      // The default value under it shows again.
      if (input[0] === 3 && blocks[input[2]]) parent.inputs[name] = [1, input[2]]; else if (input[0] === 2) delete parent.inputs[name];
    }
  }
  block.parent = null;
}

function toTop(blocks, id, x, y) {
  Object.assign(blocks[id], { parent: null, topLevel: true, x: Math.round(x ?? blocks[id].x ?? 0), y: Math.round(y ?? blocks[id].y ?? 0) });
}
/** Where a stack is on the workspace. */
function placeOf(blocks, id) {
  let block = blocks[id];
  for (let i = 0; block?.parent && blocks[block.parent] && i < 5000; i += 1) block = blocks[block.parent];
  return { x: block?.x || 0, y: block?.y || 0 };
}

function move(blocks, event) {
  const id = event.blockId;
  if (!own(blocks, id)) return;
  const block = blocks[id];
  const parentId = event.newParentId;
  if (parentId === undefined || parentId === null) {
    const [x, y] = String(event.newCoordinate || '').split(',').map(Number);
    if (block.shadow && block.parent) return;
    const at = placeOf(blocks, id);
    detach(blocks, id);
    toTop(blocks, id, Number.isFinite(x) ? x : at.x, Number.isFinite(y) ? y : at.y);
    return;
  }
  if (!own(blocks, parentId) || family(blocks, id).has(parentId)) return;
  const parent = blocks[parentId];
  const name = event.newInputName;
  const before = name ? parent.inputs[name] : null;
  const occupant = name ? before?.[1] : parent.next;
  if (occupant === id) return;
  detach(blocks, id);
  if (occupant && own(blocks, occupant) && !blocks[occupant].shadow) {
    // Its place is taken: it moves aside, with everything on it.
    const { x, y } = placeOf(blocks, parentId);
    toTop(blocks, occupant, x + 40, y + 40);
  }
  Object.assign(block, { parent: parentId, topLevel: false });
  delete block.x;
  delete block.y;
  if (!name) { parent.next = id; return; }
  const covered = before && (before[0] === 1 ? before[1] : before[0] === 3 ? before[2] : null);
  if (block.shadow) { if (covered && covered !== id) delete blocks[covered]; parent.inputs[name] = [1, id]; } else parent.inputs[name] = covered && blocks[covered]?.shadow ? [3, id, covered] : [2, id];
}

function remove(target, event) {
  const { blocks } = target;
  const id = event.blockId;
  if (!own(blocks, id) || blocks[id].shadow) return;
  const { x, y } = placeOf(blocks, id);
  const group = family(blocks, id);
  // Blocks that the person who deleted this did not see, because someone just added them, stay.
  const seen = new Set(Array.isArray(event.ids) ? event.ids : group);
  const kept = new Set();
  let step = 0;
  for (const other of group) {
    if (seen.has(other) || kept.has(other) || blocks[other].shadow) continue;
    if (group.has(blocks[other].parent) && !seen.has(blocks[other].parent) && !blocks[blocks[other].parent].shadow) continue; // stays on its parent
    detach(blocks, other);
    toTop(blocks, other, x + 40 + step, y + 40 + step);
    step += 30;
    for (const member of family(blocks, other)) kept.add(member);
  }
  detach(blocks, id);
  for (const other of family(blocks, id)) {
    const comment = target.comments?.[blocks[other].comment];
    if (comment) delete target.comments[blocks[other].comment];
    delete blocks[other];
  }
}

// ---- everything else ------------------------------------------------------------------------
const stageOf = (project) => project.targets.find((target) => target.isStage);
function variableName(project, target, id) {
  for (const owner of [target, stageOf(project)]) for (const kind of ['variables', 'lists', 'broadcasts']) if (owner?.[kind] && own(owner[kind], id)) return kind === 'broadcasts' ? owner[kind][id] : owner[kind][id][0];
  return undefined;
}

function change(project, target, event) {
  const block = own(target.blocks, event.blockId) && target.blocks[event.blockId];
  if (!block) return;
  if (event.element === 'mutation') {
    const node = parseXml(String(event.newValue || ''));
    if (node) block.mutation = mutationOf(node);
  } else if (event.element === 'field' && own(block.fields, event.name)) {
    if (NAMED[event.name]) {
      const name = variableName(project, target, event.newValue);
      if (name !== undefined) block.fields[event.name] = [name, event.newValue];
      return;
    }
    block.fields[event.name] = [event.newValue];
    const parent = block.opcode === 'sensing_of_object_menu' ? target.blocks[block.parent] : null;
    if (parent?.fields.PROPERTY) parent.fields.PROPERTY = [event.newValue === '_stage_' ? 'backdrop #' : 'x position'];
  }
}

function changeVariable(project, target, event) {
  const id = event.varId;
  if (typeof id !== 'string' || id === '__proto__') return;
  const stage = stageOf(project);
  if (event.type === 'var_create') {
    const kind = KINDS[event.varType || ''];
    const name = String(event.varName ?? '').slice(0, 200);
    if (!kind) return;
    const local = event.isLocal && !target.isStage && !event.isCloud;
    if (variableName(project, local ? target : stage, id) !== undefined) return;
    if (!local && project.targets.some((other) => Object.values(other[kind] || {}).some((entry) => (kind === 'broadcasts' ? entry : entry[0]) === name))) return;
    ((local ? target : stage)[kind] ||= {})[id] = kind === 'broadcasts' ? name : [name, kind === 'lists' ? [] : 0];
    return;
  }
  const holder = ['variables', 'lists', 'broadcasts'].some((kind) => target[kind] && own(target[kind], id)) ? target : stage;
  for (const kind of ['variables', 'lists', 'broadcasts']) {
    if (!holder[kind] || !own(holder[kind], id)) continue;
    if (event.type === 'var_delete') { delete holder[kind][id]; continue; }
    const name = String(event.newName ?? '').slice(0, 200);
    if (kind === 'broadcasts') holder[kind][id] = name; else holder[kind][id][0] = name;
    for (const user of holder.isStage ? project.targets : [holder]) {
      for (const block of Object.values(user.blocks)) for (const field of Object.keys(NAMED)) if (block.fields?.[field]?.[1] === id) block.fields[field] = [name, id];
    }
  }
}

function changeComment(target, event) {
  const id = event.commentId;
  if (typeof id !== 'string' || id === '__proto__') return;
  const comments = (target.comments ||= {});
  const number = (value, usual) => (Number.isFinite(value) ? value : usual);
  if (event.type === 'comment_create') {
    if (own(comments, id)) return;
    const block = event.blockId ? own(target.blocks, event.blockId) && target.blocks[event.blockId] : null;
    if (event.blockId && !block) return;
    comments[id] = { blockId: event.blockId || null, x: number(event.xy?.x, null), y: number(event.xy?.y, null), width: number(event.width, 200), height: number(event.height, 200), minimized: Boolean(event.minimized), text: String(event.text || '').slice(0, 8000) };
    if (block) block.comment = id;
    return;
  }
  if (!own(comments, id)) return;
  const comment = comments[id];
  if (event.type === 'comment_delete') {
    if (comment.blockId && target.blocks[comment.blockId]) delete target.blocks[comment.blockId].comment;
    delete comments[id];
  } else if (event.type === 'comment_move') {
    const [x, y] = String(event.newCoordinate || '').split(',').map(Number);
    if (Number.isFinite(x) && Number.isFinite(y)) Object.assign(comment, { x, y });
  } else {
    const next = event.newContents || {};
    if (own(next, 'minimized')) comment.minimized = Boolean(next.minimized);
    if (own(next, 'width') && own(next, 'height')) Object.assign(comment, { width: number(next.width, 200), height: number(next.height, 200) });
    if (own(next, 'text')) comment.text = String(next.text).slice(0, 8000);
  }
}

/** Kinds of block edits. */
export const EDITS = new Set(['create', 'delete', 'change', 'move', 'var_create', 'var_delete', 'var_rename', 'comment_create', 'comment_delete', 'comment_change', 'comment_move']);

function applyEdit(project, { key, event, extensionURL }) {
  const target = findTarget(project, key);
  if (!target) return;
  const { blocks } = target;
  if (event.type === 'create') {
    const found = {};
    const node = parseXml(String(event.xml || ''));
    if (!node || !['block', 'shadow'].includes(node.name)) return;
    readBlocks(node, null, found);
    if (Object.keys(found).some((id) => own(blocks, id))) return;
    Object.assign(blocks, found);
    for (const { opcode } of Object.values(found)) {
      const extension = opcode.slice(0, opcode.indexOf('_'));
      if (!extension || CORE.has(extension)) continue;
      project.extensions ||= [];
      if (!project.extensions.includes(extension)) project.extensions.push(extension);
      if (extensionURL && event.xml.includes(`type="${extension}_`)) (project.extensionURLs ||= {})[extension] ||= extensionURL;
    }
  } else if (event.type === 'delete') remove(target, event);
  else if (event.type === 'move') move(blocks, event);
  else if (event.type === 'change') change(project, target, event);
  else if (event.type.startsWith('var_')) changeVariable(project, target, event);
  else if (event.type.startsWith('comment_')) changeComment(target, event);
}

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/**
 * Two people changed the costumes (or sounds) of one sprite at once: keeps the changes of both.
 * @param {{name: string}[]} base what both started from
 */
export function mergeLists(base, mine, theirs) {
  if (same(base, theirs) || same(mine, theirs)) return mine;
  if (same(base, mine)) return theirs;
  const [was, my, their] = [base, mine, theirs].map((list) => new Map(list.map((item) => [item.name, item])));
  if (was.size < base.length || my.size < mine.length || their.size < theirs.length) return mine; // names used twice cannot be matched
  const names = same([...their.keys()], [...was.keys()]) ? [...my.keys(), ...their.keys()] : [...their.keys(), ...my.keys()];
  const used = new Set(names);
  const result = [];
  for (const name of new Set(names)) {
    const changedByMe = my.has(name) && !same(my.get(name), was.get(name));
    const changedByThem = their.has(name) && !same(their.get(name), was.get(name));
    if (changedByThem && changedByMe && !was.has(name) && !same(my.get(name), their.get(name))) {
      // Both added something with this name.
      let other = 2;
      while (used.has(`${name}${other}`)) other += 1;
      used.add(`${name}${other}`);
      result.push(their.get(name), { ...my.get(name), name: `${name}${other}` });
    } else if (changedByMe) result.push(my.get(name));
    else if (their.has(name) && (my.has(name) || changedByThem)) result.push(their.get(name));
  }
  return result.length ? result : mine;
}

/** A sprite was added, removed or changed. Its blocks and variables have edits of their own. */
function applySprite(project, { action, key, target, fields, isNew }) {
  const index = project.targets.findIndex((other) => keyOf(other) === key);
  if (action === 'delete') { if (index >= 0 && !project.targets[index].isStage) project.targets.splice(index, 1); return; }
  if (isNew) {
    if (index < 0) project.targets.push({ variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, ...target, isStage: false });
    return;
  }
  if (index < 0) return;
  for (const [field, value] of Object.entries(target)) {
    if (['blocks', 'comments', 'variables', 'lists', 'broadcasts', 'isStage', '__proto__'].includes(field) || (Array.isArray(fields) && !fields.includes(field))) continue;
    if (field === 'name' && (project.targets[index].isStage || project.targets.some((other) => other.name === value))) continue;
    project.targets[index][field] = value;
  }
  const changed = project.targets[index];
  if (changed.currentCostume >= changed.costumes.length) changed.currentCostume = Math.max(0, changed.costumes.length - 1);
}

/** Applies one numbered change. A change that no longer fits does nothing; a damaged one is reported and stops halfway, everywhere alike. */
export function applyOperation(project, operation) {
  try { if (operation.kind === 'target') applySprite(project, operation); else applyEdit(project, operation); } catch (error) { console.error('A change could not be applied:', operation.event?.type || operation.action, error); }
}

// ---- comparing ------------------------------------------------------------------------------
const row = (id, opcode, parent, next, inputs, fields) => [id, opcode, parent || '', next || '', ...inputs.sort(), ...fields.sort()].join('|');
/** The program of one sprite as sorted text. Defaults that lie under another block are not visible and not listed. */
export function describeTarget(target) {
  const rows = [];
  const covered = new Set(Object.values(target.blocks).flatMap((block) => Object.values(block.inputs).filter((input) => input[0] === 3).map((input) => input[2])));
  for (const [id, block] of Object.entries(target.blocks)) {
    if (covered.has(id)) continue;
    rows.push(row(id, block.opcode, block.shadow ? '' : block.parent, block.next, Object.entries(block.inputs).filter(([, input]) => input[1]).map(([name, input]) => `${name}=${input[1]}`),
      Object.entries(block.fields).map(([name, [value, valueId]]) => `${name}=${valueId ?? ''}:${value}`)));
  }
  for (const [type, kind] of Object.entries(KINDS)) for (const [id, entry] of Object.entries(target[kind] || {})) rows.push(`var|${id}|${kind === 'broadcasts' ? entry : entry[0]}|${type}`);
  for (const [id, comment] of Object.entries(target.comments || {})) rows.push(`comment|${id}|${comment.blockId || ''}|${comment.text}${comment.extraText || ''}`);
  return rows.sort();
}
/** The same description of a sprite that lives in the Scratch VM. */
export function describeLiveTarget(target) {
  const rows = [];
  const blocks = target.blocks._blocks;
  const inputsOf = (block) => Object.values(block.inputs).map((input) => ({ name: input.name, block: input.block || input.shadow, shadow: input.shadow })).filter((input) => input.block);
  const covered = new Set(Object.values(blocks).flatMap((block) => inputsOf(block).filter((input) => input.shadow && input.shadow !== input.block).map((input) => input.shadow)));
  for (const block of Object.values(blocks)) {
    if (covered.has(block.id)) continue;
    rows.push(row(block.id, block.opcode, block.shadow ? '' : block.parent, block.next, inputsOf(block).map((input) => `${input.name}=${input.block}`), Object.values(block.fields).map((field) => `${field.name}=${field.id ?? ''}:${field.value}`)));
  }
  for (const variable of Object.values(target.variables)) rows.push(`var|${variable.id}|${variable.name}|${variable.type}`);
  for (const [id, comment] of Object.entries(target.comments)) rows.push(`comment|${id}|${comment.blockId || ''}|${comment.text}`);
  return rows.sort();
}

/** A sprite's blocks in the form that the Scratch VM keeps in memory. */
export function liveBlocks(target) {
  return Object.fromEntries(Object.entries(target.blocks).map(([id, block]) => [id, {
    id, opcode: block.opcode, next: block.next, parent: block.parent, shadow: block.shadow, topLevel: block.topLevel, ...(block.topLevel && { x: block.x, y: block.y }),
    inputs: Object.fromEntries(Object.entries(block.inputs).map(([name, input]) => [name, { name, block: input[1], shadow: input[0] === 1 ? input[1] : input[0] === 3 ? input[2] : null }])),
    fields: Object.fromEntries(Object.entries(block.fields).map(([name, [value, valueId]]) => [name, { name, value, ...(valueId !== undefined && valueId !== null && { id: valueId }), ...(NAMED[name] && { variableType: { VARIABLE: '', LIST: 'list', BROADCAST_OPTION: 'broadcast_msg' }[name] }) }])),
    ...(block.mutation && { mutation: block.mutation }), ...(block.comment && { comment: block.comment })
  }]));
}
