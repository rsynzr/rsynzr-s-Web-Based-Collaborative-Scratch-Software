// Standby copies of another server's projects, so they can be taken over if it dies.
// .env: BACKUP_TO=a  (who may copy from here)   BACKUP_FROM=b  (whose projects to copy)
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { sameText } from './accounts.js';
import { fail, sendJson } from './http.js';
import { peersFrom, sign } from './federation.js';

// Half-written files (.tmp) can be gone before they are asked for.
const FILE = /^(?!.*\.(tmp|part)$)[a-f0-9]{24}\/((versions|assets)\/)?[\w-]+(\.[\w-]+)*$/;
const list = (text) => String(text || '').split(',').map((name) => name.trim()).filter(Boolean);
const readJson = (path, otherwise) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return otherwise; } };

export function createMirror(dataDirectory, env = process.env, log = console) {
  const peers = peersFrom(env);
  const projects = join(dataDirectory, 'projects');
  const walk = (folder, prefix = '') => (existsSync(folder) ? readdirSync(folder, { withFileTypes: true }) : [])
    .flatMap((entry) => (entry.isDirectory() ? walk(join(folder, entry.name), `${prefix}${entry.name}/`) : [prefix + entry.name]))
    .filter((path) => !prefix.startsWith('..'));

  async function pull(name) {
    const peer = peers.get(name), target = join(dataDirectory, 'mirror', name);
    const ask = async (path) => {
      const time = String(Date.now());
      const answer = await fetch(peer.url + path, { headers: { 'x-peer': env.SERVER_NAME, 'x-time': time, 'x-sig': sign(`${time} ${path}`, peer.secret) }, signal: AbortSignal.timeout(30000) });
      if (!answer.ok) throw new Error(`${answer.status} from ${name}`);
      return answer;
    };
    const { files, users } = await (await ask('/api/mirror/list')).json();
    const wanted = new Set();
    for (const { path, size, time } of files) {
      if (!FILE.test(path)) continue;
      wanted.add(path);
      const local = join(target, path);
      const old = existsSync(local) && statSync(local);
      if (old && old.size === size && Math.abs(old.mtimeMs - time) < 2) continue;
      const bytes = Buffer.from(await (await ask(`/api/mirror/file?path=${encodeURIComponent(path)}`)).arrayBuffer());
      mkdirSync(dirname(local), { recursive: true });
      writeFileSync(`${local}.part`, bytes);
      renameSync(`${local}.part`, local);
      utimesSync(local, new Date(), time / 1000);
    }
    // Forget what was deleted there, but never empty the copy because of an empty answer.
    if (wanted.size) for (const path of walk(target)) if (FILE.test(path) && !wanted.has(path)) rmSync(join(target, path));
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'users.json'), JSON.stringify(users));
    return wanted.size;
  }

  return {
    pull,
    start() {
      for (const name of list(env.BACKUP_FROM).filter((n) => peers.has(n))) {
        const run = () => pull(name).catch((error) => log.error(`Copy from server ${name} failed:`, error.message));
        run();
        setInterval(run, 5 * 60000).unref();
      }
    },
    handle(request, response, url) {
      if (!url.pathname.startsWith('/api/mirror/')) return false;
      const { 'x-peer': from, 'x-time': time, 'x-sig': signature } = request.headers;
      const peer = list(env.BACKUP_TO).includes(from) && peers.get(from);
      if (!peer || !(Math.abs(Date.now() - time) < 60000) || !sameText(signature, sign(`${time} ${url.pathname}${url.search}`, peer.secret))) fail(403, 'Not allowed.');
      if (url.pathname === '/api/mirror/list') {
        const files = walk(projects).filter((path) => FILE.test(path)).map((path) => { const info = statSync(join(projects, path)); return { path, size: info.size, time: info.mtimeMs }; });
        const users = Object.values(readJson(join(dataDirectory, 'accounts.json'), { users: {} }).users).map(({ id, username, displayName }) => ({ id, username, displayName }));
        sendJson(response, 200, { files, users }); // no passwords leave this server
      } else {
        const path = url.searchParams.get('path') || '';
        if (!FILE.test(path) || !existsSync(join(projects, path))) fail(404, 'No such file.');
        response.writeHead(200, { 'content-type': 'application/octet-stream' });
        response.end(readFileSync(join(projects, path)));
      }
      return true;
    }
  };
}
