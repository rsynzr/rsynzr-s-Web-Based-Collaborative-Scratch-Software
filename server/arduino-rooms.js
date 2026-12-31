// Live editing for Arduino workspaces. The server puts block changes in one order; every browser applies them in that order.
import { cleanOptions } from '../shared/board-options.js';
import { isBoard } from '../shared/boards.js';

const EVENT_TYPES = new Set([
  'create', 'delete', 'change', 'move', 'var_create', 'var_delete', 'var_rename', 'var_type_change',
  'comment_create', 'comment_delete', 'comment_change', 'comment_move', 'comment_collapse', 'comment_resize'
]);
const MAX_STATE_BYTES = 1_000_000;
const MAX_OP_BYTES = 400_000;
const MAX_LOG_BYTES = 4_000_000;
const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** Settings are remembered for each board, so going back to a board brings them back. */
export function keepOptions(all, board, options) {
  const { [board]: old, ...others } = all || {};
  const clean = cleanOptions(options);
  return Object.fromEntries([...Object.entries(others).slice(-19), ...(Object.keys(clean).length ? [[board, clean]] : [])]);
}

/** The saved blocks of a project, or null when the value cannot be one. */
export function cleanState(value) {
  if (!isObject(value) || Buffer.byteLength(JSON.stringify(value)) > MAX_STATE_BYTES) return null;
  if (value.blocks !== undefined && (!isObject(value.blocks) || !Array.isArray(value.blocks.blocks))) return null;
  if (value.variables !== undefined && !Array.isArray(value.variables)) return null;
  return value;
}

/** Colours of the first blocks, drawn on the project card. */
export function cleanPreview(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 7).filter((item) => /^#[0-9a-f]{6}$/i.test(item?.c)).map((item) => ({
    c: item.c, w: Math.max(1, Math.min(6, Math.round(Number(item.w)) || 1)), d: Math.max(0, Math.min(3, Math.round(Number(item.d)) || 0))
  }));
}

export const documentFor = (room) => ({
  board: room.board, boardOptions: room.boardOptions || {}, libraries: room.libraries || [], revision: room.revision, fresh: Boolean(room.fresh), state: room.project || {}, sequence: room.sequence, baseSequence: room.savedSequence,
  ops: room.edits, acceptedIds: [...room.accepted.keys()].slice(-1000)
});

/** Handles one "arduino:…" message. `record` stores an edit and resolves when it is on disk. */
export function handleArduinoMessage({ message, client, room, canEdit, reply, broadcast, record, saveSettings }) {
  if (message.type === 'arduino:sync') {
    reply({ type: 'arduino:state', document: documentFor(room) });
    return;
  }
  if (message.type === 'arduino:presence') {
    const { x, y, selected, drag } = message;
    const near = (value) => Number.isFinite(value) && Math.abs(value) < 100_000;
    broadcast({
      type: 'arduino:presence', userId: client.connectionId, username: client.user.username,
      ...(near(x) && near(y) && { x, y }),
      selected: typeof selected === 'string' && selected.length <= 64 ? selected : null,
      ...(canEdit && typeof drag?.id === 'string' && drag.id.length <= 64 && near(drag.x) && near(drag.y) && { drag: { id: drag.id, x: drag.x, y: drag.y } })
    }, true);
    return;
  }
  const refuse = (text) => reply({ type: 'arduino:rejected', id: message.id, message: text });
  if (!canEdit) {
    refuse('You can look at this workspace, but not change it.');
    return;
  }
  if (message.type === 'arduino:board') {
    if (!isBoard(message.board) || message.board === room.board) return;
    room.board = message.board;
    saveSettings();
    broadcast({ type: 'arduino:board', board: room.board, username: client.user.username });
    return;
  }
  if (message.type === 'arduino:board-options') {
    if (!isBoard(message.board)) return;
    room.boardOptions = keepOptions(room.boardOptions, message.board, message.options);
    saveSettings();
    broadcast({ type: 'arduino:board-options', board: message.board, options: room.boardOptions[message.board] || {}, username: client.user.username });
    return;
  }
  if (message.type !== 'arduino:op' || typeof message.id !== 'string' || !/^[a-f0-9-]{36}$/.test(message.id)) return;
  if (message.revision !== room.revision) { refuse('The project was replaced.'); return; }
  const known = room.accepted.get(message.id);
  if (known !== undefined) {
    // Sent again after a lost connection.
    reply({ type: 'arduino:op', ...(room.edits.find((op) => op.id === message.id) || { id: message.id, sequence: known, events: [] }) });
    reply({ type: 'arduino:stored', sequence: known });
    return;
  }
  const { events } = message;
  const bytes = Buffer.byteLength(JSON.stringify(events) || '');
  if (!Array.isArray(events) || !events.length || events.length > 2000 || bytes > MAX_OP_BYTES || !events.every((event) => isObject(event) && EVENT_TYPES.has(event.type))) {
    refuse('That change is too large or not valid.');
    return;
  }
  if (room.editBytes + bytes > MAX_LOG_BYTES) { refuse('Too many changes are waiting to be saved. Try again in a moment.'); return; }
  const op = { id: message.id, sequence: room.sequence + 1, revision: room.revision, connectionId: client.connectionId, username: client.user.username, events };
  const written = record(op, bytes);
  broadcast({ type: 'arduino:op', ...op });
  written.then(() => reply({ type: 'arduino:stored', sequence: op.sequence }), () => reply({ type: 'error', message: 'The server could not write your last change to its disk. Save a copy to your computer.' }));
}
