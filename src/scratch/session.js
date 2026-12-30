// The Scratch side of a workspace: TurboWarp's editor, live block edits, sprite sync and saving.
//
// The server numbers every edit. This browser keeps a plain copy of the project (`model`) that applies numbered edits with
// the same rules as the server. The editor runs ahead of it with my own edits. When nothing is waiting any more and the
// two differ, because people changed the same blocks at once, the editor takes over the model.
import { applyOperation, describeLiveTarget, describeTarget, EDITS, findTarget, keyOf as modelKey, liveBlocks, STAGE } from '../../shared/scratch-model.js';
import { assetsOf } from '../../shared/scratch-project.js';
import { api } from '../lib/api.js';
import { fileName, save as saveFile, toast } from '../lib/ui.js';
import { createExtras } from './extras.js';
import { asArchive, originals, readProject, sendAssets } from './project.js';
import { createTargetSync } from './target-sync.js';
import { mountTurboWarp } from './tw-editor.js';

const BUILT_IN_EXTENSIONS = new Set(['pen', 'music', 'videoSensing', 'text2speech', 'translate', 'makeymakey', 'microbit', 'ev3', 'boost', 'wedo2', 'gdxfor', 'tw']);
const MAX_FILE = 60 * 1024 * 1024;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

export function createScratchSession({ roomId, root, collab, role, setStatus, projectName, renamed }) {
  const clientKey = crypto.randomUUID();
  const path = `/api/projects/${roomId}`;
  let blocks = null; // the TurboWarp editor's own Blockly
  let workspace = null;
  let vm = null;
  let frame = null;
  let targetSync = null;
  let extras = null;

  let revision = null; // changes when another project is opened here
  let sequence = 0; // last edit applied here
  let model = null; // the shared project as plain data
  let pending = new Map(); // my edits that the server has not stored yet
  let incoming = []; // numbered edits, waiting for their turn
  let ownIds = new Set(); // numbered edits of mine that are already visible here
  let held = []; // edits in a new sprite that is still being shared

  let online = false;
  let empty = false; // nobody has opened this workspace before
  let ready = false; // the shared project is loaded and edits are shared
  let loading = false;
  let applying = false; // changes made by this code, not by the person
  let busyApplying = false;
  let retryTimer = null;
  let failures = 0;
  let compareTimer = null;
  let doubtful = new Set(); // sprites to compare with the model

  let myLock = null;
  const locks = new Map();
  const drags = new Map();
  const movable = new Map();
  let dragFrame = null;

  const viewing = () => role() === 'viewer';
  /** Sprites are known by name between browsers, because everyone may have them in another order. */
  const targetId = () => (!vm?.editingTarget || vm.editingTarget.isStage ? 'stage' : `sprite:${targetSync?.sharedKey(vm.editingTarget.id) ?? vm.editingTarget.getName()}`);

  function showStatus() {
    if (loading) setStatus('loading');
    else if (!online || !ready) setStatus(empty && viewing() ? 'waiting' : 'offline');
    else if (viewing()) setStatus('viewing');
    else setStatus(pending.size || held.length ? 'saving' : 'saved');
  }

  // ---- editor -------------------------------------------------------------------------------
  async function mount() {
    ({ vm, workspace, ScratchBlocks: blocks, frame } = await mountTurboWarp(root));

    // Every local block edit passes through the VM, so it is captured there.
    const proto = Object.getPrototypeOf(vm.editingTarget.blocks);
    const listen = proto.blocklyListen;
    proto.blocklyListen = function (event) {
      const target = vm.editingTarget;
      // Switching sprites sends "create" again for blocks that already exist.
      const echo = (event.type === 'create' && this._blocks[event.blockId]) ||
        (event.type === 'var_create' && target?.lookupVariableById(event.varId)) ||
        (event.type === 'comment_create' && target?.comments[event.commentId]);
      listen.call(this, event);
      if (!echo && !applying && this === target?.blocks) shareEdit(event);
    };

    // "New" and "Load from your computer" in TurboWarp's File menu replace the project for everyone.
    const loadProject = vm.loadProject.bind(vm);
    vm.loadProject = async (input) => {
      if (applying) return loadProject(input);
      const share = ready && !viewing();
      ready = false;
      try {
        const result = await loadProject(input);
        if (share) await publish();
        return result;
      } catch (error) {
        void loadShared();
        throw error;
      }
    };

    targetSync = createTargetSync(vm, roomId, {
      post: (change) => api(`${path}/target`, { body: { ...change, revision, clientKey } }),
      // The copy of the sprite that is sent now contains these edits.
      reading: (id) => { held = held.filter((edit) => edit.sprite !== id); }
    });
    setInterval(() => { void shareTargets().catch((error) => { if (![409, 422].includes(error.status)) toast(error.message, 'bad'); }); }, 700);
    setInterval(() => { followSelection(); collab.drawCursors(toScreen); }, 80);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseLock(); });
    vm.on('targetsUpdate', () => setTimeout(() => { showLocks(); applyIncoming(); }));
    extras = createExtras(vm, (changes) => api(`${path}/extras`, { body: { ...changes, revision } }));
    setInterval(() => { if (ready && online && !viewing() && settled()) void extras.share().catch((error) => console.warn('Could not share variables:', error.message)); }, 3000);
    frame.contentWindow.addEventListener('pointermove', sendCursor, { passive: true, capture: true });
    frame.contentWindow.addEventListener('pointerdown', () => window.dispatchEvent(new Event('blur')), { passive: true, capture: true });
    showRole();
    if (online) void loadShared();
  }

  function showRole() {
    if (!frame) return;
    workspace.options.readOnly = viewing();
    frame.contentDocument.body.classList.toggle('viewing', viewing());
    if (viewing()) releaseLock();
    showStatus();
  }

  // ---- opening and replacing the project ----------------------------------------------------
  async function loadShared() {
    if (!vm || !online || loading) return;
    clearTimeout(retryTimer);
    if (empty) {
      // Nobody has opened this workspace before: the editor's starting project becomes the shared one.
      if (viewing()) showStatus(); else await publish();
      return;
    }
    loading = true;
    ready = false;
    setStatus('loading');
    try {
      const shared = await api(`${path}/project`);
      if (!shared.project) { empty = true; revision = shared.revision; loading = false; await loadShared(); return; }
      const archive = await asArchive(roomId, shared.project);
      const selected = vm.editingTarget?.getName();
      applying = true;
      await vm.loadProject(archive);
      const previous = originals(vm).find((target) => target.getName() === selected);
      if (previous) vm.setEditingTarget(previous.id);
      if (shared.revision !== revision) pending.clear();
      ({ revision, sequence, project: model } = shared);
      targetSync.reset();
      extras.reset();
      held = [];
      ownIds.clear();
      doubtful = new Set(model.targets.map(modelKey));
      // My edits that are not numbered yet are gone from the screen now; they are drawn when the server numbers them.
      for (const operation of pending.values()) operation.redraw = true;
      incoming = incoming.filter((edit) => edit.revision === revision && edit.sequence > sequence);
      applying = false;
      loading = false;
      ready = true;
      failures = 0;
      applyIncoming();
      for (const operation of pending.values()) collab.send(operation);
      showRole();
    } catch (error) {
      console.error('Could not open the shared project:', error);
      loading = false;
      failures += 1;
      if (failures > 1) toast('The project could not be opened. Trying again…', 'bad');
      retryTimer = setTimeout(() => { void loadShared(); }, Math.min(15_000, 1000 * 2 ** failures));
    } finally {
      applying = false;
      loading = false;
      showStatus();
    }
  }

  /** After a short interruption only the missed edits are fetched, so the editor stays as it is. */
  async function catchUp() {
    try {
      const missed = await api(`${path}/project?revision=${revision}&since=${sequence}`);
      if (missed.project || missed.revision !== revision) throw new Error('Too much changed.');
      ready = true;
      const known = new Set(incoming.map((edit) => edit.id));
      incoming = [...incoming, ...missed.edits.filter((edit) => !known.has(edit.id))].sort((a, b) => a.sequence - b.sequence);
      applyIncoming();
      for (const operation of pending.values()) collab.send(operation);
      showStatus();
    } catch { void loadShared(); }
  }

  /** Makes what is in the editor right now the shared project. The old one stays in the version history. */
  async function publish(name) {
    loading = true;
    ready = false;
    setStatus('saving');
    try {
      const project = readProject(vm);
      extras.reset();
      await sendAssets(roomId, vm, assetsOf(project.targets));
      const result = await api(`${path}/replace`, { body: { project, name, revision, clientKey } });
      ({ revision, sequence } = result);
      model = project;
      pending.clear();
      held = [];
      incoming = [];
      ownIds.clear();
      targetSync.reset();
      empty = false;
      ready = true;
      failures = 0;
      renamed(result.name);
      return true;
    } catch (error) {
      if (error.status !== 409) toast(error.message, 'bad');
      empty = false;
      // Someone else was first: open theirs.
      setTimeout(() => { void loadShared(); }, error.status === 409 ? 0 : 3000);
      return false;
    } finally {
      loading = false;
      showStatus();
    }
  }

  async function importFile(file) {
    if (file.size > MAX_FILE) throw new Error('The project file must be smaller than 60 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer()); // the editor lives in a frame and does not recognise a plain buffer from here
    ready = false;
    applying = true;
    try { await vm.loadProject(bytes); } catch (error) {
      console.error('Could not open the file:', error);
      setTimeout(() => { void loadShared(); });
      throw new Error('This file could not be opened. Is it a Scratch project?');
    } finally { applying = false; }
    if (await publish(file.name.replace(/\.sb[23]?$/i, ''))) toast('Project opened for everyone.');
  }

  const settled = () => ready && !pending.size && !incoming.length && !held.length && !busyApplying && targetSync.complete();

  /** The server has the finished project already; this puts a moment with a name in the history. */
  async function saveVersion(note) {
    await shareTargets().catch(() => {});
    for (let i = 0; i < 50 && !settled(); i += 1) await wait(100);
    if (!settled()) return false;
    await extras.share().catch(() => {});
    await api(`${path}/versions`, { body: { note } });
    return true;
  }

  // ---- sprites, costumes and sounds ---------------------------------------------------------
  async function shareTargets() {
    if (targetSync && ready && online && !loading && !busyApplying && !viewing()) { await targetSync.flush(); releaseHeld(); }
  }

  // ---- block edits --------------------------------------------------------------------------
  function shareEdit(event) {
    if (!ready || applying || viewing() || event.isUiEvent || !EDITS.has(event.type)) return;
    const json = event.toJson();
    // Scratch's own text form of comments leaves out most of what is needed.
    if (event.type === 'comment_create') Object.assign(json, { xml: undefined, text: event.text, xy: event.xy, width: event.width, height: event.height, minimized: event.minimized });
    const extension = event.type === 'create' && /type="([A-Za-z0-9]+)_/.exec(json.xml || '')?.[1];
    const extensionURL = extension && vm.extensionManager.getExtensionURLs?.()[extension];
    const operation = { type: 'project:edit', id: crypto.randomUUID(), ...(extensionURL && { extensionURL }), event: json };
    // A variable for all sprites belongs to the stage, also when the sprite that is open is new or gets deleted.
    if (event.type === 'var_create' && !event.isLocal) sendEdit(operation, vm.runtime.getTargetForStage());
    else if (targetSync.isNew(vm.editingTarget.id)) held.push({ sprite: vm.editingTarget.id, operation });
    else sendEdit(operation, vm.editingTarget);
    showStatus();
  }

  function sendEdit(operation, target) {
    Object.assign(operation, { revision, key: targetSync.sharedKey(target.id) });
    pending.set(operation.id, operation);
    collab.send(operation);
  }

  /** Edits in a sprite that everyone knows by now. */
  function releaseHeld() {
    const waiting = held;
    held = [];
    for (const entry of waiting) {
      const target = vm.runtime.getTargetById(entry.sprite);
      if (!target) continue;
      if (targetSync.isNew(entry.sprite)) held.push(entry); else sendEdit(entry.operation, target);
    }
  }

  /** Blocks from an extension can only be drawn once that extension is loaded here too. */
  function missingExtension(operation) {
    if (operation.event?.type !== 'create') return null;
    for (const [, id] of (operation.event.xml || '').matchAll(/type="([A-Za-z0-9]+)_/g)) {
      if (vm.extensionManager.isExtensionLoaded(id)) continue;
      if (BUILT_IN_EXTENSIONS.has(id)) return id;
      if (operation.extensionURL) return operation.extensionURL;
    }
    return null;
  }

  function reload(error) {
    console.error('Could not apply a change, opening the shared project again:', error);
    incoming = [];
    ready = false;
    setTimeout(() => { void loadShared(); });
  }

  /** Sprites share variables, so an edit of one can show up in all of them. */
  function doubtVariables(operation) {
    if (operation.event?.type.startsWith('var_')) for (const target of model.targets) doubtful.add(modelKey(target));
  }

  function applyIncoming() {
    if (!ready || !vm || busyApplying) return;
    const later = (work) => {
      // The person can go on editing blocks meanwhile, and those edits are shared as always.
      busyApplying = true;
      void work.catch(reload).finally(() => { busyApplying = false; applyIncoming(); showStatus(); });
    };
    const finish = (operation) => {
      incoming.shift();
      sequence = operation.sequence;
      applyOperation(model, operation);
      if (operation.kind === 'target') releaseHeld();
      ownIds.delete(operation.id);
      doubtVariables(operation);
      doubtful.add(operation.fields?.includes('name') ? operation.target.name : operation.key);
      compareSoon();
    };
    while (incoming.length) {
      const operation = incoming[0];
      if (operation.sequence <= sequence) { incoming.shift(); ownIds.delete(operation.id); continue; }
      if (operation.sequence !== sequence + 1) return; // one is still on its way
      if (operation.kind === 'target') {
        later(targetSync.apply(operation, operation.clientKey === clientKey).then(() => { if (incoming[0] === operation) finish(operation); }));
        return;
      }
      if (!ownIds.has(operation.id)) {
        const extension = missingExtension(operation);
        if (extension) { later(vm.extensionManager.loadExtensionURL(extension)); return; }
        // An edit that no longer fits leaves this copy as it is. Comparing with the model puts it right.
        try { applyEdit(operation); } catch (error) { console.warn('An edit did not fit here:', operation.event.type, error.message); }
      }
      finish(operation);
    }
  }

  /** The sprite that the others know by this name. */
  const liveTarget = (key) => originals(vm).find((target) => targetSync.sharedKey(target.id) === key);

  function applyEdit(operation) {
    const target = liveTarget(operation.key);
    if (!target) return;
    // One person put a block into a stack while another put that stack into the block.
    if (operation.event.type === 'move') for (let id = operation.event.newParentId; id; id = target.blocks._blocks[id]?.parent) if (id === operation.event.blockId) throw new Error('This would make a circle.');
    const event = blocks.Events.fromJson({ ...operation.event, xml: operation.event.xml || '<comment/>' }, workspace);
    // Scratch does not read back what it writes for comments.
    const { newContents, xy, text, width, height, minimized, blockId } = operation.event;
    if (event.type === 'comment_change') event.newContents_ = newContents || {};
    if (event.type === 'comment_create') {
      Object.assign(event, { xy, text, width, height, minimized });
      if (!blockId) { event.xml = frame.contentDocument.createElement('comment'); for (const [name, value] of Object.entries({ id: event.commentId, x: xy.x, y: xy.y, w: width, h: height, minimized })) event.xml.setAttribute(name, value); event.xml.textContent = text; }
    }
    // Someone else's change was numbered before mine: mine is applied again afterwards, so everyone ends up the same.
    for (const mine of pending.values()) {
      if (['change', 'move'].includes(mine.event.type) && mine.event.blockId === operation.event.blockId) mine.redraw = true;
    }
    // On the Costumes and Sounds tabs the blocks are hidden. Then only the VM is updated;
    // TurboWarp draws the blocks again when the Code tab is opened.
    const visible = workspace.getParentSvg().getBoundingClientRect().width > 0;
    const stage = vm.runtime.getTargetForStage();
    const everywhere = event.type === 'var_create' ? !event.isLocal : event.type.startsWith('var_') && Boolean(stage.variables[event.varId]);
    applying = true;
    const previous = vm.runtime.getEditingTarget();
    try {
      if (visible && (target === vm.editingTarget || everywhere)) {
        blocks.Events.disable();
        try { event.run(true); } finally { blocks.Events.enable(); vm.blockListener(event); }
        if (everywhere && !workspace.isDragging()) workspace.refreshToolboxSelection_?.();
      } else {
        vm.runtime.setEditingTarget(target);
        target.blocks.blocklyListen(event);
      }
    } finally {
      if (vm.runtime.getEditingTarget() !== previous) vm.runtime.setEditingTarget(previous);
      applying = false;
    }
  }

  // ---- comparing with the model -------------------------------------------------------------
  function compareSoon(delay = 250) {
    clearTimeout(compareTimer);
    compareTimer = setTimeout(compare, delay);
  }
  function compare() {
    // Nothing may change under the pointer, and my unfinished edits would look like differences.
    if (!settled() || workspace.isDragging()) { if (ready) compareSoon(400); return; }
    const missing = model.targets.map(modelKey).find((key) => !liveTarget(key));
    if (missing !== undefined || model.targets.length !== originals(vm).length) { reload(new Error(`Other sprites are here than everyone has. ${missing ?? ''}`)); return; }
    const keys = doubtful;
    doubtful = new Set();
    for (const key of keys) {
      const shared = findTarget(model, key);
      const target = liveTarget(key);
      if (!shared || !target) continue;
      const [wanted, here] = [describeTarget(shared), describeLiveTarget(target)];
      if (wanted.join('\n') === here.join('\n')) continue;
      const seen = new Set(here);
      console.info('Two people changed the same blocks. This sprite is drawn again:', key, wanted.find((row) => !seen.has(row)) ?? 'something is gone');
      takeOver(target, shared);
    }
  }
  /** Gives a sprite in the editor exactly the blocks, variables and comments that everyone has. */
  function takeOver(target, shared) {
    applying = true;
    try {
      const container = target.blocks;
      container._blocks = liveBlocks(shared);
      container._scripts = Object.keys(container._blocks).filter((id) => container._blocks[id].topLevel);
      const wanted = new Map([['variables', ''], ['lists', 'list'], ['broadcasts', 'broadcast_msg']].flatMap(([kind, type]) => Object.entries(shared[kind] || {}).map(([id, entry]) => [id, { name: kind === 'broadcasts' ? entry : entry[0], type }])));
      for (const id of Object.keys(target.variables)) if (!wanted.has(id)) delete target.variables[id];
      for (const [id, { name, type }] of wanted) if (target.variables[id]) target.variables[id].name = name; else target.createVariable(id, name, type);
      target.comments = {};
      for (const [id, comment] of Object.entries(shared.comments || {})) target.createComment(id, comment.blockId, comment.text + (comment.extraText || ''), comment.x, comment.y, comment.width, comment.height, comment.minimized);
      container.resetCache();
      if (target === vm.editingTarget) vm.emitWorkspaceUpdate();
      vm.runtime.emitProjectChanged();
    } finally { applying = false; }
    showLocks();
  }

  // ---- locks: the stack you have selected is yours until you select something else -----------
  function releaseLock() {
    if (myLock) collab.send({ type: 'workspace:lock-release', lockId: myLock.lockId });
    myLock = null;
  }

  function followSelection() {
    if (!vm) return;
    showLocks();
    if (document.hidden || !ready || viewing()) { releaseLock(); return; }
    const stack = blocks.selected?.workspace === workspace ? blocks.selected.getRootBlock() : null;
    if (!stack || movable.has(stack.id)) { releaseLock(); return; }
    const blockIds = stack.getDescendants(false).map((block) => block.id);
    const key = `${targetId()}:${stack.id}:${blockIds.length}`;
    const { x, y } = stack.getRelativeToSurfaceXY();
    if (myLock?.key !== key) {
      releaseLock();
      myLock = { key, lockId: crypto.randomUUID(), rootBlockId: stack.id, blockIds, x, y };
      collab.send({ type: 'workspace:lock-request', lockId: myLock.lockId, targetId: targetId(), revision, rootBlockId: stack.id, blockIds });
    } else if (x !== myLock.x || y !== myLock.y) {
      Object.assign(myLock, { x, y });
      collab.send({ type: 'workspace:drag', lockId: myLock.lockId, rootBlockId: stack.id, x, y });
    }
  }

  function quietly(action) {
    blocks.Events.disable();
    try { action(); } finally { blocks.Events.enable(); }
  }

  function showLocks() {
    if (!workspace) return;
    for (const lock of locks.values()) {
      if (lock.targetId !== targetId()) continue;
      for (const id of lock.blockIds) {
        const block = workspace.getBlockById(id);
        if (!block) continue;
        if (!movable.has(id)) movable.set(id, block.isMovable());
        block.setMovable(false);
        block.setEditable(false);
        block.getSvgRoot().style.filter = 'drop-shadow(0 0 4px #f59e0b)';
      }
    }
  }

  function unlock(lockId) {
    const lock = locks.get(lockId);
    if (!lock) return;
    const place = drags.get(lockId);
    const stack = workspace?.getBlockById(lock.rootBlockId);
    if (stack && place) {
      const now = stack.getRelativeToSurfaceXY();
      quietly(() => stack.moveBy(place.x - now.x, place.y - now.y));
    }
    for (const id of lock.blockIds) {
      const block = workspace?.getBlockById(id);
      if (block && movable.has(id)) {
        block.setMovable(movable.get(id));
        block.setEditable(true);
        block.getSvgRoot().style.filter = '';
      }
      movable.delete(id);
    }
    locks.delete(lockId);
    drags.delete(lockId);
  }

  function animateDrags() {
    dragFrame = null;
    let moving = false;
    quietly(() => {
      for (const [lockId, place] of drags) {
        if (!locks.has(lockId) || locks.get(lockId).targetId !== targetId()) continue;
        const block = workspace.getBlockById(place.rootBlockId);
        if (!block) continue;
        const now = block.getRelativeToSurfaceXY();
        const [dx, dy] = [place.x - now.x, place.y - now.y];
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
        block.moveBy(Math.abs(dx) < 1 ? dx : dx * 0.55, Math.abs(dy) < 1 ? dy : dy * 0.55);
        moving = true;
      }
    });
    if (moving) dragFrame = requestAnimationFrame(animateDrags);
  }

  // ---- cursors, measured in the block workspace ---------------------------------------------
  let lastCursor = 0;
  function sendCursor(event) {
    if (!ready || Date.now() - lastCursor < 50) return;
    const area = workspace.getParentSvg().getBoundingClientRect();
    if (!area.width || event.clientX < area.left || event.clientX > area.right || event.clientY < area.top || event.clientY > area.bottom) return;
    const origin = workspace.getOriginOffsetInPixels();
    lastCursor = Date.now();
    collab.send({ type: 'workspace:cursor', targetId: targetId(), x: (event.clientX - area.left - origin.x) / workspace.scale, y: (event.clientY - area.top - origin.y) / workspace.scale });
  }
  function toScreen(place) {
    const area = workspace?.getParentSvg().getBoundingClientRect();
    if (!area?.width || place.targetId !== targetId()) return null;
    const origin = workspace.getOriginOffsetInPixels();
    const [x, y] = [place.x * workspace.scale + origin.x, place.y * workspace.scale + origin.y];
    return x < 0 || y < 0 || x > area.width || y > area.height ? null : { x: area.left + x, y: area.top + y };
  }

  // ---- messages from the server -------------------------------------------------------------
  function add(operation) {
    if (incoming.some((other) => other.id === operation.id)) return;
    incoming.push(operation);
    incoming.sort((a, b) => a.sequence - b.sequence);
    applyIncoming();
  }

  const handlers = {
    'project:edit'(message) { if (vm && message.revision === revision) add(message); },
    'project:edit-accepted'(message) {
      const operation = pending.get(message.id);
      if (!operation) return;
      pending.delete(message.id);
      if (!operation.redraw) ownIds.add(message.id);
      add({ ...operation, key: message.key || operation.key, sequence: message.sequence });
      showStatus();
    },
    'project:edit-rejected'(message) {
      toast(message.message || 'That edit was not accepted.', 'bad');
      // The model does not have that edit, so comparing takes it back.
      const operation = pending.get(message.id);
      if (!operation) return;
      pending.delete(message.id);
      if (message.message === 'The server could not store that edit.') reload(new Error(message.message));
      else { doubtful.add(operation.key); doubtVariables(operation); compareSoon(); }
      showStatus();
    },
    'project:replaced'(message) {
      if (message.clientKey === clientKey) return;
      renamed(message.name);
      toast(`@${message.username} opened another project here. The old one is in the version history.`);
      revision = null;
      empty = false;
      clearLocks();
      pending.clear();
      incoming = [];
      ready = false;
      // If a load is already running it holds the old project, so another one follows it.
      const again = () => (loading ? setTimeout(again, 200) : void loadShared());
      again();
    },
    'workspace:lock-denied'(message) {
      if (myLock?.lockId !== message.lockId) return;
      myLock = null;
      if (message.quiet) return;
      blocks.selected?.unselect();
      toast(`@${message.username} is working on this stack.`);
    },
    'workspace:lock-state'(message) {
      // The server released my lock, for example because a sprite was deleted: it is taken again.
      if (message.action === 'unlocked' && myLock?.lockId === message.lockId) myLock = null;
      if (message.action === 'locked') { locks.set(message.lockId, message); showLocks(); } else unlock(message.lockId);
    },
    'workspace:drag'(message) {
      if (!locks.has(message.lockId)) return;
      drags.set(message.lockId, { rootBlockId: message.rootBlockId, x: message.x, y: message.y });
      dragFrame ??= requestAnimationFrame(animateDrags);
    },
    'workspace:cursor'(message) { collab.moveCursor(message.userId, message.username, message); }
  };

  function clearLocks() {
    myLock = null;
    for (const lockId of [...locks.keys()]) unlock(lockId);
    if (dragFrame !== null) cancelAnimationFrame(dragFrame);
    dragFrame = null;
  }

  return {
    mount,
    opened(message) {
      online = true;
      empty = message.empty;
      clearLocks();
      if (!empty && revision && revision === message.projectRevision && vm && !loading) { void catchUp(); return; }
      if (empty) revision = message.projectRevision;
      ready = false;
      void loadShared();
    },
    lost() { online = false; clearLocks(); showStatus(); },
    message(message) { handlers[message.type]?.(message); },
    roleChanged() { showRole(); if (!viewing() && !ready) void loadShared(); },
    importFile,
    async download() { saveFile(fileName(projectName(), 'sb3'), await vm.saveProjectSb3()); },
    accept: '.sb3,.sb2,.sb',
    menu: () => [],
    saveVersion,
    get unsaved() { return !viewing() && (pending.size > 0 || held.length > 0); },
    async flush() {
      await shareTargets().catch(() => {});
      for (let i = 0; i < 30 && (pending.size || held.length); i += 1) await wait(100);
      return !pending.size && !held.length;
    }
  };
}
