// Compiles block programs with a real toolchain and runs them on the simulated Uno.
// Needs arduino-cli: ARDUINO_CLI=/path/to/arduino-cli npm test
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { Blockly } from './blockly.js';
import { BLOCKS, generate } from '../src/arduino/program.js';
import { Machine } from '../src/arduino/simulator/machine.js';

const cli = process.env.ARDUINO_CLI;
const options = { skip: cli ? false : 'ARDUINO_CLI is not set' };
const number = (value) => ({ shadow: { type: 'number', fields: { NUM: value } } });
const words = (value) => ({ shadow: { type: 'words', fields: { TEXT: value } } });

/** Fills in toolbox defaults: b('pin_write', { inputs }, next…) */
function b(type, { fields, inputs } = {}) {
  return { type, ...(fields && { fields }), inputs: { ...structuredClone(BLOCKS[type].shadows || {}), ...inputs } };
}
const stack = (first, ...rest) => ({ ...first, ...(rest.length && { next: { block: stack(...rest) } }) });

function build(...stacks) {
  const workspace = new Blockly.Workspace();
  Blockly.serialization.workspaces.load({ blocks: { blocks: stacks } }, workspace);
  const { code, parts, warnings } = generate(workspace, 'uno');
  const folder = mkdtempSync(join(tmpdir(), 'blocks-'));
  mkdirSync(join(folder, 'sketch'));
  writeFileSync(join(folder, 'sketch', 'sketch.ino'), code);
  const run = spawnSync(cli, ['compile', '--fqbn', 'arduino:avr:uno', '--build-path', join(folder, 'b'), '--output-dir', join(folder, 'o'), join(folder, 'sketch')], { encoding: 'utf8' });
  assert.equal(run.status, 0, `${run.stderr}\n${code}`);
  const machine = new Machine(readFileSync(join(folder, 'o', 'sketch.ino.hex'), 'utf8'), parts);
  return { machine, code, warnings, part: (type) => machine.parts.find((part) => part.spec.type === type) };
}
const forever = (...blocks) => stack(b('event_start'), b('control_forever', { inputs: { DO: { block: stack(...blocks) } } }));

test('blink turns the LED on and off', options, () => {
  const { machine } = build(forever(b('led_set', { fields: { STATE: 'HIGH' } }), b('control_wait', { inputs: { N: number(0.5) } }), b('led_set', { fields: { STATE: 'LOW' } }), b('control_wait', { inputs: { N: number(0.5) } })));
  const changes = [];
  machine.watch(13, (level) => changes.push([level, Math.round(machine.seconds * 10) / 10]));
  machine.run(2200);
  assert.deepEqual(changes, [[1, 0], [0, 0.5], [1, 1], [0, 1.5], [1, 2]]);
});

test('serial, numbers, text and lists', options, () => {
  const print = (block) => b('serial_print', { inputs: { TEXT: { ...words(''), block } } });
  const { machine } = build(stack(
    b('event_start'),
    print(b('op_divide', { inputs: { A: number(1), B: number(2) } })),
    print(b('op_multiply', { inputs: { A: number(300), B: number(300) } })),
    print(b('op_mod', { inputs: { A: number(10), B: number(3) } })),
    print(b('op_map')),
    print(b('str_join', { inputs: { A: words('a"b '), B: { ...words(''), block: b('op_add', { inputs: { A: number(2), B: number(3) } }) } } })),
    print(b('str_letter', { inputs: { N: number(2) } })),
    print(b('json_get', { inputs: { KEY: words('main.temp'), JSON: words('{"main":{"temp":29.5}}') } })),
    b('memory_save', { inputs: { VALUE: number(12.5), N: number(3) } }),
    print(b('memory_load', { inputs: { N: number(3) } })),
    print(b('op_lt', { inputs: { A: number(3), B: number(5) } })) // a yes/no answer prints as a word
  ), stack(b('event_serial'), b('serial_print', { inputs: { TEXT: { ...words(''), block: b('str_join', { inputs: { A: words('got '), B: { ...words(''), block: b('event_message') } } }) } } })));
  machine.run(300);
  assert.equal(machine.takeOutput(), '0.50\r\n90000\r\n1\r\n50.05\r\na"b 5\r\np\r\n29.5\r\n12.50\r\ntrue\r\n');
  machine.sendSerial('hello\n');
  machine.run(300);
  assert.equal(machine.takeOutput(), 'got hello\r\n');
});

test('several timers run side by side', options, () => {
  const { machine } = build(
    stack(b('event_every', { inputs: { N: number(100) }, fields: { UNIT: '1' } }), b('pin_toggle')),
    stack(b('event_every', { inputs: { N: number(250) }, fields: { UNIT: '1' } }), b('pin_toggle', { inputs: { PIN: { shadow: { type: 'pin_digital', fields: { PIN: '12' } } } } }))
  );
  const count = { 12: 0, 13: 0 };
  for (const pin of [12, 13]) machine.watch(pin, () => { count[pin] += 1; });
  machine.run(1010);
  assert.deepEqual(count, { 12: 4, 13: 10 });
});

test('button event runs once per press', options, () => {
  const { machine, part } = build(stack(b('event_button'), b('serial_print', { inputs: { TEXT: words('pressed') } })));
  machine.run(100);
  assert.equal(machine.takeOutput(), '');
  part('button').set(true);
  machine.run(200);
  part('button').set(false);
  machine.run(200);
  part('button').set(true);
  machine.run(200);
  assert.equal(machine.takeOutput(), 'pressed\r\npressed\r\n');
});

test('servo, distance sensor, light sensor and PWM', options, () => {
  const { machine, part } = build(forever(
    b('servo_write', { fields: { PIN: '9' }, inputs: { ANGLE: { ...number(0), block: b('ultrasonic', { fields: { TRIG: '7', ECHO: '8' } }) } } }),
    b('pin_pwm', { inputs: { PIN: { shadow: { type: 'pin_pwmout', fields: { PIN: '5' } } }, VALUE: { ...number(0), block: b('op_divide', { inputs: { A: { ...number(0), block: b('pin_analog_read') }, B: number(4) } }) } } }),
    b('control_wait', { inputs: { N: number(0.05) } })
  ));
  part('ultrasonic').set(120);
  part('analog').set(256);
  machine.run(500);
  machine.duty();
  machine.run(100);
  assert.ok(Math.abs(part('servo').angle - 120) <= 2, `servo at ${part('servo').angle}`);
  assert.ok(Math.abs(machine.duty()[5] - 0.25) < 0.02);
});

test('DHT11 temperature and humidity', options, () => {
  const { machine, part } = build(forever(
    b('serial_print', { inputs: { TEXT: { ...words(''), block: b('dht_read') } } }),
    b('serial_print', { inputs: { TEXT: { ...words(''), block: b('dht_read', { fields: { WHAT: 'readHumidity' } }) } } }),
    b('control_wait', { inputs: { N: number(2.5) } })
  ));
  part('dht').set({ temperature: 31, humidity: 72 });
  machine.run(1500);
  assert.equal(machine.takeOutput(), '31\r\n72\r\n');
});

test('LCD, NeoPixel, 8x8 matrix, 4-digit display, buzzer', options, () => {
  const { machine, part, warnings } = build(stack(
    b('event_start'), b('neo_setup', { fields: { PIN: '6', COUNT: 5 } }), b('digits_setup', { fields: { CLK: '4', DIO: '5' } }),
    b('lcd_print', { inputs: { TEXT: words('Halo dunia'), X: number(2), Y: number(2) } }),
    b('neo_fill', { inputs: { COLOUR: { shadow: { type: 'colour_pick', fields: { COLOUR: '#1080ff' } } } } }),
    b('neo_set', { inputs: { N: number(2), COLOUR: { shadow: { type: 'colour_pick', fields: { COLOUR: '#ff0000' } } } } }),
    b('matrix_show'), b('digits_show', { inputs: { N: number(47) } }), b('sound_start', { inputs: { HZ: number(440) }, fields: { PIN: '3' } })
  ));
  machine.run(2500);
  assert.deepEqual(warnings, []);
  assert.equal(part('lcd').rows[1].join(''), ' Halo dunia     ');
  assert.equal(part('lcd').light, true);
  assert.deepEqual(part('neopixel').colours, ['#1080ff', '#ff0000', '#1080ff', '#1080ff', '#1080ff']);
  assert.deepEqual(part('matrix').rows, [0, 0b01100110, 0b01100110, 0, 0b10000001, 0b01000010, 0b00111100, 0]);
  assert.deepEqual(part('digits').segments, [0, 0, 0x66, 0x07]);
  assert.ok(Math.abs(part('buzzer').tone() - 440) < 5, `buzzer at ${part('buzzer').tone()} Hz`);
});

test('OLED shows drawn pixels', options, () => {
  const { machine, part } = build(stack(b('event_start'), b('oled_shape', { fields: { SHAPE: 'fillRect' }, inputs: { X: number(0), Y: number(0), W: number(16), H: number(8) } }), b('oled_show')));
  machine.run(1500);
  const { pixels, on } = part('oled');
  assert.equal(on, true);
  assert.deepEqual([...pixels.subarray(0, 18)], [...new Array(16).fill(255), 0, 0]);
});

test('my blocks with inputs and answers', options, () => {
  const { machine } = build(
    { type: 'procedures_defreturn', fields: { NAME: 'double it' }, extraState: { params: [{ name: 'x', id: 'x1' }] },
      inputs: { RETURN: { block: b('op_multiply', { inputs: { A: { block: { type: 'var_get', fields: { VAR: { id: 'x1' } } } }, B: number(2) } }) } } },
    stack(b('event_start'), b('serial_print', { inputs: { TEXT: { ...words(''), block: { type: 'procedures_callreturn', extraState: { name: 'double it', params: ['x'] }, inputs: { ARG0: { block: { type: 'number', fields: { NUM: 21 } } } } } } } }))
  );
  machine.run(100);
  assert.equal(machine.takeOutput(), '42\r\n');
});
