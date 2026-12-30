// Live editing for Scratch workspaces: block edits, sprite changes and the locks on stacks that someone holds.
import { randomUUID } from 'node:crypto';
import { EDITS, findTarget, mergeLists, STAGE } from '../shared/scratch-model.js';
import { fail } from './http.js';

const MAX_JOURNAL_BYTES = 4_000_000;

const untrusted = (project) => Object.values(project?.extensionURLs || {}).some((url) => !String(url).startsWith('https://extensions.turbowarp.org/'));

/** Throws when this is not a Scratch project that may be stored here. */
export function checkProject(project) {
  if (!project || typeof project !== 'object' || !Array.isArray(project.targets) || project.targets.length < 1 || project.targets.length > 100) fail(400, 'This Scratch project has no valid list of sprites.');
  let blocks = 0;
  for (const target of project.targets) {
    if (!target || typeof target !== 'object' || !target.blocks || typeof target.blocks !== 'object' || Array.isArray(target.blocks) ||
        !Array.isArray(target.costumes) || !Array.isArray(target.sounds)) fail(400, 'A sprite in this project is not valid.');
    blocks += Object.keys(target.blocks).length;
  }
  if (blocks > 100_000) fail(413, 'This project has too many blocks.');
  if (untrusted(project)) fail(400, 'Custom extensions from unknown sources are not allowed.');
  return project;
}

/** Someone may still use the name that a sprite had a moment ago. */
function currentKey(room, key) {
  let name = key;
  for (let i = 0; i < 5 && !findTarget(room.project, name) && room.renamed?.has(name); i += 1) name = room.renamed.get(name);
  return name;
}

const LOOK = new Set(['name', 'currentCostume', 'costumes', 'sounds', 'volume', 'visible', 'x', 'y', 'size', 'direction', 'draggable', 'rotationStyle', 'tempo', 'videoTransparency', 'videoState']);
/** Checks a sprite change from a browser and turns it into a journal entry. */
export function readTargetChange(room, body, user) {
  const { action, target, base, isNew, clientKey } = body;
  const fields = Array.isArray(body.fields) ? body.fields.filter((field) => LOOK.has(field)) : [];
  const key = isNew ? body.key : currentKey(room, body.key);
  const known = findTarget(room.project, key);
  if (!['upsert', 'delete'].includes(action) || typeof key !== 'string' || key.length > 256 ||
      (action === 'delete' && key === STAGE) ||
      (action === 'upsert' && (!target || typeof target.name !== 'string' || target.name.length > 256 || !Array.isArray(target.costumes) || !Array.isArray(target.sounds) ||
        Buffer.byteLength(JSON.stringify(target)) > 4_000_000))) fail(400, 'That sprite change is not valid.');
  if (action === 'upsert' && isNew && known) fail(409, 'Sprite name taken.');
  if (action === 'upsert' && !isNew && !known) fail(409, 'That sprite no longer exists.');
  if (action === 'upsert' && !isNew && known !== findTarget(room.project, target.isStage ? STAGE : target.name) && findTarget(room.project, target.name) && fields.includes('name')) fail(409, 'Sprite name taken.');
  if (isNew && room.project.targets.length >= 100) fail(409, 'A project can have at most 99 sprites.');
  const named = (list) => list.every((item) => typeof item?.name === 'string');
  if (action === 'upsert' && !(named(target.costumes) && named(target.sounds))) fail(400, 'That sprite change is not valid.');
  let changed = target;
  if (action === 'upsert' && !isNew) {
    // Only what changed is stored and sent to the others.
    changed = Object.fromEntries(fields.filter((field) => target[field] !== undefined).map((field) => [field, target[field]]));
    for (const field of ['costumes', 'sounds']) if (changed[field] && Array.isArray(base?.[field]) && named(base[field])) changed[field] = mergeLists(base[field], target[field], known[field]);
    const open = changed.currentCostume !== undefined && target.costumes[target.currentCostume]?.name;
    if (open) changed.currentCostume = Math.max(0, (changed.costumes || known.costumes).findIndex(({ name }) => name === open));
  }
  return {
    id: randomUUID(), sequence: room.sequence + 1, revision: room.revision, userId: user.id, kind: 'target', clientKey: String(clientKey || '').slice(0, 64), action, key,
    ...(action === 'upsert' && { target: changed, ...(isNew ? { isNew: true } : { fields }) })
  };
}

// ---- locks ----------------------------------------------------------------------------------
const VALID_ID = /^[\x21-\x7e]{1,128}$/;
/** Sprites are known by name here, because everyone may have them in another order. */
const targetKey = (key) => (key === STAGE ? 'stage' : `sprite:${key}`);
const validTarget = (key) => typeof key === 'string' && key.length < 300 && /^(stage$|sprite:)/.test(key);
export function createLocks(broadcast) {
  const rooms = new Map();
  const of = (id) => rooms.get(id) || new Map();
  const locks = {
    list: (id) => [...of(id).values()],
    release(id, lockId) {
      const lock = of(id).get(lockId);
      if (!lock) return;
      of(id).delete(lockId);
      if (!of(id).size) rooms.delete(id);
      broadcast(id, { type: 'workspace:lock-state', action: 'unlocked', lockId, targetId: lock.targetId, blockIds: lock.blockIds });
    },
    releaseAll(id) { for (const lock of locks.list(id)) locks.release(id, lock.lockId); },
    releaseFor(id, connectionId) { for (const lock of locks.list(id)) if (lock.connectionId === connectionId) locks.release(id, lock.lockId); },
    holderOf: (id, targetId, blockIds) => locks.list(id).find((lock) => lock.targetId === targetId && lock.blockIds.some((blockId) => blockIds.includes(blockId))),
    take(id, room, client, message, reply) {
      const { lockId, rootBlockId, blockIds, targetId } = message;
      const deny = (extra) => reply({ type: 'workspace:lock-denied', lockId, ...extra });
      if (typeof lockId !== 'string' || !/^[a-f0-9-]{36}$/.test(lockId) || !VALID_ID.test(rootBlockId || '') || !validTarget(targetId) ||
          !Array.isArray(blockIds) || !blockIds.length || blockIds.length > 5000 || !blockIds.includes(rootBlockId) || blockIds.some((blockId) => typeof blockId !== 'string' || !VALID_ID.test(blockId))) {
        deny({ quiet: true });
        return;
      }
      if (message.revision !== room.revision) { deny({ quiet: true }); return; }
      const holder = locks.holderOf(id, targetId, blockIds);
      if (holder && holder.connectionId !== client.connectionId) { deny({ username: holder.username }); return; }
      // A browser holds one stack at a time, so a new one replaces the old one.
      locks.releaseFor(id, client.connectionId);
      const lock = { lockId, targetId, rootBlockId, blockIds, connectionId: client.connectionId, userId: client.user.id, username: client.user.username };
      if (!rooms.has(id)) rooms.set(id, new Map());
      rooms.get(id).set(lockId, lock);
      reply({ type: 'workspace:lock-granted', lockId });
      broadcast(id, { type: 'workspace:lock-state', action: 'locked', lockId, targetId, rootBlockId, blockIds, userId: client.connectionId, username: client.user.username }, client.connectionId);
    }
  };
  return locks;
}

/** Handles one Scratch message from a browser. */
export function handleScratchMessage({ id, message, client, room, canEdit, locks, reply, broadcast, record }) {
  if (message.type === 'workspace:lock-request') {
    if (canEdit) locks.take(id, room, client, message, reply); else reply({ type: 'workspace:lock-denied', lockId: message.lockId, quiet: true });
    return;
  }
  if (message.type === 'workspace:lock-release') {
    if (locks.list(id).some((lock) => lock.lockId === message.lockId && lock.connectionId === client.connectionId)) locks.release(id, message.lockId);
    return;
  }
  if (message.type === 'workspace:drag') {
    const lock = locks.list(id).find((candidate) => candidate.lockId === message.lockId);
    if (!canEdit || lock?.connectionId !== client.connectionId || !Number.isFinite(message.x) || !Number.isFinite(message.y) || Math.abs(message.x) > 100_000 || Math.abs(message.y) > 100_000) return;
    broadcast({ type: 'workspace:drag', lockId: lock.lockId, rootBlockId: lock.rootBlockId, x: message.x, y: message.y }, true);
    return;
  }
  if (message.type === 'workspace:cursor') {
    // Positions are in the block workspace, so they match for every zoom level and window size.
    if (!Number.isFinite(message.x) || !Number.isFinite(message.y) || Math.abs(message.x) > 100_000 || Math.abs(message.y) > 100_000 || !validTarget(message.targetId)) return;
    broadcast({ type: 'workspace:cursor', userId: client.connectionId, username: client.user.username, targetId: message.targetId, x: message.x, y: message.y }, true);
    return;
  }
  if (message.type !== 'project:edit') return;

  const reject = (text) => reply({ type: 'project:edit-rejected', id: message.id, message: text });
  if (!canEdit) { reject('You can look at this workspace, but not change it.'); return; }
  if (typeof message.id !== 'string' || !/^[a-f0-9-]{36}$/.test(message.id)) return;
  const known = room.accepted.get(message.id);
  if (known !== undefined) { reply({ type: 'project:edit-accepted', id: message.id, sequence: known }); return; } // sent again after a lost connection
  if (message.revision !== room.revision) { reject('The project was replaced.'); return; }
  const { event } = message;
  const bytes = Buffer.byteLength(JSON.stringify(event) || '');
  if (typeof message.key !== 'string' || message.key.length > 256 || !EDITS.has(event?.type) || bytes > 400_000) { reject('That block edit could not be shared.'); return; }
  const key = currentKey(room, message.key);
  if (!findTarget(room.project, key)) { reject('That sprite was deleted.'); return; }
  const changed = [event.blockId, ...(Array.isArray(event.ids) ? event.ids : [])].filter((blockId) => typeof blockId === 'string');
  const holder = locks.holderOf(id, targetKey(key), changed);
  if (holder && holder.connectionId !== client.connectionId) { reject(`@${holder.username} is working on this stack.`); return; }
  if (room.editBytes + bytes > MAX_JOURNAL_BYTES) { reject('Too many changes are waiting to be saved. Try again in a moment.'); return; }
  const edit = {
    id: message.id, sequence: room.sequence + 1, revision: room.revision, userId: client.user.id, username: client.user.username, key,
    ...(/^https:\/\/extensions\.turbowarp\.org\/[\w./-]{1,200}$/.test(message.extensionURL) && { extensionURL: message.extensionURL }), event
  };
  const written = record(edit, bytes);
  broadcast({ type: 'project:edit', ...edit }, true);
  // "Accepted" means that the edit is on disk.
  written.then(() => reply({ type: 'project:edit-accepted', id: edit.id, sequence: edit.sequence, key }), () => reject('The server could not store that edit.'));
}
