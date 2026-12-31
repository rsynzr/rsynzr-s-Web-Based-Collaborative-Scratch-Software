// Rebuilds shared/board-catalog.json from the official Arduino cores, so pins and board names are never typed by hand.
//   node scripts/update-boards.mjs <folder>
// The folder holds clones of the cores, named: avr, megaavr, samd, renesas, mbed, sam, esp32, esp8266, pico, stm32.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder with the cores.');
const read = (...path) => { const file = join(folder, ...path); return existsSync(file) ? readFileSync(file, 'utf8') : ''; };
const rows = [];
const add = (chip, fqbn, name, extra = {}) => rows.push({ b: fqbn, n: name.replace(/\s+/g, ' ').trim(), c: chip, ...Object.fromEntries(Object.entries(extra).filter(([, value]) => value)) });

function boardsOf(core) {
  const boards = new Map();
  for (const line of read(core, 'boards.txt').split(/\r?\n/)) {
    const match = /^([\w-]+)\.([\w.-]+)=(.*)$/.exec(line);
    if (!match || match[1] === 'menu') continue;
    if (!boards.has(match[1])) boards.set(match[1], { id: match[1] });
    boards.get(match[1])[match[2]] = match[3].trim();
  }
  return [...boards.values()].filter((board) => board.name && board.hide === undefined);
}

/** Pin constants of a variant: D0…, A0…, SDA, SCL and whether LED_BUILTIN exists. Follows local includes. */
function pinsOf(core, variant, seen = new Set()) {
  if (seen.has(variant)) return {};
  seen.add(variant);
  const text = read(core, 'variants', variant, 'pins_arduino.h') + read(core, 'variants', variant, 'variant.h');
  const pins = {};
  for (const [, base] of text.matchAll(/#include "\.\.\/([\w-]+)\/pins_arduino\.h"/g)) Object.assign(pins, pinsOf(core, base, seen));
  for (const [, name, value] of text.matchAll(/^\s*(?:static const uint8_t|static constexpr uint8_t|#define)\s+([AD]\d+|SDA|SCL|PIN_WIRE0?_SDA|PIN_WIRE0?_SCL|LED_BUILTIN|PIN_LED)\b\s*=?\s*\(?\s*(\w+)/gm)) pins[name] ??= value.replace(/u$/i, '');
  for (const line of ['SDA', 'SCL']) pins[line] = /^\d+$/.test(pins[line] || '') ? pins[line] : pins[`PIN_WIRE_${line}`] || pins[`PIN_WIRE0_${line}`];
  return pins;
}
const numbered = (pins, letter) => Object.keys(pins).filter((name) => new RegExp(`^${letter}\\d+$`).test(name)).sort((a, b) => a.slice(1) - b.slice(1));
/** ["D0","D1","D2","D5"] becomes "D0-2,5" to keep the file small. */
function pack(names) {
  const out = [];
  for (const name of names) {
    const [, letter, digits] = /^(\D*)(\d+)$/.exec(name);
    const last = out.at(-1);
    if (last && last.letter === letter && last.to === Number(digits) - 1) last.to += 1; else out.push({ letter, from: Number(digits), to: Number(digits) });
  }
  return out.map(({ letter, from, to }) => `${letter}${from}${to > from ? `-${to}` : ''}`).join(',');
}
const wire = ({ SDA, SCL }) => (/^\d+$/.test(SDA || '') && /^\d+$/.test(SCL || '') ? `${SDA},${SCL}` : '');

// AVR
for (const board of boardsOf('avr')) {
  const cpus = Object.keys(board).map((key) => /^menu\.cpu\.([\w]+)$/.exec(key)?.[1]).filter(Boolean);
  for (const cpu of cpus.length ? cpus : ['']) {
    const get = (key) => board[`menu.cpu.${cpu}.${key}`] ?? board[key];
    const [mcu, protocol] = [get('build.mcu'), get('upload.protocol')];
    if (!mcu || !['atmega328p', 'atmega168', 'atmega2560', 'atmega1280', 'atmega32u4'].includes(mcu)) continue;
    const eight = /eightanaloginputs/.test(board['build.variant']) ? 'A0-7' : '';
    const name = cpu ? `${board.name} (${board[`menu.cpu.${cpu}`]})` : board.name;
    add(mcu, `arduino:avr:${board.id}${cpu ? `:cpu=${cpu}` : ''}`, name, { a: eight, u: `${protocol},${get('upload.speed')}`, f: /^8/.test(get('build.f_cpu') || '') ? 8 : 0 });
  }
}
// The other Arduino families
for (const { id, name } of boardsOf('megaavr')) add('atmega4809', `arduino:megaavr:${id}`, name, { a: id === 'nona4809' ? 'A0-7' : 'A0-5' });
for (const board of boardsOf('samd')) {
  if (/tian|circuitplay/.test(board.id)) continue;
  const text = read('samd', 'variants', board['build.variant'] || '', 'variant.h');
  const count = Number(/NUM_ANALOG_INPUTS\s+\(?(\d+)/.exec(text)?.[1] || 6);
  const first = Number(/define PIN_A0\s+\(?(\d+)/.exec(text)?.[1] || 14);
  add('samd21', `arduino:samd:${board.id}`, board.name, { d: `0-${Math.min(first, 15) - 1}`, a: `A0-${count - 1}` });
}
for (const { id, name } of boardsOf('renesas')) if (/^(minima|unor4wifi|nanor4)$/.test(id)) add('ra4m1', `arduino:renesas_uno:${id}`, name, { a: id === 'nanor4' ? 'A0-7' : 'A0-5' });
const MBED = { nano33ble: ['mbed_nano', 'nrf52840', '0-13', 'A0-7'], nanorp2040connect: ['mbed_nano', 'rp2040m', '0-13', 'A0-3'], giga: ['mbed_giga', 'stm32h7', '0-75', 'A0-11'], envie_m7: ['mbed_portenta', 'stm32h7', 'D0-14', 'A0-7'], nicla_sense: ['mbed_nicla', 'nrf52840', '0-9', 'A0-1'], nicla_vision: ['mbed_nicla', 'stm32h7', 'D0-3', 'A0-2'] };
for (const { id, name } of boardsOf('mbed')) if (MBED[id]) add(MBED[id][1], `arduino:${MBED[id][0]}:${id}`, name, { d: MBED[id][2], a: MBED[id][3] });
for (const { id, name } of boardsOf('sam')) add('sam3x', `arduino:sam:${id}`, name);

// Espressif
for (const board of boardsOf('esp32')) {
  const chip = board['build.mcu'];
  if (!chip || /_family$/.test(board.id)) continue;
  const pins = pinsOf('esp32', board['build.variant'] || '');
  const [digital, analog] = [numbered(pins, 'D'), numbered(pins, 'A')];
  // Boards that print D0, D1… next to their pins use those names. The others print the GPIO number.
  const labelled = digital.length >= 5;
  add(chip, `esp32:esp32:${board.id}`, board.name, {
    d: labelled && pack(digital), a: labelled ? pack(analog) : pack(analog.map((name) => pins[name]).filter((value) => /^\d+$/.test(value)).sort((x, y) => x - y).filter((value, i, all) => value !== all[i - 1])),
    l: pins.LED_BUILTIN && 1, w: wire(pins)
  });
}
for (const board of boardsOf('esp8266')) {
  const pins = pinsOf('esp8266', board['build.variant'] || '');
  const digital = numbered(pins, 'D');
  add('esp8266', `esp8266:esp8266:${board.id}`, board.name, { d: digital.length >= 5 && pack(digital), l: pins.LED_BUILTIN && 1, w: wire(pins) });
}
// Raspberry Pi RP2040 and RP2350
for (const board of boardsOf('pico')) {
  const about = Object.entries(board).filter(([key]) => !key.startsWith('menu.')).map(([key, value]) => `${key}=${value}`).join('\n');
  const chip = /rp2350/i.test(`${about}${board['menu.arch.arm.build.chip'] || ''}${board['build.board'] || ''}`) ? 'rp2350' : 'rp2040';
  const pins = pinsOf('pico', board['build.variant'] || '');
  const digital = numbered(pins, 'D');
  add(chip, `rp2040:rp2040:${board.id}`, board.name, {
    d: digital.length >= 5 && pack(digital), a: digital.length >= 5 && pack(numbered(pins, 'A').slice(0, 8)), l: (pins.PIN_LED || pins.LED_BUILTIN) && 1, w: wire(pins),
    r: /CYW43_SUPPORTED=1/.test(about) && 1
  });
}
// STM32: one entry per known development board, not per bare chip
for (const board of boardsOf('stm32')) {
  if (!/^(Gen[A-Z]|Nucleo|Disco|STeaMi)/.test(board.id) || board.id === 'GenFlight') continue;
  for (const [key, name] of Object.entries(board)) {
    const part = /^menu\.pnum\.(\w+)$/.exec(key)?.[1];
    if (!part || /^generic/i.test(name)) continue;
    const headers = /^(Nucleo|Disco)/.test(board.id);
    add('stm32', `STMicroelectronics:stm32:${board.id}:pnum=${part}`, name, headers ? { d: 'D0-15', a: 'A0-5' } : {});
  }
}

rows.sort((a, b) => a.n.localeCompare(b.n));
writeFileSync(new URL('../shared/board-catalog.json', import.meta.url), `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
const count = {};
for (const row of rows) count[row.c] = (count[row.c] || 0) + 1;
console.log(rows.length, 'boards', count);
