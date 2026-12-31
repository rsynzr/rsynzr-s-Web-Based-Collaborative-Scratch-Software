import 'dotenv/config';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { createAccounts } from './server/accounts.js';
import { createCompiler } from './server/arduino-compiler.js';
import { createDataFiles } from './server/data-files.js';
import { createPackages } from './server/arduino-packages.js';
import { createArduinoRoutes } from './server/arduino-routes.js';
import { fail, sendJson } from './server/http.js';
import { music } from './server/music.js';
import { createMirror } from './server/mirror.js';
import { createFederation } from './server/federation.js';
import { createCluster } from './server/cluster.js';
import { createMqttBroker, boardKey } from './server/mqtt.js';
import { networkInterfaces } from 'node:os';
import { createLive } from './server/live.js';
import { createProjectApi } from './server/project-api.js';
import { createProjects, roleOf } from './server/projects.js';
import { createSchoolRoutes } from './server/school-routes.js';
import { serveFile } from './server/static.js';
import { createStorage, moveOldProjects } from './server/storage.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const dataDirectory = resolve(process.env.DATA_DIR || join(root, 'data'));
const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer between 1 and 65535.');

mkdirSync(dataDirectory, { recursive: true });
const storage = createStorage(dataDirectory);
await moveOldProjects(dataDirectory, storage, { unzip: unzipSync });

const live = createLive();
const accounts = createAccounts(dataDirectory, { closeSessions: live.closeSessions });
const projects = createProjects({ storage, inUse: live.inUse, nameOf: (id) => accounts.data.users[id]?.displayName || 'Unknown' });
live.use({ projects, storage });
const compiler = createCompiler({ dataDirectory });
const packages = createPackages({ compiler, storage });
const { broadcast, closeSessions, notify, locks, saving } = live;
const projectApi = createProjectApi({ projects, storage, accounts, saving, locks, broadcast, closeSessions, notify, packages });
const dataFiles = createDataFiles({ storage });
const arduino = createArduinoRoutes({ accounts, projects, compiler, packages, dataFiles, broadcast });
const school = createSchoolRoutes({ dataDirectory, accounts, projects, archive: projectApi.archive });

const mqtt = createMqttBroker();
const cluster = createCluster({ dataDirectory, accounts, projects, storage, live, compiler, packages });
live.use({ active: cluster.leading });
let federation, mirror;
// Addresses a board or phone on the same network can use, home networks first.
const lanAddresses = () => Object.values(networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal).map((a) => a.address)
  .sort((a, b) => b.startsWith('192.168.') - a.startsWith('192.168.'));

async function handleApi(request, response, url) {
  const path = url.pathname;
  if (path === '/api/health') { sendJson(response, 200, { ok: true }); return; }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !accounts.originOk(request)) fail(403, 'Request origin is not allowed.');
  if (await cluster.handle(request, response, url)) return;
  if ((mirror ||= createMirror(dataDirectory)).handle(request, response, url)) return;
  // A standby takes no logins and no changes: the browser is told where to go.
  if (!cluster.leading()) fail(503, 'This is the standby server.', cluster.standbyNotice());
  if (path.startsWith('/api/auth/') && await accounts.handle(request, response, path)) return;
  if ((federation ||= createFederation(accounts)).handle(request, response, url)) return;
  const user = accounts.session(request)?.user || fail(401, 'Please log in to your account first.');
  if (path === '/api/mqtt') { sendJson(response, 200, { hosts: lanAddresses(), key: boardKey(String(request.headers['x-board-secret'] || '')) }); return; }
  if (path.startsWith('/api/music/')) { await music(request, response, path); return; }
  if (path === '/api/school' || path.startsWith('/api/school/')) { await school(request, response, url, user); return; }
  if (path.startsWith('/api/arduino/') && await arduino(request, response, url, user)) return;
  if (await projectApi.handle(request, response, url, user)) return;
  fail(404, 'Endpoint not found.');
}

const EDITOR_POLICY = "default-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'self'";
const PAGE_POLICY = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob: https://cdn.assets.scratch.mit.edu https://assets.scratch.mit.edu; font-src 'self' data:; worker-src 'self' blob:; media-src 'self' data: blob:; " +
  "connect-src 'self' ws: wss: data: blob: https://cdn.assets.scratch.mit.edu https://assets.scratch.mit.edu; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

async function handleRequest(request, response, vite) {
  let url;
  try { url = new URL(request.url || '/', 'http://localhost'); } catch { response.writeHead(400).end('Bad request'); return; }
  // TurboWarp's compiler needs eval; that page is only framed by this app.
  const editor = url.pathname.startsWith('/tw/');
  if (process.env.COOKIE_SECURE === 'true') response.setHeader('strict-transport-security', 'max-age=31536000');
  response.setHeader('x-content-type-options', 'nosniff');
  response.setHeader('referrer-policy', 'same-origin');
  response.setHeader('x-frame-options', editor ? 'SAMEORIGIN' : 'DENY');
  response.setHeader('permissions-policy', 'camera=(), microphone=(self), serial=(self), geolocation=()');
  const others = cluster.origins().join(' ');
  response.setHeader('content-security-policy', editor ? EDITOR_POLICY : PAGE_POLICY.replace("connect-src 'self'", `connect-src 'self' ${others}`));
  if (url.pathname.startsWith('/api/')) {
    try { await handleApi(request, response, url); } catch (error) {
      if (!error.status) console.error(`${request.method} ${url.pathname} failed:`, error);
      if (response.headersSent || response.destroyed) return;
      sendJson(response, error.status || 500, { error: error.status ? error.message : 'An internal server error occurred.', ...error.extra });
    }
    return;
  }
  if (!production && !editor) {
    vite.middlewares(request, response, (error) => { response.writeHead(error ? 500 : 404).end(error ? 'Development server error' : 'Not found'); if (error) console.error(error); });
    return;
  }
  await serveFile(request, response, resolve(root, editor ? 'tw' : 'dist'), editor ? url.pathname.slice(3) : url.pathname);
}

const server = createServer();
server.on('upgrade', (request, socket, head) => {
  // Vite listens for its own live-reload connection while developing.
  if (!production && /^vite-/.test(request.headers['sec-websocket-protocol'] || '')) return;
  if ((request.url || '').split('?')[0] === '/mqtt') { mqtt.upgrade(request, socket, head); return; }
  let answer = null;
  try {
    const url = new URL(request.url || '/', 'http://localhost');
    const session = url.pathname === '/sync' && accounts.originOk(request) && accounts.session(request);
    const roomId = url.searchParams.get('room') || '';
    if (cluster.leading() && session && /^[a-f0-9]{24}$/.test(roomId) && roleOf(projects.load(roomId), session.user.id)) answer = { ...session, roomId };
  } catch (error) { console.error('Could not open a live connection:', error); }
  if (answer) live.accept(request, socket, head, answer);
  else socket.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
});

let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    if (stopping) return;
    stopping = true;
    compiler.stop();
    cluster.stop();
    live.stop();
    server.close();
    const late = new Promise((done) => { setTimeout(done, 5000); });
    void Promise.race([storage.flush(), late]).then(() => process.exit(0));
  });
}

let vite;
if (!production) {
  const { createServer: createViteServer } = await import('vite');
  vite = await createViteServer({ configFile: false, root, server: { middlewareMode: true, hmr: { server } }, appType: 'mpa' });
}
server.on('request', (request, response) => {
  handleRequest(request, response, vite).catch((error) => { console.error('Request failed:', error); if (!response.headersSent) response.writeHead(500); response.end(); });
});
mqtt.tcp.on('error', (error) => console.error('MQTT port 1883 is not available:', error.message));
mqtt.tcp.listen(1883, '0.0.0.0', () => console.log('MQTT broker for dashboards on port 1883'));
(mirror ||= createMirror(dataDirectory)).start();
server.listen(port, '0.0.0.0', () => console.log(`rsynzr's Scratch Collab listening on http://localhost:${port}`));
cluster.start();
await compiler.inspect();
if (!compiler.status().ready && process.env.ARDUINO_AUTO_SETUP === 'true') compiler.install();
