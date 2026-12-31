// Accounts, sessions and sign-in limits. Everything lives in one small file, accounts.json.
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ACCOUNT_TYPES } from '../school-api.js';
import { fail, readJson, sendJson } from './http.js';

const scrypt = promisify(scryptCallback);
const SESSION = 30 * 24 * 60 * 60 * 1000;
export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const sameText = (left, right) => typeof left === 'string' && typeof right === 'string' && timingSafeEqual(Buffer.from(sha256(left)), Buffer.from(sha256(right)));

/** @param {{closeSessions: (test: (client: {user: object, sessionHash: string}) => boolean, reason: string) => void}} hooks */
export function createAccounts(dataDirectory, { closeSessions, env = process.env }) {
  const path = join(dataDirectory, 'accounts.json');
  let data = { users: {}, sessions: {} };
  try { data = JSON.parse(readFileSync(path, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const attempts = new Map();
  const secureOnly = env.COOKIE_SECURE === 'true';

  function save() {
    const temporary = `${path}.${randomUUID()}.tmp`;
    writeFileSync(temporary, JSON.stringify(data), { mode: 0o600 });
    renameSync(temporary, path);
  }
  /** Reads the file again, after another server's copy arrived. The objects stay the same ones. */
  function reload() {
    let fresh = { users: {}, sessions: {} };
    try { fresh = JSON.parse(readFileSync(path, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    for (const key of Object.keys(data)) if (!(key in fresh)) delete data[key];
    for (const [key, value] of Object.entries(fresh)) {
      if (!data[key]) { data[key] = value; continue; }
      for (const id of Object.keys(data[key])) delete data[key][id];
      Object.assign(data[key], value);
    }
  }
  /** Makes a new session and returns its cookie. */
  function startSession(user, request) {
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    for (const [hash, session] of Object.entries(data.sessions)) if (session.expiresAt <= now) delete data.sessions[hash];
    data.sessions[sha256(token)] = { userId: user.id, expiresAt: now + SESSION };
    save();
    return cookie(request, token, SESSION / 1000);
  }
  const byName = (username) => Object.values(data.users).find((user) => user.username === username);
  const nameOf = (value) => (typeof value === 'string' ? value.trim().toLowerCase() : '');
  const tokenOf = (request) => /(?:^|;\s*)sid=([^;]+)/.exec(request.headers.cookie || '')?.[1] || '';

  async function setPassword(user, password) {
    const salt = randomBytes(16).toString('hex');
    const hash = (await scrypt(password, salt, 64)).toString('hex');
    Object.assign(user, { salt, passwordHash: hash });
  }

  /** Allows `limit` calls a minute for each address and name. */
  function limit(request, name, count, message = 'Too many attempts. Try again in one minute.') {
    const address = (env.TRUST_CF_HEADERS === 'true' && String(request.headers['cf-connecting-ip'] || '')) || request.socket.remoteAddress || 'unknown';
    const key = `${name}|${address}`;
    const now = Date.now();
    const recent = (attempts.get(key) || []).filter((time) => now - time < 60_000);
    if (recent.length >= count) fail(429, message);
    recent.push(now);
    attempts.set(key, recent);
    if (attempts.size > 2000) for (const [old, times] of attempts) if (now - times.at(-1) > 60_000) attempts.delete(old);
  }

  const cookie = (request, token, seconds) => `sid=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${seconds}${request.socket.encrypted || secureOnly ? '; Secure' : ''}`;
  function signIn(user, request, response) {
    const set = startSession(user, request);
    sendJson(response, 200, { user: accounts.view(user) }, { 'set-cookie': set });
  }
  function signOutUser(userId, reason) {
    for (const [hash, session] of Object.entries(data.sessions)) if (session.userId === userId) delete data.sessions[hash];
    closeSessions((client) => client.user.id === userId, reason);
  }
  const passwordOk = (password) => { if (password.length < 10 || password.length > 128) fail(400, 'Password must be 10–128 characters long.'); };

  const accounts = {
    data, save, reload, startSession, limit, setPassword, signOutUser, byName, nameOf,
    session(request) {
      const token = tokenOf(request);
      const hash = token && sha256(token);
      const session = hash && data.sessions[hash];
      const user = session && session.expiresAt > Date.now() && data.users[session.userId];
      return user ? { user, hash, expiresAt: session.expiresAt } : null;
    },
    /** People who look after the server: ADMIN_USERS in the settings, otherwise whoever made the first account. */
    isAdmin(user) {
      if (user.from || user.mergedFrom) return false; // accounts from another server never look after this one
      const named = (env.ADMIN_USERS || '').toLowerCase().split(',').map((name) => name.trim()).filter(Boolean);
      if (named.length) return named.includes(user.username);
      return Object.values(data.users).every((other) => other.from || other.mergedFrom || (other.createdAt || 0) >= (user.createdAt || 0));
    },
    view: (user) => ({ id: user.id, username: user.username, displayName: user.displayName, type: user.type || 'personal', admin: accounts.isAdmin(user) }),
    /** Signs in a visitor from a connected server. The dot keeps the name apart from every local one. */
    guest(name, displayName, from, request) {
      if (!/^[a-z0-9_]{3,24}$/.test(name)) fail(400, 'That username cannot visit.');
      const username = `${name}.${from}`;
      let user = byName(username);
      if (!user) {
        user = { id: randomUUID(), username, from, displayName: String(displayName || name).slice(0, 32), type: 'personal', createdAt: Date.now() };
        data.users[user.id] = user;
      }
      if (user.disabledBy) fail(403, 'This account was disabled by your school admin.');
      const token = randomBytes(32).toString('hex');
      data.sessions[sha256(token)] = { userId: user.id, expiresAt: Date.now() + SESSION };
      save();
      return cookie(request, token, SESSION / 1000);
    },
    originOk(request) {
      const { origin } = request.headers;
      if (!origin) return true;
      try {
        const { host, protocol } = new URL(origin);
        // Behind a tunnel or proxy the browser uses https while this server sees http, so both are fine unless the server is set up for https only.
        return host === request.headers.host && (!(request.socket.encrypted || secureOnly) || protocol === 'https:');
      } catch { return false; }
    },

    /** Handles sign-up, sign-in and sign-out. Returns false for other addresses. */
    async handle(request, response, path) {
      const route = `${request.method} ${path}`;
      if (route === 'GET /api/auth/me') {
        const user = accounts.session(request)?.user;
        sendJson(response, 200, { user: user ? accounts.view(user) : null });
      } else if (route === 'POST /api/auth/register') {
        limit(request, 'register', 60);
        const body = await readJson(request);
        const username = nameOf(body.username);
        const password = typeof body.password === 'string' ? body.password : '';
        if (!/^[a-z0-9_]{3,24}$/.test(username)) fail(400, 'Username must be 3–24 characters: letters, numbers, or underscores.');
        passwordOk(password);
        if (body.type === 'school' && env.SCHOOL_SIGNUP_CODE && !sameText(env.SCHOOL_SIGNUP_CODE, String(body.schoolCode || ''))) fail(403, 'A valid school sign-up code is required. Ask the server owner.');
        const user = {
          id: randomUUID(), username, displayName: (typeof body.displayName === 'string' && body.displayName.trim().slice(0, 32)) || username,
          type: ACCOUNT_TYPES.includes(body.type) ? body.type : 'personal', createdAt: Date.now()
        };
        if (byName(username)) fail(409, 'That username is already taken.');
        await setPassword(user, password);
        if (byName(username)) fail(409, 'That username is already taken.');
        data.users[user.id] = user;
        signIn(user, request, response);
      } else if (route === 'POST /api/auth/login') {
        limit(request, 'login', 300);
        const body = await readJson(request);
        const username = nameOf(body.username);
        limit(request, `user:${username.slice(0, 24)}`, 10);
        const user = byName(username);
        const actual = (await scrypt(String(body.password || '').slice(0, 128), user?.salt || '0'.repeat(32), 64)).toString('hex');
        if (!sameText(user?.passwordHash || '0'.repeat(128), actual) || !user) fail(401, 'Incorrect username or password.');
        if (user.disabledBy) fail(403, 'This account was disabled by your school admin.');
        signIn(user, request, response);
      } else if (route === 'POST /api/auth/logout') {
        const hash = sha256(tokenOf(request));
        if (data.sessions[hash]) { delete data.sessions[hash]; save(); }
        closeSessions((client) => client.sessionHash === hash, 'Session ended');
        sendJson(response, 200, { ok: true }, { 'set-cookie': cookie(request, '', 0) });
      } else if (route === 'POST /api/auth/password') {
        const user = accounts.session(request)?.user || fail(401, 'Please log in to your account first.');
        limit(request, `password:${user.id}`, 5);
        const body = await readJson(request);
        const current = (await scrypt(String(body.current || '').slice(0, 128), user.salt, 64)).toString('hex');
        if (!sameText(user.passwordHash, current)) fail(403, 'Current password is incorrect.');
        const next = String(body.password || '');
        passwordOk(next);
        await setPassword(user, next);
        signOutUser(user.id, 'Password changed');
        signIn(user, request, response);
      } else return false;
      return true;
    }
  };
  return accounts;
}
