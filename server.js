import 'dotenv/config';
import { createServer } from 'node:http';
import { appendFileSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, unlinkSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  createHash,
  timingSafeEqual
} from 'node:crypto';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { WebSocketServer, WebSocket } from 'ws';
import { rmSync as removeFile } from 'node:fs';
import { scryptSync } from 'node:crypto';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

import { ACCOUNT_TYPES, handleSchool, submissionKey } from './school-api.js';

const scrypt = promisify(scryptCallback);
const root = fileURLToPath(new URL('.', import.meta.url));
const dataDirectory = resolve(process.env.DATA_DIR || join(root, 'data'));
const accountsPath = join(dataDirectory, 'accounts.json');
const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 4173);
const sessionLifetime = 30 * 24 * 60 * 60 * 1000;
const inviteLifetime = 7 * 24 * 60 * 60 * 1000;
const maxBodySize = 1_100_000;
const maxSb3UploadBytes = 25 * 1024 * 1024;
const maxSb3UnpackedBytes = 100 * 1024 * 1024;
const maxSb3RequestBytes = 38 * 1024 * 1024;
const maxProjectDraftBytes = 8 * 1024 * 1024;
const maxPendingProjectEventBytes = 1_000_000;
const allowedEventTypes = new Set([
  'create', 'delete', 'change', 'move',
  'var_create', 'var_delete', 'var_rename',
  'block_comment_create', 'block_comment_delete', 'block_comment_change',
  'block_comment_move', 'block_comment_resize', 'block_comment_collapse',
  'comment_create', 'comment_delete', 'comment_change', 'comment_move'
]);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

mkdirSync(dataDirectory, { recursive: true });

let accounts = { users: {}, sessions: {} };
try {
  accounts = JSON.parse(readFileSync(accountsPath, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const rooms = new Map();
const roomIds = new Set(readdirSync(dataDirectory)
  .filter((name) => /^[a-f0-9]{24}\.json$/.test(name))
  .map((name) => name.slice(0, -5)));
const clients = new Map();
const roomLocks = new Map();
const loginAttempts = new Map();
const checkpointRequested = new Set();
const pendingProjectEvents = new Map();
const server = createServer();
const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 1_500_000 });

function persistJson(path, data) {
  const temporaryPath = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temporaryPath, JSON.stringify(data), { mode: 0o600 });
  renameSync(temporaryPath, path);
}

function persistAccounts() {
  persistJson(accountsPath, accounts);
}

function cleanRoomId(value) {
  return typeof value === 'string' && /^[a-f0-9]{24}$/.test(value) ? value : null;
}

function roomData(roomId) {
  if (!rooms.has(roomId)) {
    const path = join(dataDirectory, `${roomId}.json`);
    let data;
    try {
      data = JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') console.error(`Could not read room ${roomId}:`, error);
      data = null;
    }
    if (!data || !Array.isArray(data.memberIds) || !data.ownerId) return null;
    data.memberRoles ||= {};
    for (const memberId of data.memberIds) {
      data.memberRoles[memberId] ||= memberId === data.ownerId ? 'owner' : 'editor';
    }
    data.invitations ||= [];
    data.events ||= [];
    data.acceptedIds ||= [];
    data.messages ||= [];
    data.sequence ||= 0;
    data.baseSequence ||= 0;
    data.snapshot ||= { blocks: { languageVersion: 0, blocks: [] } };
    data.targetId ||= 'sprite1';
    data.targetName ||= 'Sprite1';
    data.projectRevision ||= 'legacy';
    data.sb3Revision ||= null;
    data.projectTargetCount ||= 0;
    data.projectSequence ||= 0;
    data.projectDraftSequence ||= 0;
    data.projectEvents ||= [];
    data.projectAcceptedIds ||= [];
    try {
      const savedDraft = JSON.parse(readFileSync(projectDraftPath(roomId), 'utf8'));
      if (savedDraft.projectRevision === data.projectRevision &&
          savedDraft.project && Number.isSafeInteger(savedDraft.sequence)) {
        data.projectDraft = savedDraft.project;
        data.projectDraftSequence = savedDraft.sequence;
        data.projectSequence = Math.max(data.projectSequence, savedDraft.sequence);
        data.projectAcceptedIds = Array.isArray(savedDraft.acceptedIds) ? savedDraft.acceptedIds : [];
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error(`Could not read project draft for room ${roomId}:`, error);
        return null;
      }
    }
    try {
      const journal = readFileSync(projectEventLogPath(roomId), 'utf8');
      const lines = journal.split('\n');
      if (lines.at(-1) !== '') lines.pop();
      for (const line of lines) {
        if (!line) continue;
        const operation = JSON.parse(line);
        if (operation.projectRevision !== data.projectRevision ||
            !Number.isSafeInteger(operation.sequence) ||
            operation.sequence <= data.projectDraftSequence) continue;
        if (data.projectEvents.some((existing) => existing.id === operation.id)) continue;
        data.projectEvents.push(operation);
        data.projectSequence = Math.max(data.projectSequence, operation.sequence);
        data.projectAcceptedIds.push(operation.id);
      }
      data.projectAcceptedIds = [...new Set(data.projectAcceptedIds)].slice(-10_000);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error(`Could not read project edit journal for room ${roomId}:`, error);
        return null;
      }
    }
    rooms.set(roomId, data);
  }
  return rooms.get(roomId);
}

function persistRoom(roomId) {
  const data = roomData(roomId);
  data.updatedAt = Date.now();
  const {
    projectDraft,
    projectEvents,
    projectAcceptedIds,
    ...metadata
  } = data;
  persistJson(join(dataDirectory, `${roomId}.json`), metadata);
}

function projectDraftPath(roomId) {
  return join(dataDirectory, `${roomId}.draft.json`);
}

function projectEventLogPath(roomId) {
  return join(dataDirectory, `${roomId}.draft-events.jsonl`);
}

function archivePath(roomId, revision) {
  if (!/^[a-f0-9-]{36}$/.test(revision)) throw new Error('Invalid archive revision.');
  return join(dataDirectory, `${roomId}-${revision}.sb3`);
}

function persistBinary(path, bytes) {
  const temporaryPath = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temporaryPath, bytes, { mode: 0o600 });
  renameSync(temporaryPath, path);
}

function queueProjectEvent(roomId, operation) {
  let pending = pendingProjectEvents.get(roomId);
  if (!pending) {
    pending = [];
    pendingProjectEvents.set(roomId, pending);
  }
  pending.push(operation);
}

function flushProjectEventLogs() {
  for (const [roomId, pending] of pendingProjectEvents) {
    if (!pending.length) continue;
    try {
      const records = pending.map((operation) => JSON.stringify(operation)).join('\n') + '\n';
      appendFileSync(projectEventLogPath(roomId), records, { mode: 0o600 });
      pendingProjectEvents.delete(roomId);
    } catch (error) {
      console.error(`Could not flush project edit journal for room ${roomId}:`, error);
      for (const [socket, client] of clients) {
        if (client.roomId === roomId) {
          send(socket, {
            type: 'error',
            message: 'A project edit is still syncing to durable storage. Keep this editor open and retry.'
          });
        }
      }
    }
  }
}

function hasUntrustedExtension(project) {
  return Object.values(project?.extensionURLs || {})
    .some((value) => !String(value).startsWith('https://extensions.turbowarp.org/'));
}

function inspectSb3(bytes) {
  if (bytes.length < 22) {
    throw Object.assign(new Error('This is not a valid Scratch .sb3 archive.'), { status: 400 });
  }
  if (bytes.length > maxSb3UploadBytes) {
    throw Object.assign(new Error('The .sb3 file must be smaller than 25 MB.'), { status: 413 });
  }
  let entryCount = 0;
  let uncompressedBytes = 0;
  let invalidArchive = '';
  let files;
  try {
    files = unzipSync(bytes, {
      filter: (entry) => {
        entryCount += 1;
        uncompressedBytes += entry.originalSize || 0;
        if (entryCount > 2_000) invalidArchive = 'The project contains too many files.';
        if (uncompressedBytes > maxSb3UnpackedBytes) invalidArchive = 'The expanded project is too large.';
        if (!/^[a-zA-Z0-9._-]{1,128}$/.test(entry.name) ||
            entry.name === '.' || entry.name === '..') {
          invalidArchive = 'The archive contains an unsafe filename.';
        }
        if (entry.compression !== 0 && entry.compression !== 8) {
          invalidArchive = 'The archive uses an unsupported compression format.';
        }
        return !invalidArchive;
      }
    });
  } catch {
    throw Object.assign(new Error('This is not a valid Scratch .sb3 archive.'), { status: 400 });
  }
  if (invalidArchive) throw Object.assign(new Error(invalidArchive), { status: 400 });
  if (!files['project.json'] || files['project.json'].length > 8 * 1024 * 1024) {
    throw Object.assign(new Error('The Scratch archive is missing a valid project.json.'), { status: 400 });
  }
  let project;
  try {
    project = JSON.parse(strFromU8(files['project.json']));
  } catch {
    throw Object.assign(new Error('The Scratch project metadata is invalid.'), { status: 400 });
  }
  if (!project || typeof project !== 'object' || Array.isArray(project) ||
      !Array.isArray(project.targets) || project.targets.length < 1 || project.targets.length > 100) {
    throw Object.assign(new Error('The Scratch project has an invalid target list.'), { status: 400 });
  }
  const blockCount = project.targets.reduce((count, target) => {
    if (!target || !target.blocks || typeof target.blocks !== 'object' || Array.isArray(target.blocks)) {
      throw Object.assign(new Error('A Scratch target has invalid blocks.'), { status: 400 });
    }
    return count + Object.keys(target.blocks).length;
  }, 0);
  if (blockCount > 100_000) {
    throw Object.assign(new Error('The Scratch project contains too many blocks.'), { status: 413 });
  }
  if (hasUntrustedExtension(project)) {
    throw Object.assign(new Error('Custom extensions from unknown sources are not allowed.'), { status: 400 });
  }
  return project;
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function parseCookies(request) {
  const result = {};
  for (const part of (request.headers.cookie || '').split(';')) {
    const separator = part.indexOf('=');
    if (separator > 0) result[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
  }
  return result;
}

function authSession(request, persistExpired = true) {
  const token = parseCookies(request).sid;
  if (!token) return null;
  const tokenHash = sha256(token);
  const session = accounts.sessions[tokenHash];
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    delete accounts.sessions[tokenHash];
    if (persistExpired) persistAccounts();
    return null;
  }
  const user = accounts.users[session.userId];
  return user ? { user, tokenHash, expiresAt: session.expiresAt } : null;
}

function authUser(request, persistExpired = true) {
  return authSession(request, persistExpired)?.user || null;
}

function isRoomMember(data, userId) {
  return data?.memberIds.includes(userId) || false;
}

function roomRole(data, userId) {
  if (!isRoomMember(data, userId)) return null;
  return userId === data.ownerId ? 'owner' : data.memberRoles?.[userId] || 'editor';
}

function canEditRoom(data, userId) {
  return ['owner', 'editor'].includes(roomRole(data, userId));
}

function userProjects(userId) {
  const projects = [];
  for (const roomId of roomIds) {
    const data = roomData(roomId);
    if (!isRoomMember(data, userId)) continue;
    projects.push({
      id: roomId,
      name: data.name,
      role: roomRole(data, userId),
      memberCount: data.memberIds.length,
      updatedAt: data.updatedAt || data.createdAt || 0
    });
  }
  return projects.sort((left, right) => right.updatedAt - left.updatedAt);
}

function userInvitations(userId) {
  const invitations = [];
  for (const roomId of roomIds) {
    const data = roomData(roomId);
    if (!data) continue;
    for (const invitation of data.invitations) {
      if (invitation.userId !== userId) continue;
      invitations.push({
        id: invitation.id,
        projectId: roomId,
        projectName: data.name,
        role: invitation.role,
        invitedBy: accounts.users[invitation.invitedBy]?.username || 'project owner',
        createdAt: invitation.createdAt
      });
    }
  }
  return invitations.sort((left, right) => right.createdAt - left.createdAt);
}

function requestCheckpoint(roomId) {
  if (checkpointRequested.has(roomId)) return;
  checkpointRequested.add(roomId);
  const data = roomData(roomId);
  for (const [peerSocket, peer] of clients) {
    if (peer.roomId === roomId) send(peerSocket, { type: 'snapshot:request', sequence: data.sequence });
  }
}

function roomMembers(roomId) {
  return [...clients.values()]
    .filter((client) => client.roomId === roomId)
    .map((client) => ({
      id: client.connectionId,
      userId: client.user.id,
      name: client.user.displayName,
      username: client.user.username,
      voice: client.voice
    }));
}

function send(socket, payload) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
}

function broadcastMembers(roomId) {
  const members = roomMembers(roomId);
  for (const [socket, client] of clients) {
    if (client.roomId === roomId) send(socket, { type: 'presence', members });
  }
}

function broadcastRoom(roomId, payload, exceptSocket = null) {
  for (const [socket, client] of clients) {
    if (client.roomId === roomId && socket !== exceptSocket) send(socket, payload);
  }
}

function locksForRoom(roomId) {
  let locks = roomLocks.get(roomId);
  if (!locks) {
    locks = new Map();
    roomLocks.set(roomId, locks);
  }
  return locks;
}

function releaseRoomLock(roomId, lockId) {
  const locks = locksForRoom(roomId);
  const lock = locks.get(lockId);
  if (!lock) return;
  locks.delete(lockId);
  if (locks.size === 0) roomLocks.delete(roomId);
  broadcastRoom(roomId, {
    type: 'workspace:lock-state',
    action: 'unlocked',
    lockId,
    targetId: lock.targetId,
    blockIds: lock.blockIds
  });
}

function releaseRoomLocks(roomId) {
  const locks = roomLocks.get(roomId);
  if (!locks) return;
  for (const lockId of locks.keys()) releaseRoomLock(roomId, lockId);
}

function releaseClientLocks(roomId, connectionId) {
  const locks = roomLocks.get(roomId);
  if (!locks) return;
  for (const [lockId, lock] of locks) {
    if (lock.connectionId === connectionId) releaseRoomLock(roomId, lockId);
  }
}

function sendError(response, status, message) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify({ error: message }));
}

function sendJson(response, status, data, headers = {}) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...headers
  });
  response.end(JSON.stringify(data));
}

function readBody(request, limit = maxBodySize) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        rejected = true;
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      if (rejected) return;
      try {
        const body = Buffer.concat(chunks).toString('utf8');
        const parsed = body ? JSON.parse(body) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(Object.assign(new Error('Request body must be a JSON object.'), { status: 400 }));
          return;
        }
        resolveBody(parsed);
      } catch {
        reject(Object.assign(new Error('Invalid JSON request body.'), { status: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function cookieHeader(request, token, maxAge) {
  const secure = request.socket.encrypted || process.env.COOKIE_SECURE === 'true';
  return `sid=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

function validateOrigin(request) {
  const origin = request.headers.origin;
  if (!origin) return true;
  try {
    const parsedOrigin = new URL(origin);
    const expectedProtocol = request.socket.encrypted || process.env.COOKIE_SECURE === 'true'
      ? 'https:'
      : 'http:';
    return parsedOrigin.host === request.headers.host && parsedOrigin.protocol === expectedProtocol;
  } catch {
    return false;
  }
}

function takeLoginAttempt(request, name = '', limit = 30) {
  const forwardedIp = process.env.TRUST_CF_HEADERS === 'true'
    ? request.headers['cf-connecting-ip']
    : null;
  const key = name + '|' + ((Array.isArray(forwardedIp) ? forwardedIp[0] : forwardedIp) ||
    request.socket.remoteAddress || 'unknown');
  const now = Date.now();
  const attempts = (loginAttempts.get(key) || []).filter((time) => now - time < 60_000);
  if (attempts.length >= limit) return false;
  attempts.push(now);
  loginAttempts.set(key, attempts);
  if (loginAttempts.size > 2000) {
    for (const [address, times] of loginAttempts) {
      if (!times.some((time) => now - time < 60_000)) loginAttempts.delete(address);
    }
  }
  return true;
}

function publicUser(user) {
  return { id: user.id, username: user.username, displayName: user.displayName, type: user.type || 'personal' };
}

function loginSession(user, request, response) {
  const token = randomBytes(32).toString('base64url');
  accounts.sessions[sha256(token)] = { userId: user.id, expiresAt: Date.now() + sessionLifetime };
  for (const [hash, session] of Object.entries(accounts.sessions)) {
    if (session.expiresAt <= Date.now()) delete accounts.sessions[hash];
  }
  persistAccounts();
  sendJson(response, 200, { user: publicUser(user) }, {
    'set-cookie': cookieHeader(request, token, Math.floor(sessionLifetime / 1000))
  });
}

function timingSafeHashEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string' || left.length !== right.length) return false;
  return timingSafeEqual(Buffer.from(left), Buffer.from(right));
}

async function handleApi(request, response, url) {
  const path = url.pathname;
  const method = request.method;

  if (method === 'GET' && path === '/api/health') {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (method === 'GET' && path === '/api/auth/me') {
    const user = authUser(request);
    sendJson(response, 200, { user: user ? publicUser(user) : null });
    return;
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method) && !validateOrigin(request)) {
    sendError(response, 403, 'Request origin is not allowed.');
    return;
  }

  if (method === 'POST' && path === '/api/auth/register') {
    if (!takeLoginAttempt(request, 'register', 60)) {
      sendError(response, 429, 'Too many attempts. Try again in one minute.');
      return;
    }
    const body = await readBody(request);
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 32) : '';
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      sendError(response, 400, 'Username must be 3–24 characters: letters, numbers, or underscores.');
      return;
    }
    if (password.length < 10 || password.length > 128) {
      sendError(response, 400, 'Password must be 10–128 characters long.');
      return;
    }
    if (Object.values(accounts.users).some((user) => user.username === username)) {
      sendError(response, 409, 'That username is already taken.');
      return;
    }
    if (body.type === 'school') {
      const expected = process.env.SCHOOL_SIGNUP_CODE || '';
      if (expected && !timingSafeHashEqual(sha256(expected), sha256(String(body.schoolCode || '')))) {
        return sendError(response, 403, 'A valid school sign-up code is required. Ask the server owner.');
      }
    }
    const salt = randomBytes(16).toString('hex');
    const passwordHash = await scrypt(password, salt, 64);
    if (Object.values(accounts.users).some((other) => other.username === username)) return sendError(response, 409, 'That username is already taken.');
    const user = {
      id: randomUUID(),
      username,
      displayName: displayName || username,
      type: ACCOUNT_TYPES.includes(body.type) ? body.type : 'personal',
      salt,
      passwordHash: passwordHash.toString('hex'),
      createdAt: Date.now()
    };
    accounts.users[user.id] = user;
    loginSession(user, request, response);
    return;
  }

  if (method === 'POST' && path === '/api/auth/login') {
    if (!takeLoginAttempt(request, 'login', 300)) {
      sendError(response, 429, 'Too many attempts. Try again in one minute.');
      return;
    }
    const body = await readBody(request);
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!takeLoginAttempt(request, `user:${username.slice(0, 24)}`, 10)) return sendError(response, 429, 'Too many attempts. Try again in one minute.');
    const user = Object.values(accounts.users).find((candidate) => candidate.username === username);
    const salt = user?.salt || '00000000000000000000000000000000';
    const expectedHash = user?.passwordHash || '0'.repeat(128);
    const actualHash = (await scrypt(password.slice(0, 128), salt, 64)).toString('hex');
    if (!user || !timingSafeHashEqual(expectedHash, actualHash)) {
      sendError(response, 401, 'Incorrect username or password.');
      return;
    }
    if (user.disabledBy) return sendError(response, 403, 'This account was disabled by your school admin.');
    loginSession(user, request, response);
    return;
  }

  if (method === 'POST' && path === '/api/auth/logout') {
    const token = parseCookies(request).sid;
    if (token) {
      const tokenHash = sha256(token);
      delete accounts.sessions[tokenHash];
      persistAccounts();
      for (const [socket, client] of clients) {
        if (client.sessionHash === tokenHash) socket.close(4001, 'Session ended');
      }
    }
    sendJson(response, 200, { ok: true }, { 'set-cookie': cookieHeader(request, '', 0) });
    return;
  }

  const user = authUser(request);
  if (!user) {
    sendError(response, 401, 'Please log in to your account first.');
    return;
  }

  if (method === 'POST' && path === '/api/auth/password') {
    if (!takeLoginAttempt(request, `password:${user.id}`, 5)) return sendError(response, 429, 'Too many attempts. Try again in one minute.');
    const body = await readBody(request);
    const account = accounts.users[user.id];
    const next = String(body.password || '');
    const current = (await scrypt(String(body.current || '').slice(0, 128), account.salt, 64)).toString('hex');
    if (!timingSafeHashEqual(account.passwordHash, current)) return sendError(response, 403, 'Current password is incorrect.');
    if (next.length < 10 || next.length > 128) return sendError(response, 400, 'Password must be 10–128 characters long.');
    account.salt = randomBytes(16).toString('hex');
    account.passwordHash = (await scrypt(next, account.salt, 64)).toString('hex');
    for (const [hash, session] of Object.entries(accounts.sessions)) {
      if (session.userId === user.id) delete accounts.sessions[hash];
    }
    for (const [socket, client] of clients) if (client.user.id === user.id) socket.close(4001, 'Password changed');
    loginSession(account, request, response);
    return;
  }

  if (path === '/api/school' || path.startsWith('/api/school/')) {
    if (['/api/school/join', '/api/school/submit', '/api/school/users'].includes(path) && !takeLoginAttempt(request, `${path}:${user.id}`, 10)) {
      sendError(response, 429, 'Too many attempts. Try again in one minute.');
      return;
    }
    const body = method === 'POST' ? await readBody(request) : {};
    const submissionPath = (key) => join(dataDirectory, `submission-${key}.sb3`);
    if (method === 'GET' && path === '/api/school/submission') {
      const key = submissionKey(accounts, user, url.searchParams.get('assignment'), url.searchParams.get('student'));
      if (!key) return sendError(response, 404, 'Submission not found.');
      const bytes = readFileSync(submissionPath(key));
      response.writeHead(200, { 'content-type': 'application/x.scratch.sb3', 'cache-control': 'no-store',
        'content-disposition': 'attachment; filename="submission.sb3"', 'x-content-type-options': 'nosniff' });
      response.end(bytes);
      return;
    }
    const pending = [];
    const store = {
      newPassword: (account, password) => pending.push([account, password]),
      submit(projectId, key) {
        const data = cleanRoomId(projectId) && roomData(projectId);
        if (!data || !canEditRoom(data, user.id)) return { error: 'Workspace not found.' };
        if (!data.sb3Revision) return { error: 'Open this workspace in the editor until it saves, then submit.' };
        const files = unzipSync(readFileSync(archivePath(projectId, data.sb3Revision)));
        if (hasUntrustedExtension(data.projectDraft || JSON.parse(strFromU8(files['project.json'])))) return { error: 'Projects with custom extensions cannot be submitted.' };
        if (data.projectDraft) files['project.json'] = strToU8(JSON.stringify(data.projectDraft));
        persistBinary(submissionPath(key), zipSync(files, { level: 1 }));
        return { name: data.name };
      },
      remove: (key) => removeFile(submissionPath(key), { force: true }),
      setPassword(target, password) {
        target.salt = randomBytes(16).toString('hex');
        target.passwordHash = scryptSync(password, target.salt, 64).toString('hex');
      },
      signOut(userId) {
        for (const [hash, session] of Object.entries(accounts.sessions)) {
          if (session.userId !== userId) continue;
          delete accounts.sessions[hash];
          for (const [socket, client] of clients) if (client.sessionHash === hash) socket.close(4001, 'Session ended');
        }
      }
    };
    const result = handleSchool({ accounts, user, method, path, body, store });
    // Hash new passwords off the main thread, four at a time, so live editing keeps running.
    for (let i = 0; i < pending.length; i += 4) {
      await Promise.all(pending.slice(i, i + 4).map(async ([account, password]) => {
        account.salt = randomBytes(16).toString('hex');
        account.passwordHash = (await scrypt(password, account.salt, 64)).toString('hex');
      }));
    }
    persistAccounts();
    sendJson(response, result.status, result.data);
    return;
  }

  if (method === 'GET' && path === '/api/projects') {
    sendJson(response, 200, { projects: userProjects(user.id) });
    return;
  }

  if (method === 'GET' && path === '/api/invitations') {
    sendJson(response, 200, { invitations: userInvitations(user.id) });
    return;
  }

  const invitationResponseMatch = path.match(/^\/api\/invitations\/([a-f0-9-]{36})\/(accept|decline)$/);
  if (method === 'POST' && invitationResponseMatch) {
    let matchedRoom = null;
    let matchedInvitation = null;
    for (const candidateRoomId of roomIds) {
      const candidate = roomData(candidateRoomId);
      const invitation = candidate?.invitations.find((item) =>
        item.id === invitationResponseMatch[1] && item.userId === user.id
      );
      if (invitation) {
        matchedRoom = candidate;
        matchedInvitation = invitation;
        break;
      }
    }
    if (!matchedRoom || !matchedInvitation) {
      sendError(response, 404, 'Invitation not found.');
      return;
    }
    matchedRoom.invitations = matchedRoom.invitations.filter(
      (invitation) => invitation.id !== matchedInvitation.id
    );
    if (invitationResponseMatch[2] === 'accept' && !isRoomMember(matchedRoom, user.id)) {
      matchedRoom.memberIds.push(user.id);
      matchedRoom.memberRoles[user.id] = matchedInvitation.role;
    }
    persistRoom(matchedRoom.id);
    if (invitationResponseMatch[2] === 'accept') {
      sendJson(response, 200, {
        project: {
          id: matchedRoom.id,
          name: matchedRoom.name,
          role: roomRole(matchedRoom, user.id),
          memberCount: matchedRoom.memberIds.length
        }
      });
    } else {
      sendJson(response, 200, { ok: true });
    }
    return;
  }

  if (method === 'POST' && path === '/api/projects') {
    const body = await readBody(request);
    const snapshotJson = JSON.stringify(body.snapshot);
    if (!body.snapshot || typeof body.snapshot !== 'object' || snapshotJson.length > 1_000_000) {
      sendError(response, 400, 'The project snapshot is invalid.');
      return;
    }
    const roomId = randomBytes(12).toString('hex');
    const data = {
      id: roomId,
      name: 'Scratch Project',
      ownerId: user.id,
      memberIds: [user.id],
      memberRoles: { [user.id]: 'owner' },
      invitations: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      inviteHash: null,
      inviteExpiresAt: null,
      snapshot: body.snapshot,
      baseSequence: 0,
      sequence: 0,
      events: [],
      acceptedIds: [],
      messages: [],
      targetId: 'sprite1',
      targetName: 'Sprite1',
      projectRevision: randomUUID(),
      sb3Revision: null,
      projectTargetCount: 0,
      projectSequence: 0,
      projectDraftSequence: 0,
      projectEvents: [],
      projectAcceptedIds: []
    };
    rooms.set(roomId, data);
    roomIds.add(roomId);
    persistRoom(roomId);
    sendJson(response, 201, {
      project: {
        id: roomId,
        name: data.name,
        role: 'owner',
        targetId: data.targetId,
        targetName: data.targetName
      }
    });
    return;
  }

  const projectMembersMatch = path.match(/^\/api\/projects\/([a-f0-9]{24})\/members(?:\/([a-f0-9-]{36}))?$/);
  if (projectMembersMatch) {
    const projectId = cleanRoomId(projectMembersMatch[1]);
    const data = roomData(projectId);
    if (!data || !isRoomMember(data, user.id)) {
      sendError(response, 404, 'Project not found.');
      return;
    }
    if (method === 'GET' && !projectMembersMatch[2]) {
      sendJson(response, 200, {
        members: data.memberIds.map((memberId) => {
          const member = accounts.users[memberId];
          return {
            id: memberId,
            username: member?.username || 'unknown',
            displayName: member?.displayName || 'Unknown user',
            role: roomRole(data, memberId)
          };
        })
      });
      return;
    }
    if (data.ownerId !== user.id) {
      sendError(response, 403, 'Only the project owner can manage permissions.');
      return;
    }
    const memberId = projectMembersMatch[2];
    if (!memberId || memberId === data.ownerId || !isRoomMember(data, memberId)) {
      sendError(response, 404, 'Project member not found.');
      return;
    }
    if (method === 'PATCH') {
      const body = await readBody(request);
      if (!['editor', 'viewer'].includes(body.role)) {
        sendError(response, 400, 'Role must be editor or viewer.');
        return;
      }
      data.memberRoles[memberId] = body.role;
      persistRoom(projectId);
      for (const [peerSocket, peer] of clients) {
        if (peer.roomId === projectId) {
          send(peerSocket, {
            type: 'project:permissions-updated',
            userId: memberId,
            role: body.role
          });
        }
      }
      sendJson(response, 200, { ok: true, role: body.role });
      return;
    }
    if (method === 'DELETE') {
      data.memberIds = data.memberIds.filter((id) => id !== memberId);
      delete data.memberRoles[memberId];
      persistRoom(projectId);
      for (const [peerSocket, peer] of clients) {
        if (peer.roomId === projectId && peer.user.id === memberId) {
          peerSocket.close(4003, 'Project access revoked');
        }
      }
      sendJson(response, 200, { ok: true });
      return;
    }
  }

  const projectInvitationsMatch = path.match(/^\/api\/projects\/([a-f0-9]{24})\/invitations$/);
  if (method === 'POST' && projectInvitationsMatch) {
    const projectId = cleanRoomId(projectInvitationsMatch[1]);
    const data = roomData(projectId);
    if (!data || !isRoomMember(data, user.id)) {
      sendError(response, 404, 'Project not found.');
      return;
    }
    if (data.ownerId !== user.id) {
      sendError(response, 403, 'Only the project owner can invite collaborators.');
      return;
    }
    const body = await readBody(request);
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const role = body.role === 'viewer' ? 'viewer' : body.role === 'editor' ? 'editor' : '';
    const invitedUser = Object.values(accounts.users).find((candidate) => candidate.username === username);
    if (!/^[a-z0-9_]{3,24}$/.test(username) || !role) {
      sendError(response, 400, 'Enter a valid username and choose editor or viewer access.');
      return;
    }
    if (!invitedUser) {
      sendError(response, 404, 'No account exists with that username.');
      return;
    }
    if (isRoomMember(data, invitedUser.id)) {
      sendError(response, 409, 'That user is already a project member.');
      return;
    }
    if (data.invitations.some((invitation) => invitation.userId === invitedUser.id)) {
      sendError(response, 409, 'That user already has a pending invitation.');
      return;
    }
    const invitation = {
      id: randomUUID(),
      userId: invitedUser.id,
      invitedBy: user.id,
      role,
      createdAt: Date.now()
    };
    data.invitations.push(invitation);
    persistRoom(projectId);
    for (const [peerSocket, peer] of clients) {
      if (peer.user.id === invitedUser.id) {
        send(peerSocket, { type: 'inbox:invitation' });
      }
    }
    sendJson(response, 201, { invitation: { id: invitation.id, username, role } });
    return;
  }

  const archiveMatch = path.match(/^\/api\/projects\/([a-f0-9]{24})\/(sb3|draft|import|target)$/);
  if (archiveMatch) {
    const roomId = cleanRoomId(archiveMatch[1]);
    const action = archiveMatch[2];
    const data = roomData(roomId);
    if (!data) {
      sendError(response, 404, 'Project not found.');
      return;
    }
    if (!isRoomMember(data, user.id)) {
      sendError(response, 403, 'You are not a member of this project.');
      return;
    }
    if (method === 'POST' && ['draft', 'import', 'target'].includes(action) &&
        !canEditRoom(data, user.id)) {
      sendError(response, 403, 'Viewer access does not allow project edits.');
      return;
    }
    if (method === 'GET' && action === 'sb3') {
      if (!data.sb3Revision) {
        sendError(response, 404, 'This project has no uploaded .sb3 archive.');
        return;
      }
      try {
        const bytes = readFileSync(archivePath(roomId, data.sb3Revision));
        response.writeHead(200, {
          'content-type': 'application/x.scratch.sb3',
          'content-length': bytes.length,
          'content-disposition': 'attachment; filename="project.sb3"',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff'
        });
        response.end(bytes);
      } catch (error) {
        console.error(`Could not read the .sb3 archive for room ${roomId}:`, error);
        sendError(response, 500, 'The cloud project archive could not be read.');
      }
      return;
    }
    if (method === 'GET' && action === 'draft') {
      sendJson(response, 200, {
        project: data.projectDraft || null,
        projectRevision: data.projectRevision,
        sequence: data.projectSequence,
        draftSequence: data.projectDraftSequence,
        events: data.projectEvents,
        acceptedIds: data.projectAcceptedIds
      });
      return;
    }
    if (method === 'POST' && action === 'draft') {
      const body = await readBody(request, maxProjectDraftBytes);
      const projectJson = JSON.stringify(body.project);
      if (typeof body.projectRevision !== 'string' ||
          body.projectRevision !== data.projectRevision) {
        sendError(response, 409, 'The project was replaced before this draft could be saved.');
        return;
      }
      if (!Number.isSafeInteger(body.expectedSequence) ||
          body.expectedSequence !== data.projectSequence) {
        sendError(response, 409, 'The project changed before this draft could be saved.');
        return;
      }
      if (!Number.isSafeInteger(body.draftSequence) ||
          body.draftSequence < data.projectDraftSequence ||
          body.draftSequence > body.expectedSequence) {
        sendError(response, 400, 'The project draft sequence is invalid.');
        return;
      }
      if (hasUntrustedExtension(body.project) || !body.project || typeof body.project !== 'object' || Array.isArray(body.project) ||
          Buffer.byteLength(projectJson) > maxProjectDraftBytes ||
          !Array.isArray(body.project.targets) || body.project.targets.length < 1 ||
          body.project.targets.length > 100) {
        sendError(response, 400, 'The project draft is invalid or too large.');
        return;
      }
      const names = (p) => JSON.stringify(p.targets.map((t) => t?.name).sort());
      if (data.projectDraft && names(data.projectDraft) !== names(body.project)) {
        sendError(response, 409, 'The project changed: sprites are still syncing.');
        return;
      }
      let blockCount = 0;
      for (const target of body.project.targets) {
        if (!target || typeof target !== 'object' || !target.blocks ||
            typeof target.blocks !== 'object' || Array.isArray(target.blocks)) {
          sendError(response, 400, 'A target in the project draft is invalid.');
          return;
        }
        blockCount += Object.keys(target.blocks).length;
        if (blockCount > 100_000) {
          sendError(response, 413, 'The project draft contains too many blocks.');
          return;
        }
      }
      try {
        persistJson(projectDraftPath(roomId), {
          project: body.project,
          projectRevision: data.projectRevision,
          sequence: body.draftSequence,
          acceptedIds: data.projectAcceptedIds.slice(-10_000)
        });
        data.projectDraft = body.project;
        data.projectTargetCount = body.project.targets.length;
        persistRoom(roomId);
        data.projectDraftSequence = body.draftSequence;
        data.projectEvents = data.projectEvents.filter(
          (operation) => operation.sequence > body.draftSequence
        );
        const pending = pendingProjectEvents.get(roomId) || [];
        pendingProjectEvents.set(roomId, pending.filter(
          (operation) => operation.sequence > body.draftSequence
        ));
        try {
          const retained = data.projectEvents
            .map((operation) => JSON.stringify(operation))
            .join('\n');
          writeFileSync(projectEventLogPath(roomId), retained ? `${retained}\n` : '', { mode: 0o600 });
        } catch (error) {
          if (error.code !== 'ENOENT') {
            console.error(`Could not compact project edit journal for room ${roomId}:`, error);
          }
        }
      } catch (error) {
        console.error(`Could not save project draft for room ${roomId}:`, error);
        sendError(response, 500, 'The project draft could not be saved to cloud storage.');
        return;
      }
      const update = {
        type: 'project:draft-saved',
        userId: user.id,
        sequence: data.projectDraftSequence
      };
      broadcastRoom(roomId, update, null);
      sendJson(response, 200, {
        sequence: data.projectSequence,
        draftSequence: data.projectDraftSequence
      });
      return;
    }
    if (method === 'POST' && action === 'target') {
      const body = await readBody(request, maxSb3RequestBytes);
      if (body.projectRevision !== data.projectRevision || !data.sb3Revision) {
        sendError(response, 409, 'The project was replaced.');
        return;
      }
      const files = unzipSync(readFileSync(archivePath(roomId, data.sb3Revision)));
      const project = structuredClone(data.projectDraft || JSON.parse(strFromU8(files['project.json'])));
      const stageKey = '\u0000stage';
      const index = project.targets.findIndex((t) => (t.isStage ? stageKey : t.name) === body.key);
      const meta = body.target;
      const assets = body.assets || {};
      const badAsset = Object.keys(assets).some((name) => !/^[a-f0-9]{32}\.(svg|png|jpg|bmp|gif|wav|mp3)$/.test(name));
      if (badAsset || !['upsert', 'delete'].includes(body.action) ||
          (body.action === 'delete' && index >= 0 && project.targets[index].isStage) ||
          (body.action === 'upsert' && (!meta || typeof meta.name !== 'string' ||
            !Array.isArray(meta.costumes) || !Array.isArray(meta.sounds)))) {
        sendError(response, 400, 'Invalid sprite change.');
        return;
      }
      if (body.action === 'delete') {
        if (index >= 0) {
          project.targets.splice(index, 1);
          // Older block edits refer to sprites by position: shift them.
          data.projectEvents = data.projectEvents.filter((o) => o.targetIndex !== index);
          for (const o of data.projectEvents) if (o.targetIndex > index) o.targetIndex -= 1;
          releaseRoomLocks(roomId);
          data.deletedKeys = [...(data.deletedKeys || []), body.key].slice(-200);
        }
      } else if (index >= 0 && body.isNew) {
        sendError(response, 409, 'Sprite name taken.');
        return;
      } else if (index >= 0) {
        const { blocks, comments, variables, lists, broadcasts, ...safe } = meta;
        if (Array.isArray(body.fields)) {
          for (const k of Object.keys(safe)) if (!body.fields.includes(k)) delete safe[k];
        }
        Object.assign(project.targets[index], safe, { isStage: project.targets[index].isStage });
      } else if (body.isNew && project.targets.length < 100) {
        project.targets.push({ variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, ...meta, isStage: false });
      } else {
        sendError(response, 409, 'That sprite no longer exists.');
        return;
      }
      for (const [name, value] of Object.entries(assets)) files[name] ||= new Uint8Array(Buffer.from(String(value), 'base64'));
      const unpacked = Object.values(files).reduce((sum, file) => sum + file.length, 0);
      const archive = zipSync(files, { level: 1 });
      if (archive.length > maxSb3UploadBytes || unpacked > maxSb3UnpackedBytes || Object.keys(files).length > 2_000) {
        sendError(response, 413, 'The project exceeds 25 MB.');
        return;
      }
      persistBinary(archivePath(roomId, data.sb3Revision), archive);
      const operation = {
        id: randomUUID(), sequence: ++data.projectSequence, projectRevision: data.projectRevision,
        userId: user.id, kind: 'target', clientKey: body.clientKey, action: body.action,
        key: body.key, target: meta, fields: body.fields, isNew: Boolean(body.isNew)
      };
      data.projectDraft = project;
      data.projectTargetCount = project.targets.length;
      data.projectEvents.push(operation);
      data.projectAcceptedIds.push(operation.id);
      persistJson(projectDraftPath(roomId), {
        project, projectRevision: data.projectRevision, sequence: data.projectDraftSequence,
        acceptedIds: data.projectAcceptedIds.slice(-10_000)
      });
      persistRoom(roomId);
      pendingProjectEvents.delete(roomId);
      writeFileSync(projectEventLogPath(roomId),
        data.projectEvents.map((o) => JSON.stringify(o) + '\n').join(''), { mode: 0o600 });
      broadcastRoom(roomId, { type: 'project:edit', ...operation, assets, targetCount: project.targets.length });
      sendJson(response, 200, { sequence: operation.sequence });
      return;
    }
    if (method === 'POST' && action === 'import') {
      const body = await readBody(request, maxSb3RequestBytes);
      if (body.expectedSequence !== data.sequence) {
        sendError(response, 409, 'The project changed while the upload was in progress. Try again.');
        return;
      }
      if (typeof body.archive !== 'string' ||
          body.archive.length > Math.ceil(maxSb3UploadBytes * 4 / 3) + 8 ||
          !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(body.archive)) {
        sendError(response, 400, 'The uploaded archive data is invalid.');
        return;
      }
      const archive = Buffer.from(body.archive, 'base64');
      if (archive.toString('base64') !== body.archive) {
        sendError(response, 400, 'The uploaded archive encoding is invalid.');
        return;
      }
      const project = inspectSb3(archive);
      const snapshotJson = JSON.stringify(body.snapshot);
      const targetIndex = /^target-(\d{1,3})$/.exec(body.targetId || '');
      const importedTarget = targetIndex ? project.targets[Number(targetIndex[1])] : null;
      if (!body.snapshot || typeof body.snapshot !== 'object' || snapshotJson.length > 1_000_000 ||
          !importedTarget) {
        sendError(response, 400, 'The imported workspace or Scratch target is invalid.');
        return;
      }
      const projectName = typeof body.projectName === 'string'
        ? body.projectName.trim().slice(0, 64)
        : '';
      const targetName = typeof importedTarget.name === 'string'
        ? importedTarget.name.slice(0, 32)
        : 'Sprite';
      const previous = {
        name: data.name,
        snapshot: data.snapshot,
        targetId: data.targetId,
        targetName: data.targetName,
        projectRevision: data.projectRevision,
        sequence: data.sequence,
        baseSequence: data.baseSequence,
        events: data.events,
        acceptedIds: data.acceptedIds,
        sb3Revision: data.sb3Revision,
        projectTargetCount: data.projectTargetCount,
        projectSequence: data.projectSequence,
        projectDraftSequence: data.projectDraftSequence,
        projectDraft: data.projectDraft,
        projectEvents: data.projectEvents,
        projectAcceptedIds: data.projectAcceptedIds
      };
      const revision = randomUUID();
      const newArchivePath = archivePath(roomId, revision);
      try {
        persistBinary(newArchivePath, archive);
        data.name = projectName || 'Scratch Project';
        data.snapshot = body.snapshot;
        data.targetId = body.targetId;
        data.targetName = targetName || 'Sprite';
        data.projectRevision = randomUUID();
        data.sequence += 1;
        data.baseSequence = data.sequence;
        data.events = [];
        data.acceptedIds = [];
        data.sb3Revision = revision;
        data.projectTargetCount = project.targets.length;
        data.projectSequence = 0;
        data.projectDraftSequence = 0;
        data.projectDraft = project;
        data.projectEvents = [];
        data.projectAcceptedIds = [];
        persistJson(projectDraftPath(roomId), {
          project,
          projectRevision: data.projectRevision,
          sequence: 0,
          acceptedIds: []
        });
        persistRoom(roomId);
        writeFileSync(projectEventLogPath(roomId), '', { mode: 0o600 });
        pendingProjectEvents.delete(roomId);
      } catch (error) {
        Object.assign(data, previous);
        try {
          unlinkSync(newArchivePath);
        } catch (cleanupError) {
          if (cleanupError.code !== 'ENOENT') console.error('Could not remove a failed archive upload:', cleanupError);
        }
        console.error(`Could not save an imported project for room ${roomId}:`, error);
        sendError(response, 500, 'The imported project could not be saved to cloud storage.');
        return;
      }
      releaseRoomLocks(roomId);
      const update = {
        type: 'project:replaced',
        actorUserId: user.id,
        snapshot: data.snapshot,
        events: [],
        targetId: data.targetId,
        name: data.name,
        targetName: data.targetName,
        projectRevision: data.projectRevision,
        baseSequence: data.baseSequence,
        sequence: data.sequence
      };
      for (const [peerSocket, peer] of clients) {
        if (peer.roomId === roomId) send(peerSocket, update);
      }
      if (previous.sb3Revision) {
        try {
          unlinkSync(archivePath(roomId, previous.sb3Revision));
        } catch (error) {
          if (error.code !== 'ENOENT') console.error('Could not remove an outdated project archive:', error);
        }
      }
      sendJson(response, 200, {
        sequence: data.sequence,
        projectRevision: data.projectRevision,
        projectSequence: data.projectSequence,
        projectTargetCount: data.projectTargetCount,
        targetId: data.targetId,
        projectName: data.name,
        targetName: data.targetName
      });
      return;
    }
    sendError(response, 405, 'Method not allowed.');
    return;
  }

  const projectMatch = path.match(/^\/api\/projects\/([a-f0-9]{24})(?:\/(join|invite))?$/);
  if (projectMatch) {
    const roomId = cleanRoomId(projectMatch[1]);
    const action = projectMatch[2];
    const data = roomData(roomId);
    if (!data) {
      sendError(response, 404, 'Project not found.');
      return;
    }
    if (method === 'GET' && !action) {
      if (!isRoomMember(data, user.id)) {
        sendError(response, 403, 'This account is not a project member. Use a valid invite link.');
        return;
      }
      sendJson(response, 200, {
        project: {
          id: roomId,
          name: data.name,
          role: roomRole(data, user.id),
          targetId: data.targetId,
          targetName: data.targetName
        }
      });
      return;
    }
    if (method === 'POST' && action === 'join') {
      if (!isRoomMember(data, user.id)) {
        const body = await readBody(request);
        const invite = typeof body.invite === 'string' ? body.invite : '';
        const isValid = data.inviteHash &&
          data.inviteExpiresAt > Date.now() &&
          timingSafeHashEqual(sha256(invite), data.inviteHash);
        if (!isValid) {
          sendError(response, 403, 'The invitation is invalid or has expired.');
          return;
        }
        data.memberIds.push(user.id);
        data.memberRoles[user.id] = 'editor';
        persistRoom(roomId);
      }
      sendJson(response, 200, {
        project: {
          id: roomId,
          name: data.name,
          role: roomRole(data, user.id),
          targetId: data.targetId,
          targetName: data.targetName
        }
      });
      return;
    }
    if (method === 'POST' && action === 'invite') {
      if (data.ownerId !== user.id) {
        sendError(response, 403, 'Only the project owner can create invitations.');
        return;
      }
      const invite = randomBytes(32).toString('base64url');
      data.inviteHash = sha256(invite);
      data.inviteExpiresAt = Date.now() + inviteLifetime;
      persistRoom(roomId);
      sendJson(response, 200, { invite, expiresAt: data.inviteExpiresAt });
      return;
    }
  }

  sendError(response, 404, 'Endpoint not found.');
}

function handleSocketMessage(socket, raw) {
  let message;
  try {
    message = JSON.parse(raw.toString());
  } catch {
    send(socket, { type: 'error', message: 'Invalid message.' });
    return;
  }

  const client = clients.get(socket);
  if (!client || !message || typeof message.type !== 'string') return;
  const data = roomData(client.roomId);
  if (!data) return;
  const canEdit = canEditRoom(data, client.user.id);

  if (message.type === 'workspace:lock-request') {
    const lockId = message.lockId;
    const rootBlockId = message.rootBlockId;
    const blockIds = message.blockIds;
    const targetIndex = /^target-(\d{1,3})$/.exec(message.targetId || '');
    const locks = locksForRoom(client.roomId);
    if (!canEdit || typeof lockId !== 'string' || !/^[a-f0-9-]{36}$/.test(lockId) ||
        typeof rootBlockId !== 'string' || !/^[\x21-\x7e]{1,128}$/.test(rootBlockId) ||
        !targetIndex || Number(targetIndex[1]) >= data.projectTargetCount ||
        !Array.isArray(blockIds) || blockIds.length < 1 || blockIds.length > 1_000 ||
        !blockIds.includes(rootBlockId) ||
        blockIds.some((blockId) => typeof blockId !== 'string' || !/^[\x21-\x7e]{1,128}$/.test(blockId)) ||
        new Set(blockIds).size !== blockIds.length ||
        message.projectRevision !== data.projectRevision) {
      send(socket, {
        type: 'workspace:lock-denied',
        lockId,
        reason: 'The shared project changed. Reload and try again.'
      });
      return;
    }
    if (locks.has(lockId) || locks.size >= 100 ||
        [...locks.values()].some((lock) => lock.connectionId === client.connectionId)) {
      send(socket, {
        type: 'workspace:lock-denied',
        lockId,
        reason: 'Could not reserve this block. Try again.'
      });
      return;
    }
    const requestedBlocks = new Set(blockIds);
    const conflict = [...locks.values()].find((lock) =>
      lock.targetId === message.targetId &&
      lock.blockIds.some((blockId) => requestedBlocks.has(blockId))
    );
    if (conflict) {
      send(socket, {
        type: 'workspace:lock-denied',
        lockId,
        username: conflict.username
      });
      return;
    }
    const lock = {
      lockId,
      targetId: message.targetId,
      projectName: data.name,
      targetName: data.targetName,
      rootBlockId,
      blockIds,
      connectionId: client.connectionId,
      username: client.user.username
    };
    locks.set(lockId, lock);
    send(socket, { type: 'workspace:lock-granted', lockId });
    broadcastRoom(client.roomId, {
      type: 'workspace:lock-state',
      action: 'locked',
      lockId,
      targetId: lock.targetId,
      rootBlockId,
      blockIds,
      userId: client.connectionId,
      username: client.user.username
    }, socket);
    return;
  }

  if (message.type === 'workspace:drag') {
    if (!canEdit) return;
    const lock = locksForRoom(client.roomId).get(message.lockId);
    if (!lock || lock.connectionId !== client.connectionId ||
        lock.rootBlockId !== message.rootBlockId ||
        !Number.isFinite(message.x) || !Number.isFinite(message.y) ||
        Math.abs(message.x) > 50_000 || Math.abs(message.y) > 50_000) return;
    broadcastRoom(client.roomId, {
      type: 'workspace:drag',
      lockId: lock.lockId,
      rootBlockId: lock.rootBlockId,
      x: message.x,
      y: message.y
    }, socket);
    return;
  }

  if (message.type === 'workspace:lock-release') {
    const lock = locksForRoom(client.roomId).get(message.lockId);
    if (lock?.connectionId === client.connectionId) releaseRoomLock(client.roomId, lock.lockId);
    return;
  }

  if (message.type === 'project:edit') {
    if (!canEdit) {
      send(socket, {
        type: 'project:edit-rejected',
        id: message.id,
        message: 'Viewer access does not allow block edits.'
      });
      return;
    }
    let targetIndex = message.targetIndex;
    const named = data.projectDraft?.targets.findIndex((t) => !t.isStage && t.name === message.targetName) ?? -1;
    if (named >= 0) targetIndex = named;
    else if (data.deletedKeys?.includes(message.targetName)) {
      send(socket, { type: 'project:edit-rejected', id: message.id, message: 'That sprite was deleted.' });
      return;
    }
    const eventJson = JSON.stringify(message.event);
    if (typeof message.id !== 'string' || !/^[a-f0-9-]{36}$/.test(message.id) ||
        message.projectRevision !== data.projectRevision ||
        !Number.isInteger(targetIndex) || targetIndex < 0 ||
        targetIndex >= data.projectTargetCount ||
        !message.event || !allowedEventTypes.has(message.event.type) ||
        Buffer.byteLength(eventJson) > 50_000) {
      send(socket, { type: 'error', message: 'The collaborative block edit is invalid.' });
      return;
    }
    if (data.projectAcceptedIds.includes(message.id)) {
      const existing = data.projectEvents.find((operation) => operation.id === message.id);
      send(socket, {
        type: 'project:edit-accepted',
        id: message.id,
        sequence: existing?.sequence ?? data.projectDraftSequence
      });
      return;
    }
    const targetId = `target-${targetIndex}`;
    const changedBlockIds = [
      message.event.blockId,
      ...(Array.isArray(message.event.ids) ? message.event.ids : [])
    ].filter((blockId) => typeof blockId === 'string');
    const conflictingLock = [...locksForRoom(client.roomId).values()].find((candidate) =>
      candidate.targetId === targetId &&
      candidate.blockIds.some((blockId) => changedBlockIds.includes(blockId))
    );
    if (conflictingLock && conflictingLock.connectionId !== client.connectionId) {
      send(socket, {
        type: 'project:edit-rejected',
        id: message.id,
        message: `This block is being edited by @${conflictingLock.username}.`
      });
      return;
    }
    const currentPendingBytes = Buffer.byteLength(JSON.stringify(data.projectEvents));
    if (currentPendingBytes + Buffer.byteLength(eventJson) > maxPendingProjectEventBytes) {
      send(socket, {
        type: 'project:edit-rejected',
        id: message.id,
        message: 'The shared edit journal is full. Your edit was not saved.'
      });
      return;
    }
    const accepted = {
      id: message.id,
      sequence: ++data.projectSequence,
      projectRevision: data.projectRevision,
      userId: client.user.id,
      username: client.user.username,
      targetIndex,
      targetName: message.targetName,
      event: message.event
    };
    data.projectEvents.push(accepted);
    data.projectAcceptedIds.push(accepted.id);
    data.projectAcceptedIds = data.projectAcceptedIds.slice(-10_000);
    queueProjectEvent(client.roomId, accepted);
    send(socket, { type: 'project:edit-accepted', id: accepted.id, sequence: accepted.sequence });
    broadcastRoom(client.roomId, { type: 'project:edit', ...accepted }, socket);
    return;
  }

  if (message.type === 'workspace:event') {
    if (!canEdit) {
      send(socket, {
        type: 'workspace:rejected',
        id: message.id,
        message: 'Viewer access does not allow block edits.'
      });
      return;
    }
    if (!message.event || !allowedEventTypes.has(message.event.type)) return;
    const eventJson = JSON.stringify(message.event);
    if (Buffer.byteLength(eventJson) > 50_000 ||
        typeof message.id !== 'string' || !/^[a-f0-9-]{36}$/.test(message.id)) {
      send(socket, { type: 'error', message: 'The block change is invalid or too large.' });
      return;
    }
    if (message.targetId !== data.targetId || message.baseSequence !== data.baseSequence) {
      send(socket, { type: 'workspace:reset', snapshot: data.snapshot, events: data.events,
        targetId: data.targetId, projectRevision: data.projectRevision,
        baseSequence: data.baseSequence, sequence: data.sequence });
      return;
    }
    const changedBlockIds = [
      message.event.blockId,
      ...(Array.isArray(message.event.ids) ? message.event.ids : [])
    ].filter((blockId) => typeof blockId === 'string');
    const conflictingLock = [...locksForRoom(client.roomId).values()].find((candidate) =>
      candidate.targetId === message.targetId &&
      candidate.blockIds.some((blockId) => changedBlockIds.includes(blockId))
    );
    if (conflictingLock &&
        (conflictingLock.connectionId !== client.connectionId || conflictingLock.lockId !== message.lockId)) {
      send(socket, { type: 'workspace:rejected', id: message.id,
        message: `This block is being edited by @${conflictingLock.username}.` });
      return;
    }
    if (message.lockId) {
      const lock = locksForRoom(client.roomId).get(message.lockId);
      if (!lock || lock.connectionId !== client.connectionId ||
          lock.targetId !== message.targetId ||
          !lock.blockIds.some((blockId) => changedBlockIds.includes(blockId))) {
        send(socket, { type: 'workspace:rejected', id: message.id,
          message: 'The block edit lock expired. Your change was not saved.' });
        return;
      }
    }
    const existing = data.events.find((event) => event.id === message.id);
    if (existing || data.acceptedIds.includes(message.id)) {
      send(socket, {
        type: 'workspace:accepted',
        id: message.id,
        sequence: existing?.sequence ?? data.baseSequence
      });
      return;
    }
    if (data.events.length >= 10_000) {
      send(socket, { type: 'error', message: 'The project needs a checkpoint before accepting more changes.' });
      for (const [peerSocket, peer] of clients) {
        if (peer.roomId === client.roomId) send(peerSocket, { type: 'snapshot:request', sequence: data.sequence });
      }
      return;
    }
    const accepted = {
      id: message.id,
      sequence: ++data.sequence,
      userId: client.user.id,
      username: client.user.username,
      targetId: data.targetId,
      event: message.event
    };
    data.events.push(accepted);
    data.acceptedIds.push(accepted.id);
    data.acceptedIds = data.acceptedIds.slice(-10_000);
    try {
      persistRoom(client.roomId);
    } catch (error) {
      data.events.pop();
      data.acceptedIds.pop();
      data.sequence -= 1;
      console.error(`Could not save an event for room ${client.roomId}:`, error);
      send(socket, { type: 'error', message: 'The block change could not be saved on the server.' });
      return;
    }
    send(socket, { type: 'workspace:accepted', id: accepted.id, sequence: accepted.sequence });
    broadcastRoom(client.roomId, { type: 'workspace:event', ...accepted }, socket);
    if (data.events.length >= 500) requestCheckpoint(client.roomId);
    return;
  }

  if (message.type === 'project:snapshot') {
    if (!canEdit) {
      send(socket, { type: 'error', message: 'Viewer access does not allow project edits.' });
      return;
    }
    if (!message.snapshot || typeof message.snapshot !== 'object' ||
        Buffer.byteLength(JSON.stringify(message.snapshot)) > 1_000_000) {
      send(socket, { type: 'error', message: 'The project checkpoint is invalid or too large.' });
      return;
    }
    if (message.sequence !== data.sequence) {
      send(socket, { type: 'snapshot:request', sequence: data.sequence });
      return;
    }
    const previousSnapshot = data.snapshot;
    const previousBaseSequence = data.baseSequence;
    const previousEvents = data.events;
    data.snapshot = message.snapshot;
    data.baseSequence = message.sequence;
    data.events = data.events.filter((event) => event.sequence > message.sequence);
    try {
      persistRoom(client.roomId);
      checkpointRequested.delete(client.roomId);
      send(socket, { type: 'snapshot:compacted', sequence: data.baseSequence });
      broadcastRoom(client.roomId, { type: 'snapshot:compacted', sequence: data.baseSequence }, socket);
    } catch (error) {
      data.snapshot = previousSnapshot;
      data.baseSequence = previousBaseSequence;
      data.events = previousEvents;
      console.error(`Could not checkpoint room ${client.roomId}:`, error);
      send(socket, { type: 'error', message: 'The project checkpoint could not be saved.' });
    }
    return;
  }

  if (message.type === 'workspace:cursor') {
    if (!Number.isFinite(message.x) || !Number.isFinite(message.y) ||
        message.x < 0 || message.x > 1 || message.y < 0 || message.y > 1) return;
    broadcastRoom(client.roomId, {
      type: 'workspace:cursor',
      userId: client.connectionId,
      username: client.user.username,
      x: message.x,
      y: message.y
    }, socket);
    return;
  }

  if (message.type === 'chat:send') {
    const now = Date.now();
    const chatWindow = client.chatWindow || { startedAt: now, count: 0 };
    if (now - chatWindow.startedAt > 10_000) {
      chatWindow.startedAt = now;
      chatWindow.count = 0;
    }
    chatWindow.count += 1;
    client.chatWindow = chatWindow;
    if (chatWindow.count > 10) {
      send(socket, { type: 'error', message: 'Please wait before sending more chat messages.' });
      return;
    }
    const text = typeof message.text === 'string' ? message.text.trim().slice(0, 1000) : '';
    if (!text) return;
    const chatMessage = {
      id: randomUUID(),
      userId: client.user.id,
      name: client.user.displayName,
      username: client.user.username,
      text,
      time: Date.now()
    };
    data.messages.push(chatMessage);
    data.messages = data.messages.slice(-100);
    try {
      persistRoom(client.roomId);
    } catch (error) {
      console.error(`Could not save chat for room ${client.roomId}:`, error);
      send(socket, { type: 'error', message: 'The message could not be saved.' });
      return;
    }
    broadcastRoom(client.roomId, { type: 'chat:message', message: chatMessage });
    return;
  }

  if (message.type === 'voice:state') {
    client.voice = Boolean(message.active);
    broadcastMembers(client.roomId);
    return;
  }

  if (message.type === 'voice:signal' && typeof message.target === 'string') {
    const signal = message.signal;
    let signalSize = Infinity;
    try {
      signalSize = Buffer.byteLength(JSON.stringify(signal));
    } catch {}
    const description = signal?.description;
    const candidate = signal?.candidate;
    const validDescription = description && typeof description === 'object' &&
      ['offer', 'answer'].includes(description.type) &&
      typeof description.sdp === 'string' && description.sdp.length <= 16_000;
    const validCandidate = candidate && typeof candidate === 'object' &&
      typeof candidate.candidate === 'string' && candidate.candidate.length <= 4_096 &&
      (candidate.sdpMid === null || typeof candidate.sdpMid === 'string' &&
        candidate.sdpMid.length <= 256) &&
      (candidate.sdpMLineIndex === null || Number.isInteger(candidate.sdpMLineIndex) &&
        candidate.sdpMLineIndex >= 0 && candidate.sdpMLineIndex <= 255) &&
      (candidate.usernameFragment === undefined || candidate.usernameFragment === null ||
        typeof candidate.usernameFragment === 'string' && candidate.usernameFragment.length <= 256);
    if (signalSize > 20_000 || (!validDescription && !validCandidate)) return;
    const target = [...clients.entries()].find(([, peer]) =>
      peer.roomId === client.roomId && peer.connectionId === message.target
    );
    if (target) {
      send(target[0], {
        type: 'voice:signal',
        from: client.connectionId,
        signal
      });
    }
  }
}

server.on('upgrade', (request, socket, head) => {
  let url;
  try {
    url = new URL(request.url || '/', 'http://localhost');
  } catch {
    return socket.destroy();
  }
  if (url.pathname !== '/sync' || !validateOrigin(request)) {
    socket.destroy();
    return;
  }
  const roomId = cleanRoomId(url.searchParams.get('room'));
  const session = authSession(request);
  const data = roomId ? roomData(roomId) : null;
  if (!roomId || !session || !isRoomMember(data, session.user.id)) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }
  webSocketServer.handleUpgrade(request, socket, head, (webSocket) => {
    webSocket.roomId = roomId;
    webSocket.user = session.user;
    webSocket.sessionHash = session.tokenHash;
    webSocket.sessionExpiresAt = session.expiresAt;
    webSocket.connectionId = randomUUID();
    webSocketServer.emit('connection', webSocket);
  });
});

webSocketServer.on('connection', (socket) => {
  const client = {
    user: socket.user,
    connectionId: socket.connectionId,
    roomId: socket.roomId,
    sessionHash: socket.sessionHash,
    sessionExpiresAt: socket.sessionExpiresAt,
    voice: false,
    isAlive: true,
    rateWindow: Date.now(),
    messageCount: 0
  };
  clients.set(socket, client);
  const expireSession = () => {
    const remaining = client.sessionExpiresAt - Date.now();
    if (remaining <= 0) {
      socket.close(4001, 'Session expired');
      return;
    }
    client.expiryTimer = setTimeout(expireSession, Math.min(remaining, 2_147_000_000));
    client.expiryTimer.unref();
  };
  expireSession();
  const data = roomData(client.roomId);
  send(socket, {
    type: 'welcome',
    id: client.connectionId,
    user: publicUser(client.user),
    snapshot: data.snapshot,
    targetId: data.targetId,
    projectName: data.name,
    projectRevision: data.projectRevision,
    baseSequence: data.baseSequence,
    sequence: data.sequence,
    events: data.events,
    acceptedIds: data.acceptedIds,
    projectSequence: data.projectSequence,
    projectDraftSequence: data.projectDraftSequence,
    projectTargetCount: data.projectTargetCount,
    messages: data.messages,
    members: roomMembers(client.roomId)
  });
  for (const lock of roomLocks.get(client.roomId)?.values() || []) {
    send(socket, { ...lock, type: 'workspace:lock-state', action: 'locked' });
  }
  broadcastMembers(client.roomId);

  socket.on('pong', () => { client.isAlive = true; });
  socket.on('message', (raw) => {
    const now = Date.now();
    if (now - client.rateWindow > 10_000) {
      client.rateWindow = now;
      client.messageCount = 0;
    }
    client.messageCount += 1;
    if (client.messageCount > 2000) {
      socket.close(1008, 'Message rate limit exceeded');
      return;
    }
    handleSocketMessage(socket, raw);
  });
  socket.on('close', () => {
    clearTimeout(client.expiryTimer);
    releaseClientLocks(client.roomId, client.connectionId);
    clients.delete(socket);
    broadcastMembers(client.roomId);
  });
  socket.on('error', (error) => console.error('Collaboration socket error:', error.message));
});

const websocketHeartbeat = setInterval(() => {
  for (const [socket, client] of clients) {
    if (!client.isAlive || socket.readyState !== WebSocket.OPEN) {
      socket.terminate();
      continue;
    }
    client.isAlive = false;
    socket.ping();
  }
}, 30_000);
websocketHeartbeat.unref();

const projectJournalFlushInterval = setInterval(flushProjectEventLogs, 5_000);
projectJournalFlushInterval.unref();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    clearInterval(projectJournalFlushInterval);
    flushProjectEventLogs();
    server.close(() => process.exit(0));
  });
}

const gzipCache = new Map();

async function handleRequest(request, response, vite) {
  if (process.env.COOKIE_SECURE === 'true') response.setHeader('strict-transport-security', 'max-age=31536000');
  response.setHeader('x-content-type-options', 'nosniff');
  response.setHeader('referrer-policy', 'same-origin');
  response.setHeader('x-frame-options', 'DENY');
  response.setHeader('permissions-policy', 'camera=(), microphone=(self), geolocation=()');
  response.setHeader('content-security-policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob: https://cdn.assets.scratch.mit.edu https://assets.scratch.mit.edu; font-src 'self' data:; worker-src 'self' blob:; media-src 'self' blob:; connect-src 'self' ws: wss: data: blob: https://cdn.assets.scratch.mit.edu https://assets.scratch.mit.edu; " +
    "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  let url;
  try {
    url = new URL(request.url || '/', 'http://localhost');
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(request, response, url);
    } catch (error) {
      if (response.headersSent || response.destroyed) return;
      console.error('API request failed:', error);
      sendError(response, error.status || 500, error.status ? error.message : 'An internal server error occurred.');
    }
    return;
  }

  const isEditor = url.pathname.startsWith('/tw/');
  if (isEditor) {
    // TurboWarp's compiler needs eval; the page is only framed by this app.
    response.setHeader('x-frame-options', 'SAMEORIGIN');
    response.setHeader('content-security-policy',
      "default-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; " +
      "style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'self'");
  }
  if (!production && !isEditor) {
    vite.middlewares(request, response, (error) => {
      if (error) {
        response.writeHead(500).end('Development server error');
        console.error(error);
      }
    });
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    response.writeHead(400).end('Bad request');
    return;
  }
  const contentTypes = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav'
  };
  const dist = resolve(root, isEditor ? 'tw' : 'dist');
  if (isEditor) pathname = pathname.slice(3);
  const requestedPath = pathname === '/' ? 'index.html' : normalize(pathname).replace(/^[/\\]+/, '');
  const filePath = resolve(dist, requestedPath);
  if (!filePath.startsWith(`${dist}/`) && filePath !== join(dist, 'index.html')) {
    response.writeHead(403).end('Forbidden');
    return;
  }
  try {
    const content = readFileSync(filePath);
    const extension = extname(filePath);
    const headers = {
      'content-type': contentTypes[extension] || 'application/octet-stream',
      'cache-control': extension === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
      vary: 'accept-encoding'
    };
    let body = content;
    if (['.js', '.css', '.html', '.svg'].includes(extension) &&
        /\bgzip\b/.test(request.headers['accept-encoding'] || '')) {
      const key = `${filePath}:${sha256(content)}`;
      if (!gzipCache.has(key)) gzipCache.set(key, gzipSync(content));
      body = gzipCache.get(key);
      headers['content-encoding'] = 'gzip';
    }
    response.writeHead(200, headers);
    response.end(body);
  } catch {
    response.writeHead(404).end('Not found');
  }
}

async function start() {
  let vite;
  if (!production) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      configFile: false,
      root,
      server: { middlewareMode: true, hmr: { server } },
      appType: 'spa'
    });
  }
  server.on('request', (request, response) => {
    void handleRequest(request, response, vite);
  });
  server.listen(port, '0.0.0.0', () => {
    console.log(`rsynzr's Scratch Collab listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error('Could not start the server:', error);
  process.exitCode = 1;
});
