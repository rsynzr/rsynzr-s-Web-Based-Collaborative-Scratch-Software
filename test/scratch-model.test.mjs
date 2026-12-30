import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyOperation, describeLiveTarget, describeTarget, liveBlocks, mergeLists, parseXml, STAGE } from '../shared/scratch-model.js';
import { writeOutBlocks } from '../shared/scratch-project.js';

const sprite = (name, isStage = false) => ({ isStage, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, costumes: [], sounds: [], currentCostume: 0 });
const newProject = () => ({ targets: [sprite('Stage', true), sprite('Cat')] });
const edit = (event, key = 'Cat') => ({ key, event });
const move = (id, steps) => edit({ type: 'create', blockId: id, ids: [id, `${id}n`], xml: `<block type="motion_movesteps" id="${id}" x="10" y="20"><value name="STEPS"><shadow type="math_number" id="${id}n"><field name="NUM">${steps}</field></shadow></value></block>` });
const add = (id) => edit({ type: 'create', blockId: id, ids: [id, `${id}a`, `${id}b`], xml: `<block type="operator_add" id="${id}" x="0" y="0"><value name="NUM1"><shadow type="math_number" id="${id}a"><field name="NUM">1</field></shadow></value><value name="NUM2"><shadow type="math_number" id="${id}b"><field name="NUM">2</field></shadow></value></block>` });
const run = (project, ...operations) => operations.forEach((operation) => applyOperation(project, structuredClone(operation)));

/** Every block must be exactly where its parent says it is. */
function check(target) {
  const { blocks } = target;
  for (const [id, block] of Object.entries(blocks)) {
    if (block.next) assert.equal(blocks[block.next]?.parent, id, 'the next block points back');
    for (const input of Object.values(block.inputs)) for (const inner of input.slice(1)) assert.equal(blocks[inner]?.parent, id, 'a block in an input points back');
    if (!block.parent) { assert.equal(block.topLevel, true); assert.ok(Number.isFinite(block.x) && Number.isFinite(block.y)); continue; }
    const parent = blocks[block.parent];
    assert.ok(parent, 'the parent exists');
    assert.equal(block.topLevel, false);
    assert.ok(parent.next === id || Object.values(parent.inputs).some((input) => input.slice(1).includes(id)), 'the parent knows this block');
  }
}

test('reads the XML of blocks', () => {
  const node = parseXml('<block type="looks_say" id="a&amp;&lt;"><field name="TEXT">x &gt; &#233;&#x1F600;</field><mutation proccode="hi %s" argumentids="[&quot;q&quot;]"/></block>');
  assert.equal(node.attributes.id, 'a&<');
  assert.equal(node.children[0].text, 'x > é😀');
  assert.equal(node.children[1].attributes.argumentids, '["q"]');
  assert.equal(parseXml(''), null);
});

test('connects, covers a default value and shows it again', () => {
  const project = newProject();
  const { blocks } = project.targets[1];
  run(project, move('m1', 10), move('m2', 5), add('s'), edit({ type: 'move', blockId: 'm2', newParentId: 'm1' }), edit({ type: 'move', blockId: 's', newParentId: 'm1', newInputName: 'STEPS' }));
  assert.deepEqual(blocks.m1.inputs.STEPS, [3, 's', 'm1n']);
  assert.equal(blocks.m1.next, 'm2');
  check(project.targets[1]);
  run(project, edit({ type: 'move', blockId: 's', newCoordinate: '50,60' }));
  assert.deepEqual(blocks.m1.inputs.STEPS, [1, 'm1n']);
  assert.deepEqual([blocks.s.x, blocks.s.y, blocks.s.topLevel], [50, 60, true]);
  check(project.targets[1]);
});

test('edits that no longer fit change nothing', () => {
  const project = newProject();
  run(project, move('m1', 10), move('m2', 5), edit({ type: 'move', blockId: 'm2', newParentId: 'm1' }));
  const before = JSON.stringify(project);
  run(project, edit({ type: 'move', blockId: 'm1', newParentId: 'gone' }), edit({ type: 'move', blockId: 'm1', newParentId: 'm2' }), edit({ type: 'delete', blockId: 'gone', ids: ['gone'] }),
    edit({ type: 'change', blockId: 'gone', element: 'field', name: 'NUM', newValue: '3' }), edit({ type: 'change', blockId: 'm1', element: 'field', name: 'NOPE', newValue: '3' }), move('m1', 99), edit({ type: 'move', blockId: 'm1' }, 'No such sprite'));
  assert.equal(JSON.stringify(project), before);
});

test('a block that someone added to a stack survives when the stack is deleted at the same moment', () => {
  const project = newProject();
  run(project, move('m1', 10), move('mine', 5), edit({ type: 'move', blockId: 'mine', newParentId: 'm1' }), edit({ type: 'delete', blockId: 'm1', ids: ['m1', 'm1n'] }));
  const { blocks } = project.targets[1];
  assert.deepEqual(Object.keys(blocks).sort(), ['mine', 'minen']);
  check(project.targets[1]);
});

test('variables, broadcasts and comments', () => {
  const project = newProject();
  run(project, edit({ type: 'var_create', varId: 'v', varName: 'score', varType: '', isLocal: false }), edit({ type: 'var_create', varId: 'w', varName: 'score', varType: '', isLocal: false }), edit({ type: 'var_create', varId: 'l', varName: 'mine', varType: 'list', isLocal: true }),
    edit({ type: 'create', blockId: 'r', ids: ['r'], xml: '<block type="data_variable" id="r" x="1" y="2"><field name="VARIABLE" id="v" variabletype="">score</field></block>' }),
    edit({ type: 'var_rename', varId: 'v', oldName: 'score', newName: 'points' }), edit({ type: 'comment_create', commentId: 'c', blockId: 'r', text: 'hello', xy: { x: 1, y: 2 }, width: 100, height: 80, minimized: false }),
    edit({ type: 'comment_change', commentId: 'c', newContents: { text: 'bye' } }));
  const [stage, cat] = project.targets;
  assert.deepEqual(stage.variables, { v: ['points', 0] });
  assert.deepEqual(cat.lists, { l: ['mine', []] });
  assert.deepEqual(cat.blocks.r.fields.VARIABLE, ['points', 'v']);
  assert.equal(cat.comments.c.text, 'bye');
  run(project, edit({ type: 'delete', blockId: 'r', ids: ['r'] }), edit({ type: 'var_delete', varId: 'v' }));
  assert.deepEqual([cat.blocks, cat.comments, stage.variables], [{}, {}, {}]);
});

test('sprites are added, changed and removed', () => {
  const project = newProject();
  run(project, { kind: 'target', action: 'upsert', key: 'Dog', isNew: true, target: sprite('Dog') }, { kind: 'target', action: 'upsert', key: 'Dog', fields: ['x', 'name'], target: { name: 'Wolf', x: 5, y: 9, blocks: { bad: 1 } } });
  assert.deepEqual([project.targets[2].name, project.targets[2].x, project.targets[2].y, project.targets[2].blocks], ['Wolf', 5, undefined, {}]);
  run(project, { kind: 'target', action: 'delete', key: 'Wolf' }, { kind: 'target', action: 'delete', key: STAGE });
  assert.equal(project.targets.length, 2);
});

test('costumes that two people changed at once', () => {
  const list = (text) => text.split(' ').filter(Boolean).map((item) => ({ name: item.split(':')[0], assetId: item.split(':')[1] || '0' }));
  const merge = (base, mine, theirs) => mergeLists(list(base), list(mine), list(theirs)).map(({ name, assetId }) => (assetId === '0' ? name : `${name}:${assetId}`)).join(' ');
  assert.equal(merge('a b', 'a:1 b', 'a b:2'), 'a:1 b:2', 'each drew in another one');
  assert.equal(merge('a b', 'a:1 b', 'a:2 b'), 'a:1 b', 'both drew in the same one: the later one stays');
  assert.equal(merge('a', 'a c', 'a d'), 'a d c', 'both added one');
  assert.equal(merge('a', 'a c:1', 'a c:2'), 'a c:2 c2:1', 'both used the same name for a new one');
  assert.equal(merge('a b c', 'a c', 'a:1 b c'), 'a:1 c', 'one was removed, another one changed');
  assert.equal(merge('a b', 'a', 'a b:1'), 'a b:1', 'removed while someone drew in it: the drawing stays');
  assert.equal(merge('a b', 'b a', 'a:1 b'), 'b a:1', 'another order');
  assert.equal(merge('a b', 'a', 'b'), 'a', 'a sprite always keeps a costume');
  assert.equal(merge('a a', 'a a b', 'a'), 'a a b', 'names that are used twice are left alone');
});

test('two thousand random edits keep every program whole, and everyone gets the same one', () => {
  let state = 7;
  const pick = (limit) => { state = (Math.imul(state, 1103515245) + 12345) >>> 0; return (state >>> 8) % limit; };
  const [server, late] = [newProject(), newProject()];
  const log = [];
  for (let i = 0; i < 2000; i += 1) {
    // Ids are picked from everything that ever existed, so many edits are about blocks that are gone.
    const id = () => `${['m', 's'][pick(2)]}${pick(60)}`;
    const made = pick(60);
    const operation = [() => move(`m${made}`, pick(99)), () => add(`s${made}`), () => edit({ type: 'move', blockId: id(), newParentId: id() }), () => edit({ type: 'move', blockId: id(), newParentId: id(), newInputName: ['STEPS', 'NUM1', 'NUM2'][pick(3)] }),
      () => edit({ type: 'move', blockId: id(), newCoordinate: `${pick(400)},${pick(400)}` }), () => edit({ type: 'delete', blockId: id(), ids: [id(), id()] }), () => edit({ type: 'change', blockId: `m${pick(60)}n`, element: 'field', name: 'NUM', newValue: String(pick(1000)) })][pick(7)]();
    log.push(operation);
    run(server, operation);
    check(server.targets[1]);
  }
  run(late, ...log);
  assert.ok(Object.keys(server.targets[1].blocks).length > 20);
  assert.deepEqual(describeTarget(late.targets[1]), describeTarget(server.targets[1]));
  // The same program in the form of the Scratch VM is described with the same words.
  const live = { blocks: { _blocks: liveBlocks(server.targets[1]) }, variables: {}, comments: {} };
  assert.deepEqual(describeLiveTarget(live), describeTarget(server.targets[1]));
});

test('writes shortened blocks out in full', () => {
  const target = { blocks: { a: { opcode: 'motion_movesteps', inputs: { STEPS: [3, [12, 'score', 'v'], [4, '10']] }, fields: {} }, b: [13, 'list', 'l', 5, 6] } };
  writeOutBlocks(target, (block, input, covered) => `${block}.${input}${covered ? '.under' : ''}`);
  assert.deepEqual(target.blocks.a.inputs.STEPS, [3, 'a.STEPS', 'a.STEPS.under']);
  assert.deepEqual(target.blocks['a.STEPS'].fields.VARIABLE, ['score', 'v']);
  assert.deepEqual([target.blocks['a.STEPS'].shadow, target.blocks['a.STEPS.under'].shadow, target.blocks['a.STEPS.under'].fields.NUM[0]], [false, true, '10']);
  assert.deepEqual([target.blocks.b.opcode, target.blocks.b.x, target.blocks.b.topLevel], ['data_listcontents', 5, true]);
});
