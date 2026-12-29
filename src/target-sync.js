import { zipSync, strToU8 } from 'fflate';

const STAGE = '\u0000stage';
const SKIP = new Set(['blocks', 'comments', 'variables', 'lists', 'broadcasts', 'layerOrder']);
const originals = (vm) => vm.runtime.targets.filter((t) => t.isOriginal);
const keyOf = (t) => (t.isStage ? STAGE : t.name);
const find = (vm, key) => originals(vm).find((t) => keyOf(t) === key);
const metaOf = (json) => Object.fromEntries(Object.entries(json).filter(([k]) => !SKIP.has(k)));
const toBase64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

// Watches sprites/costumes/sounds/stage (blocks are synced separately).
export function createTargetSync(vm, post) {
  let known = new Map(); // vm target id -> { key, sig }
  let sending = Promise.resolve();

  const read = () => {
    const json = JSON.parse(vm.toJSON()).targets;
    return originals(vm).map((t, i) => ({
      id: t.id, key: keyOf(t), target: json[i], meta: metaOf(json[i])
    }));
  };
  const reset = () => { known = new Map(read().map((e) => [e.id, e])); };

  let dirty = false;
  const touch = () => { dirty = true; };
  vm.on('PROJECT_CHANGED', touch);
  vm.on('targetsUpdate', touch);

  const scan = async () => {
    if (!dirty) return;
    if (vm.runtime.threads.length) return; // running scripts move sprites constantly
    dirty = false;
    const now = read();
    const ids = new Set(now.map((e) => e.id));
    for (const [id, old] of known) {
      if (ids.has(id)) continue;
      await post({ action: 'delete', key: old.key });
      known.delete(id);
    }
    for (const entry of now) {
      const old = known.get(entry.id);
      const meta = metaOf(entry.target);
      const fields = old && Object.keys(meta).filter((k) => JSON.stringify(meta[k]) !== JSON.stringify(old.meta[k]));
      if (fields && !fields.length) continue;
      const used = new Set([...entry.target.costumes, ...entry.target.sounds].map((a) => a.md5ext));
      const assets = {};
      for (const asset of vm.assets) {
        const name = `${asset.assetId}.${asset.dataFormat}`;
        if (used.has(name)) assets[name] = toBase64(asset.data);
      }
      try {
        await post({ action: 'upsert', fields, key: old?.key ?? entry.key, target: old ? metaOf(entry.target) : entry.target, isNew: !old, assets });
      } catch (error) {
        if (old || error.status !== 409) throw error;
        vm.renameSprite(entry.id, `${entry.key} 2`);
        dirty = true;
        continue;
      }
      known.set(entry.id, entry);
    }
  };

  const flush = () => (sending = sending.catch(() => {}).then(scan).catch((error) => {
    dirty = true;
    throw error;
  }));

  async function apply(op) {
    const editing = vm.editingTarget?.id;
    let target = find(vm, op.key);
    const has = (field) => !op.fields || op.fields.includes(field);
    if (op.isNew && target && !known.has(target.id)) {
      vm.renameSprite(target.id, `${op.key} 2`); // my unsynced sprite used the same name
      target = undefined;
      dirty = true;
    }
    if (op.action === 'delete') {
      if (target) { known.delete(target.id); vm.deleteSprite(target.id); }
    } else {
      const meta = op.target;
      // the costume I have open must stay selected, whatever the collaborator selected
      const local = target && target.id === editing ? target.getCostumes()[target.currentCostume]?.name : undefined;
      const files = {};
      for (const [name, data] of Object.entries(op.assets || {})) {
        files[name] = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      }
      const media = !target || has('costumes') || has('sounds');
      const complete = [...meta.costumes, ...meta.sounds].every((a) => files[a.md5ext]);
      if (media && complete) {
        // Let the VM load the assets through a temporary sprite, then move them over.
        const temp = { blocks: {}, comments: {}, variables: {}, lists: {}, broadcasts: {}, ...meta,
          isStage: false, name: target ? '__sync__' : meta.name };
        if (meta.isStage) Object.assign(temp, { x: 0, y: 0, size: 100, direction: 90, visible: true });
        const before = new Set(originals(vm).map((t) => t.id));
        await vm.addSprite(zipSync({ 'sprite.json': strToU8(JSON.stringify(temp)), ...files }));
        const added = originals(vm).find((t) => !before.has(t.id));
        if (target && added) {
          for (const field of ['costumes_', 'sounds', 'soundBank']) {
            [target.sprite[field], added.sprite[field]] = [added.sprite[field], target.sprite[field]];
          }
          vm.deleteSprite(added.id);
        } else target = added;
      }
      if (target) {
        if (!target.isStage) {
          if (has('name') && meta.name !== target.getName()) vm.renameSprite(target.id, meta.name);
          if (has('x') || has('y')) target.setXY(has('x') ? meta.x : target.x, has('y') ? meta.y : target.y, true);
          if (has('size')) target.setSize(meta.size);
          if (has('direction')) target.setDirection(meta.direction);
          if (has('visible')) target.setVisible(meta.visible);
          if (has('draggable')) target.setDraggable(meta.draggable);
          if (has('rotationStyle')) target.setRotationStyle(meta.rotationStyle);
        }
        if (has('volume')) target.volume = meta.volume;
        // after swapping costumes the old index can point past the list and crash the costume tab
        let costume = local === undefined ? -1 : target.getCostumeIndexByName(local);
        if (costume < 0) costume = has('currentCostume') ? meta.currentCostume : target.currentCostume;
        target.setCostume(Math.min(costume, target.getCostumes().length - 1));
        // only mark the remote fields as synced; my own unsent changes must still go out
        const fresh = read().find((e) => e.id === target.id);
        const old = known.get(target.id);
        if (old && op.fields) for (const f of op.fields) old.meta[f] = fresh.meta[f];
        else known.set(target.id, fresh);
        if (old) old.key = fresh.key;
      }
    }
    // switching to the same target would reload the open editor, so only switch back if it moved
    if (vm.editingTarget?.id !== editing && originals(vm).some((t) => t.id === editing)) vm.setEditingTarget(editing);
    vm.emitTargetsUpdate();
  }

  reset();
  return { flush, apply, reset };
}
