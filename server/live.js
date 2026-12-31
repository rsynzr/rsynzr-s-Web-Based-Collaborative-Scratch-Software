// The live connections of open workspaces: who is here, chat, voice, and passing edits along.
import { randomUUID } from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import { documentFor, handleArduinoMessage } from './arduino-rooms.js';
import { canEdit, roleOf } from './projects.js';
import { createSaving } from './saving.js';
import { createLocks, handleScratchMessage } from './scratch-rooms.js';

const OP = /^[a-f0-9-]{36}$/;

function validSignal(signal) {
  const { description, candidate } = signal || {};
  if (JSON.stringify(signal || null).length > 20_000) return false;
  return (['offer', 'answer'].includes(description?.type) && typeof description.sdp === 'string') || typeof candidate?.candidate === 'string';
}

export function createLive({ log = console } = {}) {
  const clients = new Map(); // socket -> client
  let projects = null;
  let storage = null;
  let active = () => true; // false while this server is a standby
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 1_500_000, perMessageDeflate: { threshold: 4096, serverNoContextTakeover: true, clientNoContextTakeover: true } });

  const send = (socket, payload) => { if (socket.readyState === WebSocket.OPEN) socket.send(typeof payload === 'string' ? payload : JSON.stringify(payload)); };
  /** Sends to everyone in a workspace, except the given connection or socket. */
  function broadcast(roomId, payload, except = null) {
    const text = JSON.stringify(payload);
    for (const [socket, client] of clients) if (client.roomId === roomId && socket !== except && client.connectionId !== except) send(socket, text);
  }
  const inRoom = (roomId) => [...clients.values()].filter((client) => client.roomId === roomId);
  const membersOf = (roomId) => inRoom(roomId).map((client) => ({ id: client.connectionId, userId: client.user.id, name: client.user.displayName, username: client.user.username, voice: client.voice }));
  const showMembers = (roomId) => broadcast(roomId, { type: 'presence', members: membersOf(roomId) });
  function closeSessions(test, reason, code = 4001) { for (const [socket, client] of clients) if (test(client)) socket.close(code, reason); }
  function notify(userId, payload) { for (const [socket, client] of clients) if (client.user.id === userId) send(socket, payload); }

  const locks = createLocks(broadcast);
  const songs = new Map(); // roomId -> song playing in voice
  const toVoice = (roomId, payload) => { for (const [socket, other] of clients) if (other.roomId === roomId && other.voice) send(socket, payload); };
  const saving = createSaving({
    save(id) {
      if (!active()) return true;
      const room = projects.load(id);
      if (!room) return true;
      if (room.kind !== 'scratch') return false;
      const author = [...room.edits].reverse().find((edit) => edit.userId)?.userId || room.ownerId;
      projects.saveVersion(room, { by: author }).then(() => saving.saved(id, room.edits.length > 0), (error) => { if (!error.status) log.error(`Could not save project ${id}:`, error); });
      return true;
    },
    people: (id) => { const room = projects.load(id); return room ? inRoom(id).filter((client) => client.ready && canEdit(room, client.user.id)).map((client) => client.connectionId) : []; },
    ask(id, connectionId) { for (const [socket, client] of clients) if (client.roomId === id && client.connectionId === connectionId) send(socket, { type: 'project:save-please' }); }
  });

  function handle(socket, client, message) {
    if (!active()) return;
    const room = projects.load(client.roomId);
    if (!room || typeof message?.type !== 'string') return;
    const context = {
      message, client, room, canEdit: canEdit(room, client.user.id),
      reply: (payload) => send(socket, payload),
      broadcast: (payload, others = false) => broadcast(room.id, payload, others ? socket : null),
      record(edit, bytes) { saving.changed(room.id, client.connectionId, bytes); return projects.record(room, edit, bytes); }
    };
    if (message.type === 'chat:send') chat(socket, client, room, message);
    else if (message.type === 'voice:state') { client.voice = Boolean(message.active); showMembers(room.id);
      const song = songs.get(room.id);
      if (!inRoom(room.id).some((other) => other.voice)) songs.delete(room.id);
      else if (client.voice && song) send(socket, { type: 'voice:music', song, elapsed: (Date.now() - song.at) / 1000 });
    }
    else if (message.type === 'voice:music') {
      if (!client.voice || (message.resume && songs.has(room.id))) return;
      const elapsed = Math.max(0, Number(message.elapsed) || 0);
      const { id, title } = message.song || {};
      const song = /^[\w-]{1,20}~[\w-]{1,64}$/.test(id || '') ? { id, title: String(title || '').slice(0, 200), at: Date.now() - elapsed * 1000 } : null;
      if (song) songs.set(room.id, song); else songs.delete(room.id);
      toVoice(room.id, { type: 'voice:music', song, elapsed });
    }
    else if (message.type === 'voice:signal') {
      if (!validSignal(message.signal)) return;
      for (const [peer, other] of clients) if (other.roomId === room.id && other.connectionId === message.target) send(peer, { type: 'voice:signal', from: client.connectionId, signal: message.signal });
    } else if (room.kind === 'arduino' && message.type.startsWith('arduino:')) handleArduinoMessage({ ...context, saveSettings: () => void projects.save(room).catch((error) => log.error('Could not save a project:', error)) });
    else if (room.kind === 'scratch' && /^(workspace|project):/.test(message.type)) {
      if (room.project || message.type === 'workspace:cursor') handleScratchMessage({ ...context, id: room.id, locks });
      else if (OP.test(message.id || '')) send(socket, { type: 'project:edit-rejected', id: message.id, message: 'The project is still being opened.' });
    }
  }

  function chat(socket, client, room, message) {
    const now = Date.now();
    client.chats = (client.chats || []).filter((time) => now - time < 10_000);
    if (client.chats.length >= 10) { send(socket, { type: 'error', message: 'Please wait before sending more chat messages.' }); return; }
    const text = typeof message.text === 'string' ? message.text.trim().slice(0, 1000) : '';
    const media = typeof message.media === 'string' && message.media.length <= 1_400_000 && /^data:(image\/(png|jpeg|gif|webp)|video\/(mp4|webm|quicktime)|audio\/(webm|mp4|ogg))(;codecs=[\w.,-]+)?;base64,[A-Za-z0-9+/=]+$/.test(message.media) ? message.media : null;
    if (!text && !media) return;
    client.chats.push(now);
    const entry = { id: randomUUID(), userId: client.user.id, name: client.user.displayName, username: client.user.username, text, time: now, ...(media && { media }) };
    room.messages = [...room.messages, entry].slice(-100);
    // Only the newest 6 files are kept, so the saved chat stays small.
    let files = 0;
    for (let i = room.messages.length - 1; i >= 0; i--) if (room.messages[i].media && ++files > 6) room.messages[i] = { ...room.messages[i], media: undefined, text: room.messages[i].text || '(file removed)' };
    broadcast(room.id, { type: 'chat:message', message: entry });
    storage.writeChat(room.id, room.messages).catch((error) => log.error('Could not save the chat:', error));
  }

  sockets.on('connection', (socket, request, { user, hash, expiresAt, roomId }) => {
    const client = { user, sessionHash: hash, roomId, connectionId: randomUUID(), voice: false, ready: false, alive: true, count: 0, since: Date.now() };
    clients.set(socket, client);
    const room = projects.load(roomId);
    send(socket, {
      type: 'welcome', id: client.connectionId, kind: room.kind, projectName: room.name, role: roleOf(room, user.id),
      ...(room.kind === 'arduino' ? { document: documentFor(room) } : { projectRevision: room.revision, empty: !room.project }),
      iceServers: JSON.parse(process.env.ICE_SERVERS || 'null'), messages: room.messages, members: membersOf(roomId)
    });
    for (const lock of locks.list(roomId)) send(socket, { type: 'workspace:lock-state', action: 'locked', ...lock, userId: lock.connectionId });
    showMembers(roomId);

    // A browser that just arrived is asked to save only after it had time to open the project.
    const settled = setTimeout(() => { client.ready = true; }, 5000);
    if (room.edits.length) saving.changed(roomId, null);
    const expires = setTimeout(() => socket.close(4001, 'Session expired'), Math.min(expiresAt - Date.now(), 2_147_000_000));
    socket.on('pong', () => { client.alive = true; });
    socket.on('message', (raw) => {
      const now = Date.now();
      if (now - client.since > 10_000) Object.assign(client, { since: now, count: 0 });
      client.count += 1;
      if (client.count > 3000) { socket.close(1008, 'Message rate limit exceeded'); return; }
      try { handle(socket, client, JSON.parse(raw.toString())); } catch (error) {
        log.error('Could not handle a collaboration message:', error);
        send(socket, { type: 'error', message: 'Something went wrong on the server. Reload the page if edits stop appearing.' });
      }
    });
    socket.on('close', () => {
      clearTimeout(settled);
      clearTimeout(expires);
      clients.delete(socket);
      locks.releaseFor(roomId, client.connectionId);
      showMembers(roomId);
      if (!inRoom(roomId).some((other) => other.voice)) songs.delete(roomId);
      if (!active()) return;
      if (!inRoom(roomId).length) saving.left(roomId);
    });
    socket.on('error', (error) => log.error('Collaboration connection:', error.message));
  });

  const timers = [
    setInterval(() => saving.tick(), 1000),
    setInterval(() => {
      for (const [socket, client] of clients) {
        if (!client.alive) { socket.terminate(); continue; }
        client.alive = false;
        socket.ping();
      }
    }, 30_000),
    setInterval(() => projects.forgetIdle(), 60_000)
  ];
  timers.forEach((timer) => timer.unref());

  return {
    broadcast, closeSessions, notify, locks, saving, inUse: (roomId) => inRoom(roomId).length > 0,
    use(parts) { ({ projects = projects, storage = storage, active = active } = parts); },
    accept(request, socket, head, session) { sockets.handleUpgrade(request, socket, head, (webSocket) => sockets.emit('connection', webSocket, request, session)); },
    stop() { timers.forEach(clearInterval); for (const socket of clients.keys()) socket.close(1012, 'Server restarting'); }
  };
}
