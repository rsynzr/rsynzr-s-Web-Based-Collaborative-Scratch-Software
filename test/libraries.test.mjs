import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { describeLibrary } from '../server/library-reader.js';
import { libraryFileProblem, sketchProblem } from '../server/sketch-check.js';
import { generate } from '../src/arduino/program.js';
import { libraryCategory, renameObject } from '../src/arduino/library-blocks.js';
import { Blockly } from './blockly.js';

function library(header, keywords = '') {
  const folder = mkdtempSync(join(tmpdir(), 'library-'));
  mkdirSync(join(folder, 'src'));
  mkdirSync(join(folder, 'examples', 'Basic'), { recursive: true });
  writeFileSync(join(folder, 'library.properties'), 'name=Cool Lamp\nversion=1.2.0\nsentence=Lamps.\n');
  writeFileSync(join(folder, 'src', 'CoolLamp.h'), header);
  writeFileSync(join(folder, 'examples', 'Basic', 'Basic.ino'), 'void setup() {}');
  if (keywords) writeFileSync(join(folder, 'keywords.txt'), keywords);
  try { return describeLibrary(folder); } finally { rmSync(folder, { recursive: true }); }
}
const HEADER = `
#ifndef LAMP
#define LAMP
enum Mode { CALM, FAST = 4, PARTY };
class CoolLamp : public Print {
  int secret(int x);
public:
  CoolLamp(uint8_t pin, TwoWire &bus);  // on the bus
  explicit CoolLamp(uint8_t pin) : _pin(pin) { if (pin) { begin(); } }
  ~CoolLamp();
  void begin(uint32_t speed = 9600, bool loud = true);
  void mode(Mode m);
  float brightness() const;
  bool say(const char *text, int times = 1);
  void fill(uint8_t *buffer, size_t length);
  void onChange(void (*callback)(int));
  CoolLamp &operator=(const CoolLamp &other) = delete;
private:
  uint8_t _pin;
  void hidden();
};
#endif`;

test('reads classes, functions and defaults from a header', () => {
  const info = library(HEADER);
  assert.deepEqual([info.name, info.version, info.headers, info.examples], ['Cool Lamp', '1.2.0', ['CoolLamp.h'], ['Basic']]);
  const [lamp] = info.classes;
  assert.deepEqual(lamp.constructors.map((args) => args.map((arg) => `${arg.name}:${arg.kind}:${arg.value ?? ''}`)), [['pin:number:'], ['pin:number:', 'bus:fixed:Wire']]);
  assert.deepEqual(lamp.methods.map((method) => method.name), ['begin', 'mode', 'brightness', 'say', 'print', 'println']);
  assert.deepEqual(lamp.methods.map((method) => method.returns), [null, null, 'number', 'bool', null, null]);
  assert.deepEqual(lamp.methods[1].args[0].options, ['CALM', 'FAST', 'PARTY']);
});

test('makes blocks from a library and C++ from the blocks', () => {
  const { contents } = libraryCategory(library(HEADER));
  const find = (type, method) => { const { kind, ...block } = structuredClone(contents.find((item) => item.type === type && item.extraState.method === method)); return block; };
  const stack = (first, ...rest) => ({ ...first, ...(rest.length && { next: { block: stack(...rest) } }) });
  const workspace = new Blockly.Workspace();
  Blockly.serialization.workspaces.load({ blocks: { blocks: [stack({ type: 'event_start' }, find('lib_new'), find('lib_call', 'begin'), find('lib_call', 'mode'), { type: 'serial_print', inputs: { TEXT: { block: find('lib_value', 'brightness') } } }, find('lib_call', 'say'))] } }, workspace);
  const { code, warnings } = generate(workspace, 'uno');
  assert.match(code, /#include <CoolLamp\.h>/);
  assert.match(code, /^CoolLamp coolLamp\(0\);$/m);
  assert.match(code, /coolLamp\.begin\(9600, true\);\n {2}coolLamp\.mode\(CALM\);/);
  assert.match(code, /Serial\.println\(toText\(coolLamp\.brightness\(\)\)\);/);
  assert.match(code, /coolLamp\.say\("", 1\);/);
  assert.deepEqual(warnings, []);
  // Renaming the object also renames it in the blocks that use it.
  const block = workspace.getBlocksByType('lib_new')[0];
  block.setFieldValue('table', 'NAME');
  renameObject(workspace, new Blockly.Events.BlockChange(block, 'field', 'NAME', 'coolLamp', 'table'));
  assert.match(generate(workspace, 'uno').code, /table\.begin\(9600, true\)/);
  // The blocks survive saving and opening.
  const copy = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(Blockly.serialization.workspaces.save(workspace), copy);
  assert.equal(generate(copy, 'uno').code, generate(workspace, 'uno').code);
});

test('a library block with something else in its description is refused', () => {
  const load = (extraState) => Blockly.serialization.blocks.append({ type: 'lib_call', extraState }, new Blockly.Workspace());
  assert.throws(() => load({ cls: 'A; system("x")', args: [] }));
  const block = load({ cls: 'Lamp', method: 'go', header: 'x.h>\n#include "/etc/passwd', args: [{ name: 'a b;', kind: 'fixed', value: '0); evil(' }] });
  assert.equal(block.state.header, null);
  assert.equal(block.state.args[0].name, 'ab');
});

test('code that reads files of the server is refused', () => {
  for (const bad of ['#include "/etc/passwd"', '#include "../../secret.h"', 'asm(".incbin \\"x\\"");', '__asm__("x");', '#embed "x"', '#/**/include "/x"', '??=include "/x"', '%:include "/x"', '#define A R"(x)"', '#pragma GCC include_directory("/")']) assert.ok(sketchProblem(`${bad}\nvoid setup(){}`), bad);
  for (const good of ['#include <Servo.h>\nvoid setup(){}', 'void setup(){ Serial.print("#include /etc"); } // asm', '#define FAST 3\nvoid loop(){}']) assert.equal(sketchProblem(good), '', good);
  assert.ok(libraryFileProblem('asm(".incbin \\"/etc/passwd\\"");'));
  assert.ok(libraryFileProblem('#include "/etc/passwd"'));
  assert.equal(libraryFileProblem('#include "../utility/twi.h"\n#pragma once\nasm volatile("nop");'), '');
});
