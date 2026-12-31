// The files of a project: stored through the HTTP routes, built into an image, combined with the program.
import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createCompiler } from '../server/arduino-compiler.js';
import { createArduinoRoutes } from '../server/arduino-routes.js';
import { createDataFiles } from '../server/data-files.js';
import { combine, readLinkerScript, readPartitions } from '../server/fs-image.js';
import { sendJson } from '../server/http.js';
import { createStorage } from '../server/storage.js';
import { cleanPath, dataProblem } from '../shared/data-files.js';

const CSV = '# Name, Type, SubType, Offset, Size\nnvs, data, nvs, 0x9000, 0x5000\napp0, app, ota_0, 0x10000, 0x140000\nspiffs, data, spiffs, 0x290000, 0x160000,\n';

test('names, partitions and linker scripts', () => {
  assert.equal(cleanPath('/www/index.html'), 'www/index.html');
  for (const bad of ['../x', 'a/../b', '.env', 'a//b', 'a/', '']) assert.equal(cleanPath(bad), '', bad);
  assert.match(dataProblem([{ path: 'a'.repeat(31), size: 1 }], 'spiffs'), /SPIFFS/);
  assert.match(dataProblem([{ path: 'a', size: 1 }, { path: 'a/b', size: 1 }], 'littlefs'), /same name/);
  assert.deepEqual(readPartitions(CSV), { address: 0x290000, size: 0x160000, block: 4096, page: 256 });
  assert.equal(readPartitions('app0, app, ota_0, 0x10000, 0x3F0000,'), null);
  assert.deepEqual(readLinkerScript('PROVIDE ( _FS_start = 0x40400000 );\nPROVIDE ( _FS_end = 0x405FA000 );\nPROVIDE ( _FS_page = 0x100 );\nPROVIDE ( _FS_block = 0x2000 );'), { address: 0x200000, size: 0x1FA000, page: 256, block: 8192 });
  assert.equal(combine(Buffer.from([1, 2]), Buffer.from([3]), 4).toString('hex'), '0102ffff03');
  assert.equal(combine(Buffer.alloc(5), Buffer.from([3]), 4), null);
});

test('files are saved through the server and end up in the compiled result', { skip: process.platform === 'win32' }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'data-'));
  const quiet = { log() {}, warn() {}, error() {} };
  const script = (path, body) => { writeFileSync(path, `#!${process.execPath}\nconst fs = require('node:fs'), args = process.argv.slice(2);\n${body}`); chmodSync(path, 0o755); };
  const tools = join(folder, 'tools');
  mkdirSync(tools);
  // Stands in for mklittlefs: the "image" is the list of files.
  script(join(tools, 'mklittlefs'), "fs.writeFileSync(args.at(-1), fs.readdirSync(args[1], { recursive: true }).sort().join(','));");
  const cli = join(folder, 'arduino-cli');
  script(cli, `const has = (w) => args.includes(w);
if (has('--show-properties=expanded')) console.log('runtime.tools.mklittlefs.path=' + ${JSON.stringify(tools)});
else if (has('compile')) { const build = args[args.indexOf('--build-path') + 1]; fs.mkdirSync(build, { recursive: true }); fs.writeFileSync(build + '/partitions.csv', ${JSON.stringify(CSV)}); fs.writeFileSync(args[args.indexOf('--output-dir') + 1] + '/sketch.ino.merged.bin', 'program'); }
else console.log(JSON.stringify(has('core') ? { platforms: [{ id: 'esp32:esp32' }] } : {}));`);
  const storage = createStorage(folder, quiet);
  const room = { id: 'a'.repeat(24), kind: 'arduino', memberIds: ['u'], ownerId: 'u', memberRoles: {} };
  await storage.create(room.id);
  const compiler = createCompiler({ dataDirectory: folder, env: { PATH: process.env.PATH, ARDUINO_CLI: cli, ARDUINO_SANDBOX: 'false' }, log: quiet });
  const routes = createArduinoRoutes({ accounts: { limit() {}, isAdmin: () => false }, projects: { load: () => room, save: async () => {} }, compiler, packages: { forCompile: () => ({}) }, dataFiles: createDataFiles({ storage }), broadcast() {} });
  const server = createServer((request, response) => {
    routes(request, response, new URL(request.url, 'http://x'), { id: 'u' }).catch((error) => sendJson(response, error.status || 500, { error: error.message }));
  });
  await new Promise((done) => { server.listen(0, done); });
  const call = async (method, path, body) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/arduino/${path}`, { method, body });
    return { status: response.status, text: await response.text() };
  };
  const of = `project=${room.id}`;
  try {
    await compiler.inspect();
    assert.equal((await call('PUT', `files?${of}&path=www/index.html`, '<h1>hi</h1>')).status, 200);
    assert.equal((await call('PUT', `files?${of}&path=config.json`, '{}')).status, 200);
    assert.equal((await call('PUT', `files?${of}&path=../secret`, 'x')).status, 400);
    assert.equal((await call('POST', `files?${of}`, JSON.stringify({ from: 'config.json', to: 'setup.json' }))).status, 200);
    assert.equal((await call('GET', `file?${of}&path=setup.json`)).text, '{}');
    const submit = async () => {
      let job = JSON.parse((await call('POST', 'compile', JSON.stringify({ projectId: room.id, board: 'esp32', code: 'void setup(){} void loop(){}' }))).text);
      while (job.state !== 'done') { await new Promise((done) => { setTimeout(done, 50); }); job = JSON.parse((await call('GET', `jobs/${job.id}`)).text); }
      return job.result;
    };
    const result = await submit();
    assert.equal(result.ok, true, JSON.stringify(result.errors));
    assert.deepEqual(result.files.map((file) => file.name), ['sketch.ino.merged.bin', 'littlefs.bin', 'flash-all.bin']);
    assert.equal(result.files[1].address, 0x290000);
    assert.equal(Buffer.from(result.files[1].data, 'base64').toString(), 'setup.json,www,www/index.html');
    assert.equal(Buffer.from(result.files[2].data, 'base64').subarray(0x290000).toString(), 'setup.json,www,www/index.html');
    assert.equal((await call('DELETE', `files?${of}&path=setup.json`)).status, 200);
    assert.equal(Buffer.from((await submit()).files[1].data, 'base64').toString(), 'www,www/index.html', 'a changed list is not answered from the cache');
    room.memberRoles.u = 'viewer';
    room.ownerId = 'other';
    assert.equal((await call('DELETE', `files?${of}&path=www/index.html`)).status, 403);
  } finally {
    server.close();
    rmSync(folder, { recursive: true, force: true });
  }
});
