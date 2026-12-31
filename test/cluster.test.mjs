// Starts several real servers and switches them off to see who takes over.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { strToU8 } from 'fflate';
import { WebSocket } from 'ws';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const basePort = 20_000 + Math.floor(Math.random() * 20_000);
const secret = randomBytes(32).toString('hex');
const all = [];

function node(name, port, mode, others, env = {}) {
  const data = mkdtempSync(join(tmpdir(), `collab-${name}-`));
  const it = { name, data, url: `http://localhost:${port}`, log: '', process: null };
  const peers = others.map(([other, otherPort]) => `${other}|http://localhost:${otherPort}|${secret}|${mode}`).join(';');
  it.start = async (extra = {}) => {
    it.process = spawn(process.execPath, ['server.js'], {
      env: { ...process.env, NODE_ENV: 'production', PORT: port, DATA_DIR: data, ARDUINO_CLI: '', PATH: '/usr/bin:/bin', SERVER_NAME: name, PEERS: peers, MIRROR_INTERVAL_MS: '200', MIRROR_FAILOVER_MS: '1200', ...env, ...extra },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    for (const stream of [it.process.stdout, it.process.stderr]) stream.on('data', (chunk) => { it.log += chunk; });
    await until(() => fetch(`${it.url}/api/health`).then((answer) => answer.ok, () => false), `${name} to start`);
  };
  it.stop = async (signal = 'SIGKILL') => {
    if (!it.process || it.process.exitCode !== null || it.process.signalCode) return;
    const gone = new Promise((done) => { it.process.once('exit', done); });
    it.process.kill(signal);
    await gone;
  };
  it.leading = () => fetch(`${it.url}/api/cluster/leader`).then((answer) => answer.status === 200, () => false);
  all.push(it);
  return it;
}
async function until(check, what, tries = 150) {
  for (let i = 0; i < tries; i += 1) { const value = await check(); if (value) return value; await wait(100); }
  throw new Error(`Waited for ${what} in vain.\n${all.map((it) => `--- ${it.name}\n${it.log}`).join('\n')}`);
}

class Person {
  constructor(name) { this.name = name; this.cookies = new Map(); }
  async call(server, method, path, body) {
    const raw = body instanceof Uint8Array;
    const answer = await fetch(server.url + path, { method, redirect: 'manual', headers: { cookie: this.cookies.get(server.name) || '', ...(body && !raw && { 'content-type': 'application/json' }) }, body: raw ? body : body && JSON.stringify(body) });
    const cookie = answer.headers.getSetCookie()[0]?.split(';')[0];
    if (cookie) this.cookies.set(server.name, cookie);
    const text = await answer.text();
    let value = {};
    try { value = JSON.parse(text); } catch { /* a page or a file */ }
    return Object.assign(value, { status: answer.status, location: answer.headers.get('location') });
  }
  join(server) { return this.call(server, 'POST', '/api/auth/register', { username: this.name, password: 'password1234' }); }
  login(server, username = this.name) { return this.call(server, 'POST', '/api/auth/login', { username, password: 'password1234' }); }
  names(server) { return this.call(server, 'GET', '/api/projects').then((answer) => answer.projects?.map((project) => project.name).sort()); }
  create(server, name) { return this.call(server, 'POST', '/api/projects', { kind: 'scratch', name }); }
}

const svg = strToU8('<svg xmlns="http://www.w3.org/2000/svg"/>');
const asset = `${createHash('md5').update(svg).digest('hex')}.svg`;
const costume = { name: 'c', dataFormat: 'svg', assetId: asset.slice(0, 32), md5ext: asset, rotationCenterX: 0, rotationCenterY: 0 };
const target = (name, isStage) => ({ isStage, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, currentCostume: 0, costumes: [costume], sounds: [] });
async function fill(person, server, id) {
  const { revision } = await person.call(server, 'GET', `/api/projects/${id}/project`);
  assert.equal((await person.call(server, 'PUT', `/api/projects/${id}/assets/${asset}`, svg)).status, 200);
  const done = await person.call(server, 'POST', `/api/projects/${id}/replace`, { project: { targets: [target('Stage', true), target('Cat', false)], monitors: [], extensions: [], meta: { semver: '3.0.0' } }, revision });
  assert.equal(done.status, 200);
}

after(async () => { for (const it of all) { await it.stop(); rmSync(it.data, { recursive: true, force: true }); } });

test('mirror: the backup takes over, and the main server takes back without losing anything', async () => {
  const a = node('a', basePort, 'mirror', [['b', basePort + 1]], { SERVER_PRIORITY: '1' });
  const b = node('b', basePort + 1, 'mirror', [['a', basePort]], { SERVER_PRIORITY: '2' });
  await a.start();
  await b.start();
  await until(a.leading, 'a to lead');
  assert.equal(await b.leading(), false);

  const ana = new Person('ana');
  assert.equal((await ana.join(a)).status, 200);
  const made = await ana.create(a, 'Before');
  await fill(ana, a, made.project.id);
  await until(() => fetch(`${b.url}/api/cluster/ping`).then((answer) => answer.json()).then((ping) => ping.leader === a.url), 'b to notice who leads');
  const refused = await ana.login(b);
  assert.deepEqual([refused.status, refused.standby, refused.leader], [503, true, a.url]);
  const { servers } = await ana.call(a, 'GET', '/api/cluster/pass');
  assert.deepEqual(servers.map((server) => server.name), ['b']);
  await until(() => existsSync(join(b.data, 'projects', made.project.id, 'assets', asset)), 'the copy');
  await wait(800);

  // The main server dies.
  await a.stop();
  await until(b.leading, 'b to take over');
  // The pass logs the same browser in without a password.
  assert.equal((await ana.call(b, 'POST', '/api/cluster/enter', { pass: 'x.y' })).status, 403);
  assert.equal((await ana.call(b, 'POST', '/api/cluster/enter', { pass: servers[0].pass })).status, 200);
  assert.deepEqual(await ana.names(b), ['Before']);
  assert.equal((await ana.call(b, 'GET', `/api/projects/${made.project.id}/project`)).project.targets.length, 2);
  const during = await ana.create(b, 'During');
  await fill(ana, b, during.project.id);

  // It comes back: first it copies, then it leads again.
  await a.start();
  await until(a.leading, 'a to lead again');
  await until(async () => !(await b.leading()), 'b to step back');
  assert.equal((await ana.login(a)).status, 200);
  assert.deepEqual(await ana.names(a), ['Before', 'During']);
  // Its projects can still be saved to, also the one that was made on the backup.
  await fill(ana, a, during.project.id);
  await ana.create(a, 'After');
  await until(() => readdirSync(join(b.data, 'projects')).length === 3, 'b to follow again');

  // And once more, to be sure the standby is ready again.
  await wait(800);
  await a.stop();
  await until(b.leading, 'b to take over again');
  assert.equal((await ana.login(b)).status, 200);
  assert.deepEqual(await ana.names(b), ['After', 'Before', 'During']);
  await a.stop();
  await b.stop();
});

test('mirror: a new backup that never copied anything does not take over', async () => {
  const c = node('c', basePort + 2, 'mirror', [['d', basePort + 3]], { SERVER_PRIORITY: '2' });
  await c.start();
  await wait(2500);
  assert.equal(await c.leading(), false);
  assert.equal((await new Person('eve').join(c)).status, 503);
  await c.stop();
});

test('migrate: a workspace moves to the other server with its history and members', async () => {
  const e = node('e', basePort + 4, 'migrate', [['f', basePort + 5]]);
  const f = node('f', basePort + 5, 'migrate', [['e', basePort + 4]]);
  await e.start();
  await f.start();
  const [ana, bima] = [new Person('ana'), new Person('bima')];
  await ana.join(e);
  await bima.join(e);
  const { project } = await ana.create(e, 'Game');
  await fill(ana, e, project.id);
  await ana.call(e, 'POST', `/api/projects/${project.id}/invitations`, { username: 'bima', role: 'viewer' });
  const [invitation] = (await bima.call(e, 'GET', '/api/invitations')).invitations;
  await bima.call(e, 'POST', `/api/invitations/${invitation.id}/accept`);
  assert.deepEqual((await ana.call(e, 'GET', '/api/cluster/targets')).targets, ['f']);
  assert.equal((await bima.call(e, 'POST', '/api/cluster/move', { project: project.id, to: 'f' })).status, 403);

  // When the other server is down, the workspace stays.
  await f.stop();
  assert.equal((await ana.call(e, 'POST', '/api/cluster/move', { project: project.id, to: 'f' })).status, 502);
  assert.deepEqual(await ana.names(e), ['Game']);
  await f.start();

  assert.equal((await ana.call(e, 'POST', '/api/cluster/move', { project: project.id, to: 'f' })).status, 200);
  assert.deepEqual(await ana.names(e), []);
  assert.equal(readdirSync(join(e.data, 'moved')).length, 1);
  // Visiting from e finds it, and so does logging in with the old password as name.server.
  const go = await ana.call(e, 'GET', '/api/federation/go?to=f');
  assert.equal((await ana.call(f, 'GET', go.location.slice(f.url.length))).status, 200);
  assert.deepEqual(await ana.names(f), ['Game']);
  assert.equal((await bima.login(f, 'bima.e')).status, 200);
  assert.deepEqual(await bima.names(f), ['Game']);
  const moved = await bima.call(f, 'GET', `/api/projects/${project.id}`);
  assert.equal(moved.project.role, 'viewer');
  assert.equal((await ana.call(f, 'GET', `/api/projects/${project.id}/project`)).project.targets.length, 2);
  await e.stop();
  await f.stop();
});

test('collab: servers can be visited, but nothing is copied or moved', async () => {
  const g = node('g', basePort + 6, 'collab', [['h', basePort + 7]]);
  await g.start();
  const ana = new Person('ana');
  await ana.join(g);
  assert.deepEqual((await ana.call(g, 'GET', '/api/federation/peers')).peers, ['h']);
  assert.deepEqual((await ana.call(g, 'GET', '/api/cluster/targets')).targets, []);
  assert.deepEqual((await ana.call(g, 'GET', '/api/cluster/pass')).servers, []);
  assert.equal((await fetch(`${g.url}/api/cluster/peer/list`, { headers: { 'x-peer': 'h' } })).status, 403);
  await g.stop();
});

test('mirror: two servers with different data end up with both, and syncing deletes nothing', async () => {
  const i = node('i', basePort + 8, 'mirror', [['j', basePort + 9]], { SERVER_PRIORITY: '1' });
  const j = node('j', basePort + 9, 'mirror', [['i', basePort + 8]], { SERVER_PRIORITY: '2' });
  // Each was used on its own first, with its own people and projects.
  const people = {};
  for (const [server, username, projectName] of [[i, 'ana', 'From i'], [j, 'ana', 'From j']]) {
    await server.start({ PEERS: '' });
    await until(server.leading, `${server.name} alone`);
    const person = people[server.name] = new Person(username);
    assert.equal((await person.join(server)).status, 200);
    const { project } = await person.create(server, projectName);
    await fill(person, server, project.id);
    person.project = project.id;
    await server.stop('SIGTERM');
  }
  await i.start();
  await until(i.leading, 'i to lead');
  await j.start();
  const ids = [people.i.project, people.j.project];
  const both = () => [i, j].every((server) => ids.every((id) => existsSync(join(server.data, 'projects', id, 'project.json'))));
  await until(both, 'both to have both projects');
  await wait(1500);

  // The same username: the one from the second server is renamed, and logs in with the same password.
  assert.equal((await people.i.login(i)).status, 200);
  assert.deepEqual(await people.i.names(i), ['From i']);
  const renamed = await people.j.login(i, 'ana.j');
  assert.deepEqual([renamed.status, renamed.user.admin], [200, false]);
  assert.deepEqual(await people.j.names(i), ['From j']);

  // Something deleted on purpose stays deleted, but its files are not removed from the standby.
  assert.equal((await people.i.call(i, 'DELETE', `/api/projects/${people.i.project}`)).status, 200);
  await wait(1500);
  assert.equal(existsSync(join(i.data, 'projects', people.i.project)), false);
  assert.equal(existsSync(join(j.data, 'projects', people.i.project, 'project.json')), true);
  await i.stop();
  await until(j.leading, 'j to take over');
  assert.equal((await people.i.login(j)).status, 200);
  assert.deepEqual(await people.i.names(j), []);
  assert.equal((await people.j.login(j, 'ana.j')).status, 200);
  assert.deepEqual(await people.j.names(j), ['From j']);
  await i.start();
  await until(i.leading, 'i to lead again');
  await wait(1000);
  await people.i.login(i);
  assert.deepEqual(await people.i.names(i), []);
  await i.stop();
  await j.stop();
});

/** Stands in for arduino-cli: what is "installed" is a small file in the compiler's folder. */
const fakeCli = `#!${process.execPath}
const fs = require('node:fs');
const file = process.env.HOME + '/fake.json';
let has; try { has = JSON.parse(fs.readFileSync(file)); } catch { has = { cores: [], libraries: [] }; }
const [group, verb, name] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
if (verb === 'install') { has[group === 'core' ? 'cores' : 'libraries'].push(name); fs.writeFileSync(file, JSON.stringify(has)); }
else if (group === 'core' && verb === 'list') console.log(JSON.stringify({ platforms: has.cores.map((id) => ({ id })) }));
else if (group === 'lib' && verb === 'list') console.log(JSON.stringify({ installed_libraries: has.libraries.map((name) => ({ library: { name, version: '1.0.0' } })) }));
else if (group === 'lib' && verb === 'search') console.log(JSON.stringify({ libraries: ['Servo', 'DHT'].map((name) => ({ name, latest: { version: '1.0.0' } })) }));
else console.log('{}');
`;

test('installed boards and libraries: each server downloads what it lacks and removes nothing', async () => {
  const cli = join(mkdtempSync(join(tmpdir(), 'fake-cli-')), 'arduino-cli');
  writeFileSync(cli, fakeCli, { mode: 0o755 });
  const env = { ARDUINO_CLI: cli, SYNC_INSTALLED_MS: '300' };
  const k = node('k', basePort + 10, 'migrate', [['l', basePort + 11]], env);
  const l = node('l', basePort + 11, 'migrate', [['k', basePort + 10]], env);
  const have = (server) => JSON.parse(readFileSync(join(server.data, 'arduino', 'fake.json'), 'utf8'));
  for (const [server, content] of [[k, { cores: ['arduino:avr'], libraries: ['Servo'] }], [l, { cores: ['esp32:esp32'], libraries: ['DHT'] }]]) {
    mkdirSync(join(server.data, 'arduino'), { recursive: true });
    writeFileSync(join(server.data, 'arduino', 'fake.json'), JSON.stringify(content));
  }
  await k.start();
  await l.start();
  await until(() => [k, l].every((server) => have(server).cores.length === 2 && have(server).libraries.length === 2), 'both to install what they lack');
  await wait(1000);
  for (const server of [k, l]) {
    assert.deepEqual(have(server).cores.sort(), ['arduino:avr', 'esp32:esp32']);
    assert.deepEqual(have(server).libraries.sort(), ['DHT', 'Servo']);
  }
  await k.stop();
  await l.stop();
  rmSync(join(cli, '..'), { recursive: true, force: true });
});
