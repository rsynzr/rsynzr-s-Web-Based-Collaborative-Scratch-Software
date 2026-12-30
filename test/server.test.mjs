// Starts the real server on a temporary folder and talks to it the way a browser does.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { WebSocket } from 'ws';
import { versionsToKeep } from '../server/storage.js';

const data = mkdtempSync(join(tmpdir(), 'collab-'));
const port = 20_000 + Math.floor(Math.random() * 20_000);
const base = `http://localhost:${port}`;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
let server;

async function start() {
  server = spawn(process.execPath, ['server.js'], { env: { ...process.env, NODE_ENV: 'production', PORT: port, DATA_DIR: data, ARDUINO_CLI: '', PATH: '/usr/bin:/bin' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = '';
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (chunk) => { log += chunk; });
  for (let i = 0; i < 100; i += 1) { if (await fetch(`${base}/api/health`).then((answer) => answer.ok, () => false)) return; await wait(100); }
  throw new Error(`The server did not start.\n${log}`);
}
async function stop(signal = 'SIGTERM') { const gone = new Promise((done) => { server.once('exit', done); }); server.kill(signal); await gone; }

class Person {
  constructor(name) { this.name = name; this.messages = []; }
  async call(method, path, body, headers = {}) {
    const raw = body instanceof Uint8Array;
    const answer = await fetch(base + path, { method, headers: { cookie: this.cookie || '', ...(body && !raw && { 'content-type': 'application/json' }), ...headers }, body: raw ? body : body && JSON.stringify(body) });
    this.cookie = answer.headers.getSetCookie()[0]?.split(';')[0] || this.cookie;
    const text = await answer.text();
    let value = {};
    try { value = JSON.parse(text); } catch { /* a file */ }
    return Object.assign(value, { status: answer.status });
  }
  async join() { const answer = await this.call('POST', '/api/auth/register', { username: this.name, password: 'password1234', displayName: this.name }); this.user = answer.user; return this; }
  async open(room) {
    this.socket = new WebSocket(`ws://localhost:${port}/sync?room=${room}`, { headers: { cookie: this.cookie } });
    this.socket.on('message', (raw) => this.messages.push(JSON.parse(raw)));
    this.socket.on('error', () => {});
    return this.next('welcome');
  }
  send(message) { this.socket.send(JSON.stringify(message)); }
  async next(type, test = () => true) {
    for (let i = 0; i < 100; i += 1) {
      const index = this.messages.findIndex((message) => message.type === type && test(message));
      if (index >= 0) return this.messages.splice(index, 1)[0];
      await wait(30);
    }
    throw new Error(`${this.name} never received ${type}`);
  }
}

const svg = strToU8('<svg xmlns="http://www.w3.org/2000/svg"/>');
const asset = `${createHash('md5').update(svg).digest('hex')}.svg`;
const costume = { name: 'c', dataFormat: 'svg', assetId: asset.slice(0, 32), md5ext: asset, rotationCenterX: 0, rotationCenterY: 0 };
const target = (name, isStage) => ({ isStage, name, variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, currentCostume: 0, costumes: [costume], sounds: [] });
const project = () => ({ targets: [target('Stage', true), target('Cat', false)], monitors: [], extensions: [], meta: { semver: '3.0.0' } });
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const block = (n) => ({ type: 'create', blockId: `b${n}`, ids: [`b${n}`], xml: `<block type="motion_ifonedgebounce" id="b${n}" x="${n}" y="0"/>` });
const blocksOf = async (person, room) => Object.keys((await person.call('GET', `/api/projects/${room}/project`)).project.targets[1].blocks).sort();

const [ana, bima, cici] = ['ana', 'bima', 'cici'].map((name) => new Person(name));
let room;
let revision;

before(async () => { await start(); await ana.join(); await bima.join(); await cici.join(); });
after(async () => { await stop(); rmSync(data, { recursive: true, force: true }); });

test('a new Scratch workspace gets its first project, but only with all its pictures', async () => {
  const made = await ana.call('POST', '/api/projects', { kind: 'scratch', name: ' Chase ' });
  assert.equal(made.status, 201);
  room = made.project.id;
  assert.equal(made.project.name, 'Chase');
  ({ revision } = await ana.call('GET', `/api/projects/${room}/project`));
  const early = await ana.call('POST', `/api/projects/${room}/replace`, { project: project(), revision });
  assert.deepEqual([early.status, early.missing], [422, [asset]]);
  assert.deepEqual((await ana.call('POST', `/api/projects/${room}/assets`, { names: [asset, '../x'] })).missing, [asset]);
  assert.equal((await ana.call('PUT', `/api/projects/${room}/assets/${asset}`, svg)).status, 200);
  const done = await ana.call('POST', `/api/projects/${room}/replace`, { project: project(), revision });
  assert.equal(done.status, 200);
  ({ revision } = done);
});

test('others cannot see or change a workspace until they are invited', async () => {
  for (const [method, path] of [['GET', ''], ['GET', '/project'], ['GET', '/versions'], ['GET', `/assets/${asset}`], ['DELETE', ''], ['POST', '/duplicate']]) assert.equal((await bima.call(method, `/api/projects/${room}${path}`)).status, 404, path);
  await assert.rejects(bima.open(room));
  assert.equal((await ana.call('POST', `/api/projects/${room}/invitations`, { username: 'bima', role: 'editor' })).status, 201);
  const [invitation] = (await bima.call('GET', '/api/invitations')).invitations;
  assert.equal((await cici.call('POST', `/api/invitations/${invitation.id}/accept`)).status, 404);
  assert.equal((await bima.call('POST', `/api/invitations/${invitation.id}/accept`)).status, 200);
  assert.equal((await bima.call('DELETE', `/api/projects/${room}`)).status, 403);
  assert.equal((await fetch(`${base}/api/projects`, { method: 'POST', headers: { origin: 'https://evil.example', cookie: ana.cookie } })).status, 403);
});

test('edits are numbered, stored before they are confirmed, and accepted only once', async () => {
  await Promise.all([ana.open(room), bima.open(room)]);
  ana.send({ type: 'project:edit', id: id(1), revision, key: 'Cat', event: block(1) });
  const accepted = await ana.next('project:edit-accepted');
  assert.equal(accepted.sequence, 1);
  assert.match(readFileSync(join(data, 'projects', room, 'journal.jsonl'), 'utf8'), /"b1"/);
  assert.equal((await bima.next('project:edit')).event.blockId, 'b1');
  ana.send({ type: 'project:edit', id: id(1), revision, key: 'Cat', event: block(1) });
  assert.equal((await ana.next('project:edit-accepted')).sequence, 1);
  bima.send({ type: 'project:edit', id: id(2), revision, key: 'Cat', event: { type: 'evil' } });
  assert.match((await bima.next('project:edit-rejected')).message, /could not be shared/);
  bima.send({ type: 'project:edit', id: id(3), revision: 'old', key: 'Cat', event: block(3) });
  assert.match((await bima.next('project:edit-rejected')).message, /replaced/);
});

test('someone who comes back gets only the missed edits', async () => {
  bima.send({ type: 'project:edit', id: id(4), revision, key: 'Cat', event: block(2) });
  await bima.next('project:edit-accepted');
  const missed = await ana.call('GET', `/api/projects/${room}/project?revision=${revision}&since=1`);
  assert.deepEqual([missed.project, missed.edits.map((edit) => edit.sequence)], [undefined, [2]]);
  assert.ok((await ana.call('GET', `/api/projects/${room}/project?revision=other&since=1`)).project);
});

test('a stack in someone’s hand is locked for the others', async () => {
  ana.send({ type: 'workspace:lock-request', lockId: id(50), targetId: 'sprite:Cat', revision, rootBlockId: 'b1', blockIds: ['b1'] });
  await ana.next('workspace:lock-granted');
  bima.send({ type: 'project:edit', id: id(5), revision, key: 'Cat', event: { type: 'delete', blockId: 'b1', ids: ['b1'] } });
  assert.match((await bima.next('project:edit-rejected')).message, /@ana/);
  ana.send({ type: 'workspace:lock-release', lockId: id(50) });
  await bima.next('workspace:lock-state', (message) => message.action === 'unlocked');
});

test('a crash loses nothing, not even with half a line in the journal', async () => {
  await stop('SIGKILL');
  appendFileSync(join(data, 'projects', room, 'journal.jsonl'), '{"id":"hal');
  await start();
  assert.deepEqual(await blocksOf(ana, room), ['b1', 'b2']);
  assert.match(readFileSync(join(data, 'projects', room, 'journal.jsonl'), 'utf8'), /}\n$/);
  assert.equal((await ana.call('GET', '/api/projects')).projects[0].id, room);
});

test('sprites: new, renamed while someone still uses the old name, and deleted', async () => {
  await Promise.all([ana.open(room), bima.open(room)]);
  const change = (body) => ana.call('POST', `/api/projects/${room}/target`, { revision, ...body });
  assert.equal((await change({ action: 'upsert', key: 'Dog', isNew: true, target: target('Dog', false) })).status, 200);
  assert.equal((await change({ action: 'upsert', key: 'Dog', isNew: true, target: target('Dog', false) })).status, 409);
  assert.equal((await change({ action: 'upsert', key: 'Cat', fields: ['name'], target: { ...target('Tiger', false) } })).status, 200);
  bima.send({ type: 'project:edit', id: id(6), revision, key: 'Cat', event: block(3) });
  assert.equal((await bima.next('project:edit-accepted')).key, 'Tiger');
  assert.equal((await change({ action: 'delete', key: 'Dog' })).status, 200);
  assert.equal((await change({ action: 'delete', key: '\u0000stage' })).status, 400);
  assert.deepEqual((await ana.call('GET', `/api/projects/${room}/project`)).project.targets.map((item) => item.name), ['Stage', 'Tiger']);
});

test('two people draw in one sprite at the same time', async () => {
  const change = (body) => ana.call('POST', `/api/projects/${room}/target`, { revision, action: 'upsert', key: 'Tiger', ...body });
  const one = target('Tiger', false);
  const draw = (...names) => names.map((name) => ({ ...costume, name }));
  assert.equal((await change({ fields: ['costumes'], target: { ...one, costumes: draw('c', 'ana') }, base: { costumes: draw('c') } })).status, 200);
  assert.equal((await change({ fields: ['costumes', 'currentCostume'], target: { ...one, costumes: draw('c', 'bima'), currentCostume: 1 }, base: { costumes: draw('c') } })).status, 200);
  const [, tiger] = (await ana.call('GET', `/api/projects/${room}/project`)).project.targets;
  assert.deepEqual([tiger.costumes.map(({ name }) => name), tiger.currentCostume], [['c', 'ana', 'bima'], 2]);
  assert.equal((await change({ fields: ['costumes'], target: { ...one, costumes: [null] } })).status, 400);
  assert.equal((await change({ fields: ['costumes', 'currentCostume'], target: one, base: { costumes: draw('c', 'ana', 'bima') } })).status, 200);
});

test('versions: name one, change something, go back, and go forward again', async () => {
  assert.equal((await ana.call('POST', `/api/projects/${room}/versions`, { note: 'Before the boss' })).status, 200);
  assert.equal(readFileSync(join(data, 'projects', room, 'journal.jsonl'), 'utf8'), '');
  ana.send({ type: 'project:edit', id: id(7), revision, key: 'Tiger', event: { type: 'delete', blockId: 'b1', ids: ['b1'] } });
  await ana.next('project:edit-accepted');
  const [named] = (await ana.call('GET', `/api/projects/${room}/versions`)).versions.filter((version) => version.note === 'Before the boss');
  assert.equal((await ana.call('POST', `/api/projects/${room}/restore`, { version: '../../accounts.json' })).status, 404);
  assert.equal((await ana.call('POST', `/api/projects/${room}/restore`, { version: named.id })).status, 200);
  await bima.next('project:replaced');
  assert.deepEqual(await blocksOf(ana, room), ['b1', 'b2', 'b3']);
  const before = (await ana.call('GET', `/api/projects/${room}/versions`)).versions.find((version) => version.note?.startsWith('Before an older'));
  await ana.call('POST', `/api/projects/${room}/restore`, { version: before.id });
  assert.deepEqual(await blocksOf(ana, room), ['b2', 'b3']);
  ({ revision } = await ana.call('GET', `/api/projects/${room}/project`));
});

test('values that no edit describes', async () => {
  ana.send({ type: 'project:edit', id: id(8), revision, key: 'Tiger', event: { type: 'var_create', varId: 'v', varName: 'score', varType: '', isLocal: false } });
  await ana.next('project:edit-accepted');
  await ana.call('POST', `/api/projects/${room}/extras`, { revision, values: { '\u0000stage': { v: 42, nope: 1 } }, monitors: { v: { opcode: 'data_variable', visible: true } } });
  const saved = (await ana.call('GET', `/api/projects/${room}/project`)).project;
  assert.deepEqual([saved.targets[0].variables, saved.monitors], [{ v: ['score', 42] }, [{ opcode: 'data_variable', visible: true, id: 'v' }]]);
});

test('a copy is separate, and a download holds everything', async () => {
  const copy = (await bima.call('POST', `/api/projects/${room}/duplicate`)).project;
  assert.equal(copy.role, 'owner');
  assert.deepEqual(await blocksOf(bima, copy.id), ['b2', 'b3']);
  const file = await fetch(`${base}/api/projects/${copy.id}/file`, { headers: { cookie: bima.cookie } });
  assert.deepEqual(Object.keys(unzipSync(new Uint8Array(await file.arrayBuffer()))).sort(), [asset, 'project.json']);
  assert.equal((await bima.call('DELETE', `/api/projects/${copy.id}`)).status, 200);
  assert.equal(existsSync(join(data, 'projects', copy.id)), false);
  assert.ok(existsSync(join(data, 'projects', room, 'assets', asset)));
});

test('viewers can look, and members can leave', async () => {
  assert.equal((await ana.call('PATCH', `/api/projects/${room}/members/${bima.user.id}`, { role: 'viewer' })).status, 200);
  bima.send({ type: 'project:edit', id: id(9), revision, key: 'Tiger', event: block(9) });
  assert.match((await bima.next('project:edit-rejected')).message, /not change/);
  for (const [method, path] of [['POST', 'versions'], ['POST', 'replace'], ['POST', 'target'], ['POST', 'extras'], ['PUT', `assets/${asset}`]]) assert.equal((await bima.call(method, `/api/projects/${room}/${path}`, { revision })).status, 403, path);
  assert.equal((await bima.call('DELETE', `/api/projects/${room}/members/${bima.user.id}`)).status, 200);
  assert.equal((await bima.call('GET', `/api/projects/${room}`)).status, 404);
});

test('Arduino workspaces keep edits until a browser sends the finished program', async () => {
  const { project: made } = await ana.call('POST', '/api/projects', { kind: 'arduino', name: 'Lamp', board: 'esp32c3', state: { blocks: { blocks: [] } } });
  assert.equal((await ana.call('POST', '/api/projects', { kind: 'arduino', board: 'x y' })).status, 400);
  ana.socket.close();
  ana.messages.length = 0;
  const { document } = await ana.open(made.id);
  assert.deepEqual([document.board, document.fresh, document.sequence], ['esp32c3', true, 0]);
  ana.send({ type: 'arduino:op', id: id(20), revision: document.revision, events: [{ type: 'create', blockId: 'x' }] });
  assert.equal((await ana.next('arduino:op')).sequence, 1);
  await ana.next('arduino:stored');
  const save = (sequence) => ana.call('POST', `/api/projects/${made.id}/versions`, { revision: document.revision, sequence, project: { blocks: { blocks: [{ type: 'event_start', id: 'x' }] } }, code: 'void setup(){}', digest: 'd' });
  assert.equal((await save(5)).status, 409);
  assert.equal((await save(1)).status, 200);
  assert.equal((await ana.next('project:saved')).digest, 'd');
  await stop();
  await start();
  ana.messages.length = 0;
  const again = (await ana.open(made.id)).document;
  assert.deepEqual([again.sequence, again.ops, again.state.blocks.blocks[0].id, again.fresh], [1, [], 'x', false]);
  assert.equal((await ana.call('POST', '/api/arduino/compile', { projectId: made.id, board: 'uno', code: 'void setup(){} void loop(){}' })).status, 503);
  assert.equal((await cici.call('POST', '/api/arduino/compile', { projectId: made.id, board: 'uno', code: 'x' })).status, 404);
  assert.equal((await bima.call('POST', '/api/arduino/cores', { core: 'esp32:esp32' })).status, 403);
});

test('assignments receive the project as a file', async () => {
  const [teacher, student] = ['guru', 'murid'].map((name) => new Person(name));
  await teacher.call('POST', '/api/auth/register', { username: 'guru', password: 'password1234', type: 'teacher' });
  await student.join();
  await teacher.call('POST', '/api/school/classes', { name: '7B' });
  const [group] = (await teacher.call('GET', '/api/school')).classes;
  await student.call('POST', '/api/school/join', { code: group.code });
  await teacher.call('POST', '/api/school/assignments', { classId: group.id, title: 'Lamp' });
  const [task] = (await student.call('GET', '/api/school')).myClass.assignments;
  const { project: made } = await student.call('POST', '/api/projects', { kind: 'arduino', name: 'My lamp', state: { blocks: { blocks: [] } } });
  assert.equal((await student.call('POST', '/api/school/submit', { assignmentId: task.id, projectId: made.id })).status, 200);
  const path = `/api/school/submission?assignment=${task.id}&student=${(await student.call('GET', '/api/auth/me')).user.id}`;
  const file = await fetch(base + path, { headers: { cookie: teacher.cookie } });
  assert.ok(unzipSync(new Uint8Array(await file.arrayBuffer()))['blocks.json']);
  assert.equal((await ana.call('GET', path)).status, 404);
});

test('projects of the first version are moved, with the edits that were still in the journal', async () => {
  await stop();
  const old = 'a'.repeat(24);
  const sb3 = id(77);
  const content = project();
  content.targets[1].blocks = { m: { opcode: 'motion_movesteps', next: null, parent: null, inputs: { STEPS: [1, [4, '10']] }, fields: {}, shadow: false, topLevel: true, x: 0, y: 0 } };
  writeFileSync(join(data, `${old}.json`), JSON.stringify({ id: old, name: 'Old one', ownerId: ana.user.id, memberIds: [ana.user.id], projectRevision: 'r1', sb3Revision: sb3, projectDraftSequence: 3, messages: [{ id: '1', text: 'hi', userId: ana.user.id, time: 1 }] }));
  writeFileSync(join(data, `${old}-${sb3}.sb3`), zipSync({ 'project.json': strToU8(JSON.stringify(project())), [asset]: svg }));
  writeFileSync(join(data, `${old}.draft.json`), JSON.stringify({ project: content, projectRevision: 'r1', sequence: 3 }));
  writeFileSync(join(data, `${old}.draft-events.jsonl`), `${JSON.stringify({ id: id(1), sequence: 4, projectRevision: 'r1', targetIndex: 1, targetName: 'Cat', event: block(5) })}\n`);
  await start();
  assert.deepEqual(await blocksOf(ana, old), ['b5', 'm', 'm.STEPS']);
  assert.equal((await ana.call('GET', `/api/projects/${old}`)).project.name, 'Old one');
  assert.equal(existsSync(join(data, `${old}.json`)), false);
  assert.ok(existsSync(join(data, 'old-format', `${old}.json`)));
  assert.ok(readdirSync(data).every((name) => !/\.tmp$/.test(name)));
});

test('old versions thin out, named ones and the newest stay', () => {
  const now = Date.now();
  const minute = 60_000;
  const versions = Array.from({ length: 3000 }, (_, i) => ({ at: now - (3000 - i) * 7 * minute, file: String(i), ...(i === 5 && { note: 'First level' }) }));
  const kept = versionsToKeep(versions, now);
  assert.ok(kept.length <= 40);
  assert.equal(kept.at(-1).file, '2999');
  assert.ok(kept.some((version) => version.note === 'First level'));
  assert.ok(kept.every((version, i) => !i || version.at > kept[i - 1].at));
  assert.ok(kept.filter((version) => now - version.at < 24 * 60 * minute).length > 15);
});
