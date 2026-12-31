// All workspaces: who may use them, what is in them, and their saved versions.
// A project is only in memory while someone uses it. The index keeps what the list of workspaces needs.
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { DEFAULT_BOARD, getBoard, isBoard } from '../shared/boards.js';
import { keepOptions } from './arduino-rooms.js';
import { applyOperation } from '../shared/scratch-model.js';
import { assetsOf } from '../shared/scratch-project.js';
import { fail } from './http.js';
import { scratchPreview } from './preview.js';
import { versionsToKeep } from './storage.js';

const IDLE = 10 * 60_000;
const MAX_CONTENT = 40_000_000;
// Everything else in a room is rebuilt when it is opened.
const STORED = ['id', 'kind', 'name', 'ownerId', 'memberIds', 'memberRoles', 'invitations', 'inviteHash', 'inviteExpiresAt', 'createdAt', 'updatedAt', 'preview',
  'board', 'boardOptions', 'dataFiles', 'filesystem', 'todos', 'libraries', 'fresh', 'revision', 'versions', 'movedFrom'];
const hashOf = (text) => createHash('sha256').update(text).digest('hex');

export const cleanName = (value) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 64) : '');
export const roleOf = (room, userId) => (!room?.memberIds.includes(userId) ? null : userId === room.ownerId ? 'owner' : room.memberRoles[userId] || 'editor');
export const canEdit = (room, userId) => ['owner', 'editor'].includes(roleOf(room, userId));

export function createProjects({ storage, nameOf, inUse, log = console }) {
  const index = new Map();
  const rooms = new Map();

  function remember(room) {
    index.set(room.id, {
      id: room.id, kind: room.kind, name: room.name, ownerId: room.ownerId, memberIds: room.memberIds, memberRoles: room.memberRoles,
      invitations: room.invitations, preview: room.preview, board: room.board, updatedAt: room.updatedAt
    });
  }
  /** Forgets what is in memory and reads the list again from disk: everything, or only these projects. */
  function reload(ids) {
    if (!ids) { index.clear(); rooms.clear(); }
    for (const id of ids || storage.ids()) {
      rooms.delete(id);
      try {
        const meta = storage.readMeta(id);
        remember({ ...meta, updatedAt: Math.max(meta.updatedAt, storage.changedAt(id)) });
      } catch (error) { log.error(`Project ${id} could not be read:`, error); }
    }
  }
  reload();

  /** Writes everything except the project's content. */
  function save(room) {
    remember(room);
    const meta = Object.fromEntries(STORED.filter((key) => room[key] !== undefined).map((key) => [key, room[key]]));
    return storage.writeMeta(room.id, { ...meta, sequence: room.savedSequence, recent: [...room.accepted].slice(-200) });
  }

  /** Puts content into a room and replays edits that came after it. */
  function fill(room, { data, edits = [] }, sequence) {
    Object.assign(room, { project: data, edits: [], editBytes: 0, sequence, savedSequence: sequence, accepted: room.accepted || new Map() });
    for (const edit of edits) {
      if (edit.revision !== room.revision || edit.sequence <= room.sequence) continue;
      room.sequence = edit.sequence;
      room.accepted.set(edit.id, edit.sequence);
      room.editBytes += Buffer.byteLength(JSON.stringify(edit));
      if (room.kind === 'scratch') applyOperation(room.project, edit);
      room.edits.push(edit);
    }
  }

  function load(id) {
    let room = rooms.get(id);
    if (!room) {
      if (!index.has(id)) return null;
      const { sequence, recent, ...meta } = storage.readMeta(id);
      room = { invitations: [], preview: [], versions: [], ...meta, accepted: new Map(recent || []), messages: storage.readChat(id) };
      // If the newest version were damaged, an older one is better than nothing.
      let content = null;
      for (const version of [...room.versions].reverse()) {
        try { content = storage.readVersion(id, version.file); break; } catch (error) { log.error(`Version ${version.file} of project ${id} could not be read:`, error); }
      }
      if (!content && room.versions.length) fail(500, 'This project could not be read from the disk. Ask the owner of the server.');
      fill(room, content || { data: null }, sequence || 0);
      const inside = content?.edits || [];
      fill(room, { data: room.project, edits: [...inside, ...storage.readJournal(id)] }, sequence || 0);
      room.recent = room.edits.slice(-400);
      if (room.kind === 'arduino') room.code = storage.readSketch(id);
      room.updatedAt = index.get(id).updatedAt;
      rooms.set(id, room);
    }
    room.usedAt = Date.now();
    return room;
  }

  /**
   * Accepts one edit. Resolves when it is on disk.
   * The server knows how an edit changes a Scratch project, so it always has the finished one. Arduino blocks are put
   * together by Blockly in the browsers, so there the edits are kept until a browser sends the finished project.
   */
  function record(room, edit, bytes) {
    if (room.kind === 'scratch') applyOperation(room.project, edit);
    room.sequence = edit.sequence;
    room.edits.push(edit);
    // For people who come back after a short interruption.
    room.recent = [...(room.recent || []), edit].slice(-400);
    room.editBytes += bytes;
    room.accepted.set(edit.id, edit.sequence);
    if (room.accepted.size > 6000) for (const id of [...room.accepted.keys()].slice(0, 1000)) room.accepted.delete(id);
    room.updatedAt = Date.now();
    index.get(room.id).updatedAt = room.updatedAt;
    return storage.append(room.id, edit);
  }

  const assetsIn = (room, data) => (room.kind === 'scratch' && data ? assetsOf(data.targets) : []);
  function checkAssets(room, data) {
    const missing = assetsIn(room, data).filter((name) => !storage.hasAsset(room.id, name));
    if (missing.length) fail(422, 'Some costumes or sounds have not arrived yet.', { missing });
  }

  async function addVersion(room, content, { by, note, always = Boolean(note) }) {
    const text = JSON.stringify(content);
    if (text.length > MAX_CONTENT) fail(413, 'This project is too large to save.');
    // Opening and closing a project, or undoing everything, should not fill the history with equal versions.
    if (!always && room.versions.at(-1)?.hash === hashOf(text)) return null;
    return storage.addVersion(room.id, text, { by, note, assets: assetsIn(room, content.data) });
  }
  async function keepVersions(room, added) {
    const all = [...room.versions, ...added.filter(Boolean)];
    room.versions = versionsToKeep(all);
    await save(room);
    if (room.versions.length < all.length) await storage.tidy(room.id, room.versions, assetsIn(room, room.project));
  }

  /** Stores a finished project that contains every edit up to `sequence`. */
  async function saveVersion(room, { revision = room.revision, sequence = room.sequence, data = room.project, by, note, preview, code }) {
    const check = () => {
      if (room.revision !== revision) fail(409, 'The project was replaced.');
      if (!Number.isSafeInteger(sequence) || sequence < room.savedSequence || sequence > room.sequence) fail(409, 'A newer version was already saved.');
    };
    check();
    if (room.kind === 'scratch') preview = scratchPreview(data);
    const version = await addVersion(room, { data }, { by, note });
    check();
    Object.assign(room, { savedSequence: sequence, preview: preview || room.preview, fresh: false, ...(room.kind === 'arduino' && { project: data }) });
    room.edits = room.edits.filter((edit) => edit.sequence > sequence);
    room.editBytes = room.edits.reduce((sum, edit) => sum + Buffer.byteLength(JSON.stringify(edit)), 0);
    if (typeof code === 'string' && code !== room.code) { room.code = code; await storage.writeSketch(room.id, code); }
    await Promise.all([keepVersions(room, [version]), storage.compact(room.id, room.edits)]);
  }

  /** Puts other content in place of the project. What was there stays in the history. */
  async function replace(room, { data, edits = [], by, note, name, preview, board, options }) {
    checkAssets(room, data);
    const revision = randomUUID();
    // Without newer edits the last version already holds everything.
    const kept = room.kind === 'scratch' ? { data: room.project } : { data: room.project, edits: room.edits };
    const before = room.project && room.edits.length ? await addVersion(room, kept, { by: by.id, note, always: true }) : null;
    if (!before && note && room.versions.length) room.versions.at(-1).note ||= note;
    const moved = edits.map((edit, i) => ({ ...edit, revision, sequence: i + 1 }));
    const after = await addVersion(room, { data }, { by: by.id, always: true });
    Object.assign(room, { revision, renamed: new Map(), preview: room.kind === 'scratch' ? scratchPreview(data) : preview || room.preview, fresh: false, updatedAt: Date.now(), ...(name && { name }), ...(isBoard(board) && { board }), ...(isBoard(board) && options && { boardOptions: keepOptions(room.boardOptions, board, options) }) });
    room.recent = [];
    fill(room, { data, edits: moved }, 0);
    await Promise.all([keepVersions(room, [before, after]), storage.compact(room.id, room.edits)]);
  }

  async function create(owner, kind, name, { data = null, board, preview = [], fresh } = {}) {
    const id = randomBytes(12).toString('hex');
    const now = Date.now();
    const room = {
      id, kind, name, ownerId: owner.id, memberIds: [owner.id], memberRoles: { [owner.id]: 'owner' }, invitations: [], inviteHash: null, inviteExpiresAt: null,
      createdAt: now, updatedAt: now, usedAt: now, preview, revision: randomUUID(), versions: [], messages: [], accepted: new Map(),
      ...(kind === 'arduino' && { board: isBoard(board) ? board : DEFAULT_BOARD, libraries: [], fresh, code: '' })
    };
    fill(room, { data }, 0);
    await storage.create(id);
    if (data) room.versions = [await addVersion(room, { data }, { by: owner.id })];
    await save(room);
    rooms.set(id, room);
    return room;
  }

  const projects = {
    index, load, save, record, saveVersion, replace, create, reload,
    /** Nothing in memory: a standby server must not write. */
    reset() { index.clear(); rooms.clear(); },
    hide(id) { index.delete(id); rooms.delete(id); },
    card: (room, userId) => ({
      id: room.id, name: room.name, kind: room.kind, board: room.kind === 'arduino' ? getBoard(room.board)?.name : undefined, role: roleOf(room, userId),
      owner: nameOf(room.ownerId), memberCount: room.memberIds.length, preview: room.preview || [], updatedAt: room.updatedAt
    }),
    listFor: (userId) => [...index.values()].filter((room) => room.memberIds.includes(userId)).sort((a, b) => b.updatedAt - a.updatedAt).map((room) => projects.card(room, userId)),

    async duplicate(room, user) {
      const { board, boardOptions, dataFiles, filesystem, todos, libraries, preview, versions, revision, savedSequence } = room;
      const copy = await create(user, room.kind, `${room.name.slice(0, 56)} (copy)`, { board, preview, fresh: room.fresh });
      await storage.copyFiles(room.id, copy.id);
      await storage.copy(room.id, copy.id, { files: versions.slice(-1).map(({ file }) => file), assets: [...new Set([...(versions.at(-1)?.assets || []), ...assetsIn(room, room.project)])] });
      Object.assign(copy, { boardOptions, dataFiles, filesystem, todos, libraries, revision, savedSequence, versions: versions.slice(-1).map((version) => ({ ...version, by: user.id, note: undefined })) });
      await save(copy);
      rooms.delete(copy.id);
      return load(copy.id);
    },
    async remove(id) { rooms.delete(id); index.delete(id); await storage.remove(id); },
    async leave(room, userId) {
      room.memberIds = room.memberIds.filter((id) => id !== userId);
      delete room.memberRoles[userId];
      await save(room);
    },
    async restore(room, file, by) {
      const version = room.versions.find((candidate) => candidate.file === file) || fail(404, 'That version no longer exists.');
      const { data, edits = [] } = storage.readVersion(room.id, version.file);
      await replace(room, { data, edits, by, note: 'Before an older version was opened' });
    },
    forgetIdle() {
      for (const [id, room] of rooms) if (Date.now() - room.usedAt > IDLE && !inUse(id)) rooms.delete(id);
    }
  };
  return projects;
}
