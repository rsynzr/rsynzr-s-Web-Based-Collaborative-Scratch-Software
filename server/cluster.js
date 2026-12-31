// Peers that work as one: "mirror" (automatic failover) and "migrate" (moving workspaces). "collab" lives in federation.js.
//
// Mirror: all mirror servers hold the same data, and exactly one of them leads (takes logins and edits).
// The others copy it every few seconds, and the leader takes from them what only they have. Syncing never deletes files:
// each side downloads what it does not have. The lowest SERVER_PRIORITY number that is alive should lead:
//   - leader silent for MIRROR_FAILOVER_MS  -> the best standby takes over
//   - a better server comes back            -> it copies the newest data first, then asks to take over again
// Each takeover raises "term"; when two servers both think they lead, the higher term wins.
// Where both changed the same thing, the leader's wins and the other file is first copied to DATA_DIR/conflicts.
// Arduino boards and libraries that a mirror or migrate peer has, and this server lacks, are installed here too.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { sameText, sha256 } from './accounts.js';
import { fail, MB, readBytes, readJson, sendJson } from './http.js';
import { peersFrom, sign } from './federation.js';

const ID = /^[a-f0-9]{24}$/;
const PASS_LIFE = 12 * 60 * 60_000;
const KINDS = ['projects', 'users', 'classes', 'assignments', 'submissions'];
const RECORDS = ['users', 'classes', 'assignments']; // the parts of accounts.json that are merged
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
/** Only project files, hand-ins and the accounts file ever travel, and never anything outside them. */
const travels = (path) => typeof path === 'string' && /^(projects\/[a-f0-9]{24}\/|submissions\/|accounts\.json$)/.test(path)
  && !/[\\\0]|\.(tmp|part)$/.test(path) && path.split('/').every((part) => part && part !== '.' && part !== '..');
const readFile = (path, otherwise) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return otherwise; } };

const keyOf = (secret) => createHmac('sha256', secret).update('cluster-seal').digest();
/** Encrypts an answer and ties it to the request it belongs to. */
function seal(bytes, secret, nonce) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyOf(secret), iv).setAAD(Buffer.from(nonce));
  const body = Buffer.concat([cipher.update(bytes), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}
function unseal(bytes, secret, nonce) {
  const decipher = createDecipheriv('aes-256-gcm', keyOf(secret), bytes.subarray(0, 12)).setAAD(Buffer.from(nonce));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
}

export function createCluster({ dataDirectory, accounts, projects, storage, live, compiler, packages, env = process.env, log = console }) {
  const own = String(env.SERVER_NAME || '').trim();
  const priority = Math.max(1, Number(env.SERVER_PRIORITY) || 1);
  const publicUrl = String(env.PUBLIC_URL || '').replace(/\/+$/, '');
  const interval = Math.max(100, Number(env.MIRROR_INTERVAL_MS) || 2000);
  const failoverAfter = Math.max(interval * 2, Number(env.MIRROR_FAILOVER_MS) || 6000);
  const maxStale = Number(env.MIRROR_MAX_STALE_MS) || 10 * 60_000;
  const peers = peersFrom(env);
  const group = [...peers].filter(([, peer]) => peer.mode === 'mirror').map(([name]) => name);
  const movers = [...peers].filter(([, peer]) => peer.mode === 'migrate').map(([name]) => name);
  const enabled = group.length > 0;

  const stateFile = join(dataDirectory, 'cluster.json');
  // lastLed: this server has edits of its own that the next leader may not have.
  const state = { term: 0, lastLed: false, lastSync: 0, ...readFile(stateFile, {}) };
  const save = () => { writeFileSync(`${stateFile}.part`, JSON.stringify(state)); renameSync(`${stateFile}.part`, stateFile); };

  const seen = new Map(); // peer -> its last answer to a ping
  const nonces = new Map(); // nonce -> expiry
  const outgoing = new Map(); // project that is being moved -> peer
  let leading = !enabled;
  let noLeaderSince = Date.now();
  let goodCopies = 0;
  let copying = false;
  let takingOver = false;
  let handingTo = null; // the server that is taking over from this one, which may still copy
  let timer = null;
  let installTimer = null;
  let stopped = false;

  const urlOf = (name) => seen.get(name)?.publicUrl || peers.get(name).url;
  const better = (a, b) => a.priority < b.priority || (a.priority === b.priority && a.name < b.name);
  const me = () => ({ name: own, priority });
  const eligible = () => priority === 1 || state.lastLed || Date.now() - state.lastSync < maxStale;
  const leader = () => [...seen.values()].filter((peer) => peer.alive && peer.leading)
    .sort((a, b) => b.term - a.term || (better(a, b) ? -1 : 1))[0];

  // ---- talking to other servers -------------------------------------------------------------------------------------
  async function ask(name, path, { body, timeout = 30_000 } = {}) {
    const peer = peers.get(name), method = body === undefined ? 'GET' : 'POST';
    const time = String(Date.now()), nonce = randomUUID();
    // fetch sends ' as %27, so it must be signed that way too.
    const target = `/api/cluster/peer/${path}`.replaceAll("'", '%27');
    // Encrypted both ways: moving a workspace takes password hashes along.
    const text = body === undefined ? '' : seal(Buffer.from(JSON.stringify(body)), peer.secret, nonce);
    const signature = sign(`cluster ${method} ${time} ${nonce} ${target} ${sha256(text)}`, peer.secret);
    const options = {
      method, ...(text && { body: text }), signal: AbortSignal.timeout(timeout), redirect: 'manual',
      headers: { 'x-peer': own, 'x-time': time, 'x-nonce': nonce, 'x-sig': signature }
    };
    let address = new URL(peer.url + target);
    let answer = await fetch(address, options);
    // Followed by hand: fetch would turn a POST into a GET without a body after 301 or 302 (http -> https).
    for (let hops = 0; hops < 3 && [301, 302, 303, 307, 308].includes(answer.status); hops += 1) {
      const next = new URL(answer.headers.get('location') || '', address);
      if (next.hostname !== address.hostname || (address.protocol === 'https:' && next.protocol !== 'https:')) break;
      address = next;
      answer = await fetch(address, options);
    }
    if (!answer.ok) throw Object.assign(new Error(`${answer.status} from server ${name}: ${(await answer.text()).slice(0, 200)}`), { peerStatus: answer.status });
    return unseal(Buffer.from(await answer.arrayBuffer()), peer.secret, nonce);
  }
  const askJson = async (name, path, options) => JSON.parse(await ask(name, path, options));

  // ---- leading and following ----------------------------------------------------------------------------------------
  function promote() {
    accounts.reload();
    projects.reload();
    for (const id of history.gone.projects) projects.hide(id);
    state.term = Math.max(state.term, ...[...seen.values()].map((peer) => peer.term)) + 1;
    state.lastLed = true;
    save();
    leading = true;
    handingTo = null;
    log.log(`Server ${own} now leads (term ${state.term}).`);
  }
  function stepDown(why) {
    leading = false;
    goodCopies = 0;
    noLeaderSince = Date.now();
    live.closeSessions(() => true, 'Another server took over', 1012);
    projects.reset();
    log.log(`Server ${own} is now a standby: ${why}.`);
  }

  // ---- copying the leader -------------------------------------------------------------------------------------------
  function walk(prefix) {
    const folder = join(dataDirectory, prefix);
    if (!existsSync(folder)) return [];
    return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      if (entry.isDirectory()) return walk(`${prefix}/${entry.name}`);
      return entry.isFile() ? [`${prefix}/${entry.name}`] : [];
    });
  }
  function listFiles(paths) {
    return paths.filter(travels).flatMap((path) => {
      // A file can disappear while the list is made.
      try { const info = statSync(join(dataDirectory, path)); return [{ path, size: info.size, time: info.mtimeMs }]; } catch { return []; }
    });
  }
  const everything = () => [...walk('projects'), ...walk('submissions'), 'accounts.json'];

  // What has ever existed, and what was deleted on purpose: without this, syncing would bring deleted things back.
  const mergeFile = join(dataDirectory, 'merge.json');
  const stored = readFile(mergeFile, {});
  const toSets = (from = {}) => Object.fromEntries(KINDS.map((kind) => [kind, new Set(from[kind])]));
  const history = { seen: toSets(stored.seen), gone: toSets(stored.gone) };
  const toLists = (sets) => Object.fromEntries(KINDS.map((kind) => [kind, [...sets[kind]]]));
  let written = '';
  function saveHistory() {
    const text = JSON.stringify({ seen: toLists(history.seen), gone: toLists(history.gone) });
    if (text === written) return;
    writeFileSync(`${mergeFile}.part`, text);
    renameSync(`${mergeFile}.part`, mergeFile);
    written = text;
  }
  const readAccounts = () => readFile(join(dataDirectory, 'accounts.json'), {});
  const hasProject = (id) => existsSync(join(dataDirectory, 'projects', id, 'project.json'));
  /** A deleted project whose files are still here, because syncing removes nothing. */
  const isDeleted = (path) => history.gone.projects.has(/^projects\/([a-f0-9]{24})\//.exec(path)?.[1]);
  function present() {
    const data = readAccounts();
    const folder = join(dataDirectory, 'projects');
    return {
      projects: existsSync(folder) ? readdirSync(folder).filter((id) => ID.test(id) && hasProject(id) && !history.gone.projects.has(id)) : [],
      submissions: walk('submissions'),
      ...Object.fromEntries(RECORDS.map((kind) => [kind, Object.keys(data[kind] || {})]))
    };
  }
  /** The leader notes what exists, and what has disappeared since it was last seen. */
  function note() {
    const now = present();
    for (const kind of KINDS) {
      const here = new Set(now[kind]);
      for (const id of here) {
        history.seen[kind].add(id);
        // A hand-in can be made again under the same name. Other things never come back once deleted.
        if (kind === 'submissions') history.gone[kind].delete(id);
      }
      for (const id of history.seen[kind]) if (!here.has(id)) history.gone[kind].add(id);
    }
    saveHistory();
  }

  /** Two people can have made the same username on two servers. The one that comes in gets name.server. */
  function freeName(user, taken, from) {
    if (!taken.has(user.username)) return user;
    const [name] = user.username.split('.');
    let username = `${name}.${from}`;
    for (let i = 2; taken.has(username); i += 1) username = `${name}.${from.slice(0, 8)}${i}`;
    log.warn(`Two accounts are called “${user.username}”. The one from server ${from} is now “${username}”, with the same password.`);
    return { ...user, username, mergedFrom: from };
  }

  /** Keeps a file that is about to be replaced by a different one. */
  let conflictFolder = null;
  function keep(path) {
    conflictFolder ||= join(dataDirectory, 'conflicts', new Date().toISOString().replace(/[:.]/g, '-'));
    const target = join(conflictFolder, path);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(dataDirectory, path), target);
    log.warn(`A different ${path} was kept in ${conflictFolder}`);
  }
  const folders = (id) => { for (const name of ['versions', 'assets']) mkdirSync(join(dataDirectory, 'projects', id, name), { recursive: true }); };

  async function download(name, files, staging) {
    const fetched = [];
    for (const { path, time } of files) {
      const bytes = await ask(name, `file?path=${encodeURIComponent(path)}`);
      const temporary = join(staging, String(fetched.length));
      writeFileSync(temporary, bytes, path === 'accounts.json' ? { mode: 0o600 } : {});
      utimesSync(temporary, new Date(), time / 1000);
      fetched.push({ path, temporary });
    }
    return fetched;
  }
  /** A project file must not name a version that did not come along. */
  function complete(fetched) {
    const arriving = new Map(fetched.map((file) => [file.path, file.temporary]));
    for (const [path, temporary] of arriving) {
      const id = /^projects\/([a-f0-9]{24})\/project\.json$/.exec(path)?.[1];
      const latest = id && readFile(temporary, {}).versions?.at(-1)?.file;
      const version = `projects/${id}/versions/${latest}`;
      if (latest && !arriving.has(version) && !existsSync(join(dataDirectory, version))) throw new Error('A project changed while it was copied; trying again.');
    }
  }
  // Contents first, then the files that point to them.
  function moveIn(fetched) {
    const rank = (path) => (path.endsWith('/project.json') ? 2 : path.endsWith('/journal.jsonl') ? 1 : 0);
    for (const { path, temporary } of fetched.sort((a, b) => rank(a.path) - rank(b.path))) {
      mkdirSync(dirname(join(dataDirectory, path)), { recursive: true });
      renameSync(temporary, join(dataDirectory, path));
    }
  }
  async function withStaging(name, work) {
    const staging = join(dataDirectory, `.copy-${name}`);
    rmSync(staging, { recursive: true, force: true });
    mkdirSync(staging, { recursive: true });
    try { return await work(staging); } finally { rmSync(staging, { recursive: true, force: true }); }
  }

  /** The follower's side: takes over what the leader has, and keeps what only this server has. */
  async function copyFrom(name) {
    const theirs = await askJson(name, 'list');
    const wanted = theirs.files.filter((file) => travels(file.path));
    const changed = wanted.filter(({ path, size, time }) => {
      if (path === 'accounts.json') return true; // merged, so it never looks like the leader's
      try { const old = statSync(join(dataDirectory, path)); return old.size !== size || Math.abs(old.mtimeMs - time) >= 2; } catch { return true; }
    });
    return withStaging(name, async (staging) => {
      const fetched = await download(name, changed, staging);
      if (leading) return false;
      complete(fetched);
      // After leading, or the first time, this server's own version of something may be worth keeping.
      const careful = state.lastLed || !state.lastSync;
      conflictFolder = null;
      const accountsFile = fetched.find((file) => file.path === 'accounts.json');
      const files = fetched.filter((file) => file !== accountsFile);
      for (const { path, temporary } of files) {
        const target = join(dataDirectory, path);
        if (!existsSync(target) || readFileSync(target).equals(readFileSync(temporary))) continue;
        if (careful || statSync(target).mtimeMs > statSync(temporary).mtimeMs + 1000) keep(path);
      }
      moveIn(files);
      if (accountsFile) {
        const mine = readAccounts();
        const merged = readFile(accountsFile.temporary, null);
        if (!merged) throw new Error(`The accounts from server ${name} could not be read.`);
        const taken = new Set(Object.values(merged.users || {}).map((user) => user.username));
        let replaced = false;
        for (const kind of RECORDS) {
          const gone = new Set(theirs.gone?.[kind]);
          for (const [id, record] of Object.entries(mine[kind] || {})) {
            const other = merged[kind]?.[id];
            if (other) { replaced ||= JSON.stringify(other) !== JSON.stringify(record); continue; }
            if (gone.has(id)) continue;
            const added = kind === 'users' ? freeName(record, taken, own) : record;
            if (kind === 'users') taken.add(added.username);
            (merged[kind] ||= {})[id] = added;
          }
        }
        const text = JSON.stringify(merged);
        const target = join(dataDirectory, 'accounts.json');
        if (!existsSync(target) || readFileSync(target, 'utf8') !== text) {
          if (careful && replaced) keep('accounts.json');
          writeFileSync(`${target}.part`, text, { mode: 0o600 });
          renameSync(`${target}.part`, target);
        }
      }
      const there = { projects: new Set(wanted.flatMap((file) => /^projects\/([a-f0-9]{24})\//.exec(file.path)?.[1] || [])) };
      for (const kind of KINDS) {
        for (const id of theirs.seen?.[kind] || []) history.seen[kind].add(id);
        for (const id of theirs.gone?.[kind] || []) history.gone[kind].add(id);
      }
      for (const id of there.projects) { history.gone.projects.delete(id); if (hasProject(id)) folders(id); }
      saveHistory();
      Object.assign(state, { lastSync: Date.now(), lastLed: false });
      save();
      return true;
    });
  }

  /** The leader's side: takes from a follower what was never here. Nothing that is here is touched. */
  async function takeMissing(name) {
    const theirs = await askJson(name, 'list');
    if (!leading) return;
    note();
    const here = present();
    for (const kind of KINDS) for (const id of theirs.gone?.[kind] || []) if (!here[kind].includes(id)) history.gone[kind].add(id);
    const isNew = (kind, id) => !history.seen[kind].has(id) && !history.gone[kind].has(id);
    const files = theirs.files.filter((file) => travels(file.path));
    await withStaging(name, async (staging) => {
      // Accounts first, so that the members of a new project exist.
      if (files.some((file) => file.path === 'accounts.json')) {
        const incoming = JSON.parse(await ask(name, 'file?path=accounts.json'));
        if (!leading) return;
        const taken = new Set(Object.values(accounts.data.users).map((user) => user.username));
        const hadOwn = Object.values(accounts.data.users).some((user) => !user.from && !user.mergedFrom);
        let added = 0;
        for (const kind of RECORDS) for (const [id, record] of Object.entries(incoming[kind] || {})) {
          if (accounts.data[kind]?.[id] || !isNew(kind, id)) continue;
          // Accounts from other data never look after this server.
          const entry = kind === 'users' ? freeName(hadOwn ? { ...record, mergedFrom: name } : record, taken, name) : record;
          if (kind === 'users') taken.add(entry.username);
          (accounts.data[kind] ||= {})[id] = entry;
          added += 1;
        }
        if (added) accounts.save();
      }
      const projectsThere = new Map();
      for (const file of files) {
        const id = /^projects\/([a-f0-9]{24})\//.exec(file.path)?.[1];
        if (id) projectsThere.set(id, [...(projectsThere.get(id) || []), file]);
      }
      const missing = [...projectsThere].filter(([id]) => !hasProject(id) && isNew('projects', id));
      const loose = files.filter((file) => file.path.startsWith('submissions/') && !existsSync(join(dataDirectory, file.path)) && isNew('submissions', file.path));
      for (const [id, list] of missing) {
        if (!list.some((file) => file.path === `projects/${id}/project.json`)) continue;
        const fetched = await download(name, list, staging);
        if (!leading) return;
        complete(fetched);
        moveIn(fetched);
        folders(id);
        projects.reload([id]);
        log.log(`Took project ${id} from server ${name}.`);
      }
      const fetched = await download(name, loose, staging);
      if (leading) moveIn(fetched);
    });
    if (leading) note();
  }

  async function gather(names) {
    if (copying) return;
    copying = true;
    try {
      for (const name of names) await takeMissing(name).catch((error) => log.error(`Sync with server ${name} failed:`, error.message));
    } finally { copying = false; }
  }

  // ---- installed boards and libraries -------------------------------------------------------------------------------
  const retryAt = new Map();
  let installing = false;
  const installed = () => ({ cores: compiler?.toolchain?.cores || [], libraries: (compiler?.toolchain?.libraries || []).map((library) => library.name) });
  async function install(key, start) {
    if (stopped || Date.now() < retryAt.get(key)) return;
    try {
      const job = await start();
      while (job && ['waiting', 'running'].includes(job.state)) await wait(200);
      if (job?.state === 'failed') throw new Error(job.error);
    } catch (error) {
      retryAt.set(key, Date.now() + 60 * 60_000);
      log.error(`Could not install ${key} from a peer, trying again in an hour:`, error.message);
    }
  }
  /** Installs what a peer has and this server lacks. Nothing is ever removed or replaced. */
  async function syncInstalled() {
    if (installing || !compiler?.toolchain || !packages) return;
    installing = true;
    try {
      for (const name of [...group, ...movers]) {
        let theirs;
        try { theirs = await askJson(name, 'installed'); } catch { continue; }
        for (const core of theirs.cores) if (!installed().cores.includes(core)) await install(`board package ${core}`, () => packages.installCore(core));
        for (const library of theirs.libraries) if (!installed().libraries.includes(library)) await install(`library ${library}`, () => packages.installLibrary(library));
      }
    } finally { installing = false; }
  }

  async function follow(current) {
    if (copying) return;
    copying = true;
    handingTo = null;
    try {
      if (!(await copyFrom(current.name))) return;
      goodCopies += 1;
      // This server is preferred and up to date: take the lead back without losing anything.
      if (goodCopies >= 3 && better(me(), current)) {
        takingOver = true;
        const { term } = await askJson(current.name, 'release', { body: me() });
        seen.set(current.name, { ...current, leading: false, term });
        await copyFrom(current.name); // what was written until the other one stopped
        // Only now is nothing over there ahead of this server.
        await askJson(current.name, 'release', { body: { ...me(), done: true } });
        promote();
      }
    } catch (error) {
      goodCopies = 0;
      log.error(`Copy from server ${current.name} failed:`, error.message);
    } finally { copying = false; takingOver = false; }
  }

  async function tick() {
    await Promise.all([...group].map(async (name) => {
      try { seen.set(name, { ...(await askJson(name, 'ping', { timeout: Math.max(1000, interval) })), name, alive: true }); }
      catch (error) {
        if (error.peerStatus && seen.get(name)?.alive !== false) log.error(error.message);
        seen.set(name, { term: 0, priority: Infinity, ...seen.get(name), name, alive: false });
      }
    }));
    if (stopped || takingOver) return;
    const current = leader();
    if (leading) {
      if (current && (current.term > state.term || (current.term === state.term && better(current, me())))) { stepDown(`server ${current.name} leads too and is newer or preferred`); return; }
      note();
      void gather(group.filter((name) => seen.get(name)?.alive && !seen.get(name).leading));
      return;
    }
    if (current) { noLeaderSince = Date.now(); void follow(current); return; }
    const preferred = [...seen.values()].some((peer) => peer.alive && peer.eligible && better(peer, me()));
    if (Date.now() - noLeaderSince >= failoverAfter && eligible() && !preferred) promote();
  }

  // ---- moving one workspace -----------------------------------------------------------------------------------------
  async function moveAway(user, id, to) {
    if (!movers.includes(to)) fail(404, 'That server does not accept workspaces from here.');
    const room = ID.test(id) && projects.load(id);
    if (!room || !room.memberIds.includes(user.id)) fail(404, 'That workspace does not exist, or you are not a member.');
    if (room.ownerId !== user.id) fail(403, 'Only the owner can move a workspace.');
    if (outgoing.has(id)) fail(409, 'This workspace is already being moved.');
    outgoing.set(id, to);
    try {
      // From here on nobody can change it.
      projects.hide(id);
      live.closeSessions((client) => client.roomId === id, 'Workspace moved', 4005);
      live.saving.saved(id);
      await wait(200);
      await storage.settle(id);
      const members = storage.readMeta(id).memberIds.map((memberId) => accounts.data.users[memberId]).filter(Boolean)
        .map(({ id: memberId, username, displayName, salt, passwordHash, disabledBy }) => ({ id: memberId, username, displayName, salt, passwordHash, disabled: Boolean(disabledBy) }));
      await askJson(to, 'import', { body: { id, members, files: listFiles(walk(`projects/${id}`)) }, timeout: 5 * 60_000 });
      mkdirSync(join(dataDirectory, 'moved'), { recursive: true });
      renameSync(storage.folder(id), join(dataDirectory, 'moved', `${id}-${Date.now()}`));
      projects.hide(id);
    } catch (error) {
      projects.reload([id]);
      log.error(`Moving project ${id} to server ${to} failed:`, error.message);
      fail(502, `Server ${to} did not take the workspace. It is still here.`);
    } finally { outgoing.delete(id); }
  }

  /** The account here that stands for a member of the other server. */
  function localMember(member, from) {
    const [name, home] = String(member.username).split('.');
    // Someone from this server who was visiting over there gets their own account back.
    const found = home === own && accounts.byName(name);
    if (found) return found.id;
    const username = home && home !== own ? member.username : `${name}.${from}`;
    if (!/^[a-z0-9_]{3,24}\.[a-z0-9]{1,10}$/.test(username)) fail(400, 'A member has a username that cannot be moved.');
    let user = accounts.byName(username);
    if (!user) {
      user = { id: randomUUID(), username, from: home && home !== own ? home : from, displayName: String(member.displayName || name).slice(0, 32), type: 'personal', createdAt: Date.now() };
      accounts.data.users[user.id] = user;
    }
    // Their password comes along, so they can still log in (as name.server) when the old server is gone.
    if (user.from === from && !user.passwordHash && member.passwordHash) Object.assign(user, { salt: member.salt, passwordHash: member.passwordHash });
    if (member.disabled) user.disabledBy ||= from;
    return user.id;
  }

  async function takeIn(from, { id, members, files }) {
    if (!ID.test(id) || !Array.isArray(members) || !Array.isArray(files) || files.length > 20_000) fail(400, 'That is not a workspace.');
    const prefix = `projects/${id}/`;
    if (!files.every((file) => travels(file.path) && file.path.startsWith(prefix))) fail(400, 'That list of files is not valid.');
    if (projects.index.has(id)) {
      // It arrived before and only the answer got lost: fine as long as nothing changed on either side.
      const here = new Map(listFiles(walk(`projects/${id}`)).map((file) => [file.path, file]));
      const same = files.every((file) => file.path.endsWith('/project.json') || (here.get(file.path)?.size === file.size && Math.abs(here.get(file.path).time - file.time) < 2));
      if (storage.readMeta(id).movedFrom === from && same) return;
      fail(409, 'This server already has another copy of that workspace.');
    }
    const staging = join(dataDirectory, '.import', id);
    rmSync(staging, { recursive: true, force: true });
    try {
      for (const { path, time } of files) {
        const target = join(staging, path.slice(prefix.length));
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, await ask(from, `file?path=${encodeURIComponent(path)}`));
        utimesSync(target, new Date(), time / 1000);
      }
      const meta = readFile(join(staging, 'project.json'), null);
      if (meta?.id !== id) fail(400, 'The workspace arrived incomplete.');
      const ids = new Map(members.map((member) => [member.id, localMember(member, from)]));
      const roles = meta.memberRoles || {};
      Object.assign(meta, {
        ownerId: ids.get(meta.ownerId) || fail(400, 'The owner is missing.'),
        memberRoles: Object.fromEntries(meta.memberIds.filter((member) => ids.has(member)).map((member) => [ids.get(member), roles[member] || 'editor'])),
        versions: meta.versions.map((version) => ({ ...version, by: ids.get(version.by) || version.by })),
        invitations: [], inviteHash: null, inviteExpiresAt: null, movedFrom: from
      });
      meta.memberIds = Object.keys(meta.memberRoles);
      writeFileSync(join(staging, 'project.json'), JSON.stringify(meta));
      for (const name of ['versions', 'assets']) mkdirSync(join(staging, name), { recursive: true });
      rmSync(storage.folder(id), { recursive: true, force: true });
      renameSync(staging, storage.folder(id));
      accounts.save();
      history.gone.projects.delete(id);
      projects.reload([id]);
    } finally { rmSync(staging, { recursive: true, force: true }); }
  }

  // ---- requests -----------------------------------------------------------------------------------------------------
  async function peerRequest(request, response, url) {
    const { 'x-peer': from, 'x-time': time, 'x-nonce': nonce = '', 'x-sig': signature } = request.headers;
    const peer = peers.get(from);
    if (!peer || peer.mode === 'collab') fail(403, 'Not allowed.');
    const bytes = request.method === 'POST' ? await readBytes(request, 8 * MB) : '';
    const now = Date.now();
    for (const [old, expires] of nonces) if (expires < now) nonces.delete(old);
    if (!(Math.abs(now - time) < 60_000)) fail(403, `Not allowed. The clocks of both servers differ by ${Math.round((now - time) / 1000)} seconds.`);
    if (nonces.has(nonce)) fail(403, 'Not allowed. This request arrived twice.');
    if (!sameText(signature, sign(`cluster ${request.method} ${time} ${nonce} ${url.pathname}${url.search} ${sha256(bytes)}`, peer.secret))) {
      fail(403, `Not allowed. The signature of this ${request.method} does not match: check the shared secret, and that no proxy changes requests.`);
    }
    nonces.set(nonce, now + 120_000);
    const body = bytes.length ? JSON.parse(unseal(bytes, peer.secret, nonce)) : {};
    const reply = (bytes) => { response.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' }); response.end(seal(bytes, peer.secret, nonce)); };
    const json = (data) => reply(Buffer.from(JSON.stringify(data)));
    const route = `${request.method} ${url.pathname.slice('/api/cluster/peer/'.length)}`;
    const mirrored = peer.mode === 'mirror';

    if (route === 'GET ping') return json({ priority, term: state.term, leading: enabled && leading, eligible: eligible(), publicUrl });
    if (route === 'GET installed') return json(installed());
    if (route === 'GET list' && mirrored) {
      if (leading) note();
      return json({ files: listFiles(everything().filter((path) => !isDeleted(path))), seen: toLists(history.seen), gone: toLists(history.gone) });
    }
    if (route === 'GET file') {
      const path = url.searchParams.get('path') || '';
      const moving = [...outgoing].some(([id, to]) => to === from && path.startsWith(`projects/${id}/`));
      if (!travels(path) || !(mirrored || moving) || !existsSync(join(dataDirectory, path))) fail(404, 'No such file.');
      return reply(readFileSync(join(dataDirectory, path)));
    }
    if (route === 'POST release' && mirrored) {
      if (body.done) {
        if (handingTo === from) { state.lastLed = false; save(); }
        return json({ term: state.term });
      }
      if (!leading || !better({ priority: Number(body.priority), name: from }, me())) fail(409, 'This server keeps the lead.');
      stepDown(`handing over to server ${from}`);
      handingTo = from;
      state.lastSync = Date.now();
      save();
      await wait(300);
      await storage.flush();
      return json({ term: state.term });
    }
    if (route === 'POST import' && peer.mode === 'migrate') { await takeIn(from, body); return json({ ok: true }); }
    fail(404, 'Endpoint not found.');
  }

  /** A signed note that lets a logged-in browser continue on another mirror server without typing the password again. */
  function passFor(user, to) {
    const body = Buffer.from(JSON.stringify({ u: user.id, h: sha256(user.passwordHash || '').slice(0, 16), from: own, to, exp: Date.now() + PASS_LIFE })).toString('base64url');
    return `${body}.${sign(`failover:${body}`, peers.get(to).secret)}`;
  }
  function enter(request, response, pass) {
    const [body = '', signature = ''] = String(pass).split('.');
    let note = {};
    try { note = JSON.parse(Buffer.from(body, 'base64url').toString()) || {}; } catch { /* refused below */ }
    const peer = group.includes(note.from) && peers.get(note.from);
    const user = accounts.data.users[note.u];
    if (!peer || note.to !== own || !(note.exp > Date.now()) || !sameText(signature, sign(`failover:${body}`, peer.secret))
      || !user || user.disabledBy || note.h !== sha256(user.passwordHash || '').slice(0, 16)) fail(403, 'Please log in again.');
    if (accounts.session(request)) return sendJson(response, 200, { ok: true });
    sendJson(response, 200, { ok: true }, { 'set-cookie': accounts.startSession(user, request) });
  }

  return {
    enabled,
    leading: () => leading,
    /** Addresses that pages may contact to find the server that leads. */
    origins: () => group.flatMap((name) => { try { return [new URL(urlOf(name)).origin]; } catch { return []; } }),
    standbyNotice: () => ({ standby: true, leader: leader() ? urlOf(leader().name) : null }),
    start() {
      if (group.length || movers.length) {
        const every = Math.max(200, Number(env.SYNC_INSTALLED_MS) || 60_000);
        const again = async () => {
          await syncInstalled().catch((error) => log.error('Installing from peers:', error));
          if (!stopped) installTimer = setTimeout(again, every);
        };
        installTimer = setTimeout(again, Math.min(every, 10_000));
      }
      if (!enabled) return;
      const run = async () => {
        await tick().catch((error) => log.error('Mirror:', error));
        if (!stopped) timer = setTimeout(run, interval);
      };
      void run();
    },
    stop() { stopped = true; clearTimeout(timer); clearTimeout(installTimer); },

    /** Returns false when the address is not one of these. */
    async handle(request, response, url) {
      const { method } = request;
      const path = url.pathname;
      if (!path.startsWith('/api/cluster/')) return false;
      if (path.startsWith('/api/cluster/peer/')) { await peerRequest(request, response, url); return true; }
      if (method === 'GET' && path === '/api/cluster/ping') {
        // Public, and readable from the other servers' pages: it says nothing but who leads.
        sendJson(response, 200, { name: own, priority, leading, leader: leading ? null : (leader() ? urlOf(leader().name) : null) }, { 'access-control-allow-origin': '*' });
        return true;
      }
      if (method === 'GET' && path === '/api/cluster/leader') { sendJson(response, leading ? 200 : 503, { leading }); return true; }
      if (!leading) return false;
      if (method === 'POST' && path === '/api/cluster/enter') { enter(request, response, (await readJson(request)).pass); return true; }
      const user = accounts.session(request)?.user || fail(401, 'Please log in to your account first.');
      if (method === 'GET' && path === '/api/cluster/pass') {
        sendJson(response, 200, { name: own, servers: group.map((name) => ({ name, url: urlOf(name), priority: seen.get(name)?.priority ?? null, pass: passFor(user, name) })) });
      } else if (method === 'GET' && path === '/api/cluster/targets') {
        sendJson(response, 200, { targets: user.from ? [] : movers });
      } else if (method === 'POST' && path === '/api/cluster/move') {
        if (user.from) fail(403, 'Only accounts of this server can move workspaces.');
        const body = await readJson(request);
        await moveAway(user, String(body.project), String(body.to));
        sendJson(response, 200, { ok: true });
      } else return false;
      return true;
    }
  };
}
