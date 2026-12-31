// Shares sprites, costumes, sounds and the stage. Blocks are shared separately, edit by edit.
import { strToU8, zipSync } from 'fflate';
import { assetsOf } from '../../shared/scratch-project.js';
import { same, STAGE } from '../../shared/scratch-model.js';
import { getAssets, keyOf, originals, readLook, readSprite, sendAssets } from './project.js';

const LISTS = ['costumes', 'sounds'];
const EDITED_ONLY = ['name', ...LISTS]; // scripts cannot change these
const EMPTY = { blocks: {}, comments: {}, variables: {}, lists: {}, broadcasts: {} };

/** @param {{post: (change: object) => Promise<object>, reading: (targetId: string) => void}} hooks `reading`: this new sprite is copied right now */
export function createTargetSync(vm, roomId, { post, reading }) {
  let known = new Map(); // VM target id -> { key, look, behind }: the name and properties that everyone has or that I have sent
  const arriving = new Map(); // name -> { id, look }: my new sprites that are on their way to the server
  let sending = Promise.resolve();
  let dirty = false;
  const read = () => originals(vm).map((target) => ({ id: target.id, target, key: keyOf(target), look: readLook(target) }));
  const reset = () => { known = new Map(read().map(({ id, key, look }) => [id, { key, look, behind: new Set() }])); arriving.clear(); dirty = false; };
  const touch = () => { dirty = true; };
  vm.on('PROJECT_CHANGED', touch);
  vm.on('targetsUpdate', touch);

  async function scan() {
    if (!dirty) return;
    // Running scripts move sprites all the time. What they do is not an edit, so that waits until they stop.
    dirty = vm.runtime.threads.length > 0;
    const here = new Set(originals(vm).map(({ id }) => id));
    for (const [id, old] of [...known]) {
      if (here.has(id)) continue;
      // The stage always exists; only its id changes when a project is loaded.
      if (old.key !== STAGE) await post({ action: 'delete', key: old.key }).catch((error) => { if (error.status !== 409) throw error; });
      known.delete(id);
    }
    for (const id of here) {
      const target = vm.runtime.getTargetById(id);
      if (!target) continue; // deleted again meanwhile
      if (known.has(id)) await sendChanges(target, known.get(id)); else await sendNew(target);
    }
  }

  async function sendNew(target) {
    const { id } = target;
    await sendAssets(roomId, vm, assetsOf([readLook(target)]));
    if (!vm.runtime.getTargetById(id)) return;
    reading(id);
    const look = readLook(target);
    const key = keyOf(target);
    arriving.set(key, { id, look });
    try {
      await post({ action: 'upsert', key, isNew: true, target: readSprite(vm, target) });
      confirm(key);
    } catch (error) {
      arriving.delete(key);
      if (error.status !== 409 || !/name taken/i.test(error.message)) throw error;
      vm.renameSprite(id, `${key} 2`);
      dirty = true;
    }
  }
  /** Everyone has my new sprite now. */
  function confirm(key) {
    const sent = arriving.get(key);
    if (!sent) return;
    arriving.delete(key);
    known.set(sent.id, { key, look: sent.look, behind: new Set() });
    dirty = true; // it may have changed since it was sent
  }

  async function sendChanges(target, old) {
    const changed = (look) => Object.keys(look).filter((field) => (old.behind.has(field) || !same(look[field], old.look[field])) && (EDITED_ONLY.includes(field) || !vm.runtime.threads.length));
    let fields = changed(readLook(target));
    if (!fields.length) return;
    if (fields.includes('costumes') || fields.includes('sounds')) await sendAssets(roomId, vm, assetsOf([readLook(target)]));
    const look = readLook(target);
    fields = changed(look);
    if (!fields.length) return;
    const before = Object.fromEntries(fields.map((field) => [field, old.look[field]]));
    const behind = fields.filter((field) => old.behind.delete(field));
    for (const field of fields) old.look[field] = look[field];
    try {
      await post({ action: 'upsert', key: old.key, fields, target: look, base: { costumes: before.costumes, sounds: before.sounds } });
    } catch (error) {
      // Not sent after all, so it still counts as a change of mine.
      for (const field of fields) if (same(old.look[field], look[field])) old.look[field] = before[field];
      for (const field of behind) old.behind.add(field);
      if (error.status !== 409 || !/name taken/i.test(error.message)) throw error;
      vm.renameSprite(target.id, `${look.name} 2`);
      dirty = true;
    }
  }

  const flush = () => (sending = sending.catch(() => {}).then(scan).catch((error) => { dirty = true; throw error; }));

  /** Puts a numbered change of someone else, or the answer to one of mine, into the editor. */
  async function apply(change, mine) {
    if (mine && change.isNew) { confirm(change.key); return; }
    if (mine && change.action === 'delete') return;
    // A sprite is found by the name that the others know, because I may just have given it another one.
    const target = originals(vm).find(({ id }) => known.get(id)?.key === change.key);
    if (change.action === 'delete') {
      if (target) { known.delete(target.id); leaveEditor(() => vm.deleteSprite(target.id)); }
    } else if (change.isNew) {
      if (!target) await addSprite(change);
    } else if (!target || !await changeSprite(target, change, mine)) return;
    vm.emitTargetsUpdate();
  }

  /** Adding and removing sprites selects another one. Whoever is working on a sprite must stay there. */
  function leaveEditor(action) {
    const editing = vm.editingTarget?.id;
    action();
    // Selecting the same sprite again would reload the open editor.
    if (vm.editingTarget?.id !== editing && originals(vm).some(({ id }) => id === editing)) vm.setEditingTarget(editing);
  }

  /** The VM loads costumes and sounds only as part of a sprite archive. */
  async function load(sprite) {
    const files = await getAssets(roomId, assetsOf([sprite]));
    const archive = zipSync({ 'sprite.json': strToU8(JSON.stringify(sprite)), ...files });
    const editing = vm.editingTarget?.id;
    const before = new Set(originals(vm).map(({ id }) => id));
    await vm.addSprite(archive);
    if (vm.editingTarget?.id !== editing && originals(vm).some(({ id }) => id === editing)) vm.setEditingTarget(editing);
    return originals(vm).find(({ id }) => !before.has(id));
  }

  async function addSprite({ key, target: look }) {
    const twin = originals(vm).find((other) => keyOf(other) === key);
    if (twin) { vm.renameSprite(twin.id, `${key} 2`); dirty = true; } // my own sprite, not shared yet, used the same name
    const added = await load({ ...EMPTY, ...look, isStage: false, name: key });
    if (added) known.set(added.id, { key, look: { ...readLook(added), name: key }, behind: new Set() });
  }

  /** @returns whether anything here became different */
  async function changeSprite(target, { fields, target: shared }, mine) {
    const entry = known.get(target.id);
    // What I changed and have not sent yet stays: it gets a later number, so in the end everyone has it.
    // While scripts run a sprite changes by itself, and that is only worth keeping against the echo of my own change.
    const unsent = (field, now) => !same(now[field], entry.look[field]) && (mine || LISTS.includes(field) || !vm.runtime.threads.length);
    let swapped = false;
    for (let attempt = 0; attempt < 5 && !swapped; attempt += 1) {
      const now = readLook(target);
      const fresh = LISTS.filter((field) => fields.includes(field) && !same(now[field], shared[field]) && !unsent(field, now));
      if (!fresh.length) break;
      const next = Object.fromEntries(fresh.map((field) => [field, shared[field]]));
      const added = await load({ ...EMPTY, name: '__sync__', isStage: false, visible: false, currentCostume: 0, costumes: next.costumes || now.costumes.slice(0, 1), sounds: next.sounds || [] });
      if (!added) break;
      // Someone may have gone on drawing here while the files were loading.
      swapped = originals(vm).includes(target) && fresh.every((field) => same(readLook(target)[field], now[field]));
      if (swapped) {
        const { currentCostume } = target;
        const open = target.getCostumes()[currentCostume]?.name;
        for (const field of [...(next.costumes ? ['costumes_'] : []), ...(next.sounds ? ['sounds', 'soundBank'] : [])]) [target.sprite[field], added.sprite[field]] = [added.sprite[field], target.sprite[field]];
        if (next.costumes) {
          // The costume that is open here stays open. This comes before the old pictures are removed with the temporary sprite.
          const place = target.id === vm.editingTarget?.id ? target.getCostumeIndexByName(open) : -1;
          target.setCostume(place >= 0 ? place : Math.min(currentCostume, target.getCostumes().length - 1));
        }
      }
      leaveEditor(() => vm.deleteSprite(added.id));
    }
    if (!originals(vm).includes(target)) return true;
    const now = readLook(target);
    const simple = fields.filter((field) => !LISTS.includes(field));
    const set = Object.fromEntries(simple.map((field) => [field, !same(now[field], shared[field]) && !unsent(field, now)]));
    if (!target.isStage) {
      if (set.name) {
        const other = originals(vm).find((sprite) => sprite !== target && !sprite.isStage && sprite.getName() === shared.name);
        if (other) { vm.renameSprite(other.id, `${shared.name} 2`); dirty = true; }
        vm.renameSprite(target.id, shared.name);
      }
      if (set.x || set.y) target.setXY(set.x ? shared.x : target.x, set.y ? shared.y : target.y, true);
      if (set.size) target.setSize(shared.size);
      if (set.direction) target.setDirection(shared.direction);
      if (set.visible) target.setVisible(shared.visible);
      if (set.draggable) target.setDraggable(shared.draggable);
      if (set.rotationStyle) target.setRotationStyle(shared.rotationStyle);
    } else for (const field of ['tempo', 'videoTransparency', 'videoState']) if (set[field]) target[field] = shared[field];
    if (set.volume) target.volume = shared.volume;
    // The costume I have open must stay selected, whatever the other person selected.
    if (set.currentCostume && target.id !== vm.editingTarget?.id) target.setCostume(Math.min(shared.currentCostume, target.getCostumes().length - 1));
    // Only what came from the others counts as shared; my own unsent changes must still go out.
    const fresh = readLook(target);
    for (const field of simple) entry.look[field] = unsent(field, now) ? shared[field] : fresh[field];
    // Costumes that I am still changing are sent with what they were based on. The server puts both changes together.
    for (const field of LISTS) if (fields.includes(field)) { if (same(fresh[field], shared[field]) || swapped) entry.look[field] = fresh[field]; else entry.behind.add(field); }
    if (fields.includes('name') && !target.isStage) entry.key = shared.name;
    dirty = true;
    return swapped || Object.values(set).some(Boolean);
  }

  reset();
  return { flush, apply, reset, isNew: (id) => !known.has(id),
    /** The name by which everyone else knows a sprite right now. */
    sharedKey: (id) => known.get(id)?.key,
    /** Whether the server knows exactly the sprites that are here. */
    complete() { const ids = originals(vm).map(({ id }) => id); return ids.length === known.size && ids.every((id) => known.has(id)); }
  };
}
