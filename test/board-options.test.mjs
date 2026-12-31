// Board settings: from "arduino-cli board details" to the compile command and the upload.
import assert from 'node:assert/strict';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createCompiler } from '../server/arduino-compiler.js';
import { handleArduinoMessage } from '../server/arduino-rooms.js';
import { readOptions, uploadWith, withOptions } from '../shared/board-options.js';
import { getBoard } from '../shared/boards.js';

const value = (v, selected) => ({ value: v, value_label: v.toUpperCase(), ...(selected && { selected }) });
const DETAILS = { fqbn: 'esp32:esp32:esp32', config_options: [
  { option: 'UploadSpeed', option_label: 'Upload Speed', values: [value('921600', true), value('115200')] },
  { option: 'FlashMode', option_label: 'Flash Mode', values: [value('qio', true), value('dio')] },
  { option: 'EraseFlash', option_label: 'Erase All Flash', values: [value('none', true), value('all')] }
] };

test('settings join the fqbn, and what a board fixes stays', () => {
  assert.equal(withOptions('esp32:esp32:esp32', {}), 'esp32:esp32:esp32');
  assert.equal(withOptions('esp32:esp32:esp32', { FlashMode: 'dio', bad: 'a b', 'x,y': '1' }), 'esp32:esp32:esp32:FlashMode=dio');
  assert.equal(withOptions('esp32:esp32:esp32', { FlashEncryption: 'on' }), 'esp32:esp32:esp32');
  assert.equal(withOptions('arduino:avr:nano:cpu=atmega328', { cpu: 'atmega168' }), 'arduino:avr:nano:cpu=atmega328');
  assert.deepEqual(readOptions({ config_options: [{ option: 'cpu', values: [value('a'), value('b')] }] }, 'arduino:avr:nano:cpu=atmega328'), []);
});

test('upload speed and erasing change how the browser uploads', () => {
  const way = getBoard('esp32').upload;
  assert.deepEqual(uploadWith(way, {}).bauds, [460800]);
  assert.deepEqual([uploadWith(way, { UploadSpeed: '115200', EraseFlash: 'all' }).bauds, uploadWith(way, { EraseFlash: 'all' }).eraseAll], [[115200], true]);
  assert.equal(uploadWith(getBoard('uno').upload, { UploadSpeed: '115200' }), getBoard('uno').upload);
});

test('the compiler lists settings and builds with them', { skip: process.platform === 'win32' }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'options-'));
  const cli = join(folder, 'arduino-cli');
  writeFileSync(cli, `#!${process.execPath}
const fs = require('node:fs'), args = process.argv.slice(2), has = (w) => args.includes(w);
const say = (v) => console.log(JSON.stringify(v));
if (has('core')) say({ platforms: [{ id: 'esp32:esp32' }] });
else if (has('details')) say(${JSON.stringify(DETAILS)});
else if (has('compile')) { fs.writeFileSync(${JSON.stringify(join(folder, 'fqbn'))}, args[args.indexOf('--fqbn') + 1]); fs.writeFileSync(args[args.indexOf('--output-dir') + 1] + '/sketch.ino.merged.bin', 'x'); }
else say({});
`);
  chmodSync(cli, 0o755);
  const compiler = createCompiler({ dataDirectory: folder, env: { PATH: process.env.PATH, ARDUINO_CLI: cli, ARDUINO_SANDBOX: 'false' }, log: { log() {}, warn() {}, error() {} } });
  try {
    await compiler.inspect();
    const { options } = await compiler.boardOptions('esp32');
    assert.deepEqual(options.map((option) => [option.key, option.default]), [['UploadSpeed', ''], ['FlashMode', 'qio'], ['EraseFlash', 'none'], ['FlashEncryption', '']]);
    assert.equal((await compiler.boardOptions('nope')).status, 400);
    const { job } = compiler.submit({ userId: 'u', projectId: 'p', board: 'esp32', options: { FlashMode: 'dio' }, code: 'void setup(){} void loop(){}' });
    let now = job;
    while (now.state !== 'done') { await new Promise((done) => { setTimeout(done, 50); }); now = compiler.job(job.id, 'u'); }
    assert.equal(now.result.ok, true, now.result.log);
    assert.equal(readFileSync(join(folder, 'fqbn'), 'utf8'), 'esp32:esp32:esp32:FlashMode=dio');
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test('settings are shared per board, and viewers cannot change them', () => {
  const room = { board: 'esp32' };
  const sent = [];
  const send = (canEdit, options) => handleArduinoMessage({ message: { type: 'arduino:board-options', board: 'esp32', options }, client: { user: { username: 'ana' } }, room, canEdit, reply: (m) => sent.push(m), broadcast: (m) => sent.push(m), saveSettings() {} });
  send(true, { FlashMode: 'dio' });
  assert.deepEqual(room.boardOptions, { esp32: { FlashMode: 'dio' } });
  send(false, { FlashMode: 'qio' });
  assert.equal(sent.at(-1).type, 'arduino:rejected');
  send(true, {});
  assert.deepEqual(room.boardOptions, {});
});
