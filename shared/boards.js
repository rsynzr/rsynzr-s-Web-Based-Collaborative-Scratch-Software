// Every supported board, for the browser editor and for the compile service.
// Names and pins come from the official Arduino cores: see scripts/update-boards.mjs.
import catalog from './board-catalog.json' with { type: 'json' };

/** "D0-3,A1" becomes D0 D1 D2 D3 A1. */
function expand(text) {
  return (text || '').split(',').filter(Boolean).flatMap((part) => {
    const [, letter, from, to = from] = /^([A-Z]*)(\d+)(?:-(\d+))?$/.exec(part);
    return Array.from({ length: to - from + 1 }, (_, i) => `${letter}${Number(from) + i}`);
  });
}
const AVR = { family: 'avr', core: 'arduino:avr', digital: '0-13,A0-5', analog: 'A0-5', pwm: '3,5,6,9-11', interrupt: '2,3', wire: 'A4,A5', led: true };
const ESP32 = { family: 'esp32', core: 'esp32:esp32', wifi: true };
const NEW = { digital: '0-13,A0-5', analog: 'A0-5', pwm: '3,5,6,9-11', led: true };

// `digital` leaves out pins that a board needs for its own flash memory, USB or start-up.
// `first` are the analog pins that keep working while Wi-Fi is on. `inputOnly` pins cannot switch anything.
const CHIPS = {
  atmega328p: { ...AVR, simulate: true, page: 128, label: 'ATmega328P' },
  atmega168: { ...AVR, page: 128, label: 'ATmega168' },
  atmega2560: { ...AVR, digital: '0-53,A0-15', analog: 'A0-15', pwm: '2-13,44-46', interrupt: '2,3,18-21', wire: '20,21', page: 256, label: 'ATmega2560' },
  atmega1280: { ...AVR, digital: '0-53,A0-15', analog: 'A0-15', pwm: '2-13,44-46', interrupt: '2,3,18-21', wire: '20,21', page: 256, label: 'ATmega1280' },
  atmega32u4: { ...AVR, digital: '0-13,A0-5', pwm: '3,5,6,9-11,13', interrupt: '0-3,7', wire: '2,3', page: 128, label: 'ATmega32U4' },
  atmega4809: { ...NEW, family: 'megaavr', core: 'arduino:megaavr', wire: 'A4,A5', label: 'ATmega4809' },
  attiny85: { family: 'attiny', core: 'ATTinyCore:avr', digital: '0-5', analog: 'A1-3', pwm: '0,1,4', interrupt: '2', wire: '0,2', ledPin: '1', label: 'ATtiny85' },
  esp32: { ...ESP32, digital: '0,2,4,5,12-19,21-23,25-27,32-36,39', first: '32-36,39', inputOnly: '34-36,39', ledPin: '2', touch: true, label: 'ESP32' },
  esp32s2: { ...ESP32, digital: '1-18,21,33-42', first: '1-10', ledPin: '18', touch: true, label: 'ESP32-S2' },
  esp32s3: { ...ESP32, digital: '1-18,21,38-42,47,48', first: '1-10', ledPin: '48', touch: true, label: 'ESP32-S3' },
  esp32c3: { ...ESP32, digital: '0-10,20,21', first: '0-4', ledPin: '8', label: 'ESP32-C3' },
  esp32c5: { ...ESP32, digital: '0-12,15,23-28', first: '1-6', ledPin: '27', label: 'ESP32-C5' },
  esp32c6: { ...ESP32, digital: '0-11,14,15,18-23', first: '0-6', ledPin: '8', label: 'ESP32-C6' },
  esp32c61: { ...ESP32, digital: '0-9,12,13,22-29', first: '1,3-5', ledPin: '8', label: 'ESP32-C61' },
  esp32c2: { ...ESP32, digital: '0-10,18', first: '0-4', ledPin: '8', label: 'ESP32-C2' },
  esp32h2: { ...ESP32, wifi: false, digital: '0-5,8-14,22-25', first: '1-5', ledPin: '8', label: 'ESP32-H2' },
  esp32p4: { ...ESP32, digital: '0-23,26-54', first: '16-23', ledPin: '51', label: 'ESP32-P4' },
  esp32s31: { ...ESP32, digital: '0-48', first: '', ledPin: '60', label: 'ESP32-S31' },
  esp8266: { family: 'esp8266', core: 'esp8266:esp8266', wifi: true, digital: '0,2,4,5,12-16', analog: 'A0', noInterrupt: ['16', 'D0'], ledPin: '2', ledInverted: true, label: 'ESP8266' },
  rp2040: { family: 'rp2040', core: 'rp2040:rp2040', digital: '0-22,26-28', analog: 'A0-2', ledPin: '25', label: 'RP2040' },
  rp2350: { family: 'rp2040', core: 'rp2040:rp2040', digital: '0-22,26-28', analog: 'A0-2', ledPin: '25', label: 'RP2350' },
  samd21: { ...NEW, family: 'samd', core: 'arduino:samd', label: 'SAMD21' },
  ra4m1: { ...NEW, family: 'renesas', core: 'arduino:renesas_uno', wire: 'A4,A5', label: 'RA4M1' },
  nrf52840: { ...NEW, family: 'mbed', label: 'nRF52840' },
  rp2040m: { ...NEW, family: 'mbed', label: 'RP2040' },
  stm32h7: { ...NEW, family: 'mbed', label: 'STM32H747' },
  sam3x: { ...NEW, family: 'sam', core: 'arduino:sam', digital: '0-53,A0-11', analog: 'A0-11', pwm: '2-13', wire: '20,21', label: 'SAM3X8E' },
  stm32: { family: 'stm32', core: 'STMicroelectronics:stm32', digital: 'PA0-10,PA15,PB0,PB1,PB3-15,PC13-15', analog: 'PA0-7,PB0,PB1', wire: 'PB7,PB6', led: true, label: 'STM32' },
  teensy4: { ...NEW, family: 'teensy', core: 'teensy:avr', digital: '0-41', analog: 'A0-17', pwm: '0-15,18,19,22-25,28,29,33,36,37', wire: '18,19', label: 'i.MX RT1062' },
  teensy3: { ...NEW, family: 'teensy', core: 'teensy:avr', digital: '0-33', analog: 'A0-14', pwm: '3-6,9,10,20-23,25,32', wire: '18,19', label: 'Teensy boards' },
  // Any other board that the owner installed on the server.
  other: { family: 'other', digital: '0-53,A0-15', analog: 'A0-15', led: true, label: '' }
};

// The boards people ask for most, with short ids and plain names. The rest are found by searching.
const POPULAR = [
  ['uno', 'arduino:avr:uno', 'Arduino Uno'], ['nano', 'arduino:avr:nano:cpu=atmega328', 'Arduino Nano'],
  ['mega', 'arduino:avr:mega:cpu=atmega2560', 'Arduino Mega 2560'], ['leonardo', 'arduino:avr:leonardo', 'Arduino Leonardo'],
  ['micro', 'arduino:avr:micro', 'Arduino Micro / Pro Micro'], ['promini', 'arduino:avr:pro:cpu=16MHzatmega328', 'Arduino Pro Mini 5V'],
  ['unor4wifi', 'arduino:renesas_uno:unor4wifi', 'Arduino Uno R4 WiFi'], ['unor4', 'arduino:renesas_uno:minima', 'Arduino Uno R4 Minima'],
  ['nanoevery', 'arduino:megaavr:nona4809', 'Arduino Nano Every'], ['nanoesp32', 'esp32:esp32:nano_nora', 'Arduino Nano ESP32'],
  ['esp32', 'esp32:esp32:esp32', 'ESP32 Dev Module'], ['esp32devkit', 'esp32:esp32:esp32doit-devkit-v1', 'ESP32 DevKit V1 (DOIT)'],
  ['nodemcu32s', 'esp32:esp32:nodemcu-32s', 'NodeMCU-32S'], ['esp32cam', 'esp32:esp32:esp32cam', 'ESP32-CAM', { ledPin: '33', ledInverted: true }],
  ['esp32wrover', 'esp32:esp32:esp32wrover', 'ESP32 Wrover'], ['esp32s2', 'esp32:esp32:esp32s2', 'ESP32-S2'], ['esp32s3', 'esp32:esp32:esp32s3', 'ESP32-S3'],
  ['esp32c3', 'esp32:esp32:esp32c3', 'ESP32-C3'], ['c3supermini', 'esp32:esp32:makergo_c3_supermini', 'ESP32-C3 Super Mini', { ledInverted: true }],
  ['esp32c5', 'esp32:esp32:esp32c5', 'ESP32-C5'], ['esp32c6', 'esp32:esp32:esp32c6', 'ESP32-C6'], ['esp32h2', 'esp32:esp32:esp32h2', 'ESP32-H2'], ['esp32p4', 'esp32:esp32:esp32p4', 'ESP32-P4'],
  ['xiaoc3', 'esp32:esp32:XIAO_ESP32C3', 'Seeed XIAO ESP32-C3'], ['xiaos3', 'esp32:esp32:XIAO_ESP32S3', 'Seeed XIAO ESP32-S3', { ledInverted: true }], ['xiaoc6', 'esp32:esp32:XIAO_ESP32C6', 'Seeed XIAO ESP32-C6', { ledInverted: true }],
  ['nodemcu', 'esp8266:esp8266:nodemcuv2', 'NodeMCU ESP8266'], ['d1mini', 'esp8266:esp8266:d1_mini', 'Wemos D1 mini'], ['esp01', 'esp8266:esp8266:generic', 'ESP-01 / generic ESP8266'],
  ['pico', 'rp2040:rp2040:rpipico', 'Raspberry Pi Pico'], ['picow', 'rp2040:rp2040:rpipicow', 'Raspberry Pi Pico W'],
  ['pico2', 'rp2040:rp2040:rpipico2', 'Raspberry Pi Pico 2'], ['pico2w', 'rp2040:rp2040:rpipico2w', 'Raspberry Pi Pico 2 W'],
  ['bluepill', 'STMicroelectronics:stm32:GenF1:pnum=BLUEPILL_F103C8', 'STM32 Blue Pill', { ledInverted: true }], ['blackpill', 'STMicroelectronics:stm32:GenF4:pnum=BLACKPILL_F411CE', 'STM32 Black Pill', { ledInverted: true }]
];
const EXTRA = [
  { b: 'ATTinyCore:avr:attiny85micr', n: 'Digispark ATtiny85', c: 'attiny85' }, { b: 'ATTinyCore:avr:attinyx5:chip=85', n: 'ATtiny85', c: 'attiny85' },
  { b: 'teensy:avr:teensy41', n: 'Teensy 4.1', c: 'teensy4' }, { b: 'teensy:avr:teensy40', n: 'Teensy 4.0', c: 'teensy4', d: '0-39', a: 'A0-13' },
  { b: 'teensy:avr:teensy31', n: 'Teensy 3.2 / 3.1', c: 'teensy3' }, { b: 'teensy:avr:teensyLC', n: 'Teensy LC', c: 'teensy3', d: '0-26', a: 'A0-12' }
];

export const GROUPS = { esp32: 'ESP32', esp8266: 'ESP8266', avr: 'Arduino AVR', arm: 'Other Arduino', rp2040: 'Raspberry Pi', stm32: 'STM32', more: 'More' };
const groupOf = (family) => ({ avr: 'avr', megaavr: 'avr', samd: 'arm', renesas: 'arm', mbed: 'arm', sam: 'arm', attiny: 'more', teensy: 'more', other: 'more' }[family] || family);

const rows = new Map();
const byFqbn = new Map(POPULAR.map(([id, fqbn, name, about]) => [fqbn, { id, name, about }]));
for (const row of [...catalog, ...EXTRA]) {
  const known = byFqbn.get(row.b);
  const chip = { ...(CHIPS[row.c] || (row.c.startsWith('esp32') ? CHIPS.esp32c6 : CHIPS.other)), ...known?.about };
  rows.set(known?.id || row.b, { row, id: known?.id || row.b, name: known?.name || row.n, chip, popular: Boolean(known) });
}

/** For choosing a board: popular ones first, then by name. */
export const BOARD_LIST = [...POPULAR.map(([id]) => rows.get(id)), ...[...rows.values()].filter((entry) => !entry.popular)].filter(Boolean)
  .map(({ id, name, chip, popular, row }) => ({ id, name, popular, chip: chip.label || row.c, group: groupOf(chip.family), core: chip.core || row.b.split(':').slice(0, 2).join(':'), wifi: chip.wifi || Boolean(row.r) }));

function uploadFor(chip, row) {
  if (chip.family === 'avr') {
    const [protocol, speed] = row.u.split(',');
    if (protocol === 'avr109') return { protocol: 'avr109', bauds: [57600], pageSize: chip.page };
    // Many clones have the older, slower bootloader, so other speeds are tried when the first one stays silent.
    return { protocol: protocol === 'wiring' ? 'stk500v2' : 'stk500v1', bauds: [...new Set([Number(speed), ...(protocol === 'wiring' ? [] : [115200, 57600, 19200])])], pageSize: chip.page };
  }
  if (chip.family === 'esp32' || chip.family === 'esp8266') return { protocol: 'esptool', bauds: [460800], address: 0 };
  if (chip.family === 'rp2040') return { protocol: 'uf2' };
  return { protocol: 'file' };
}

const ready = new Map();
const FQBN = /^[\w-]+:[\w-]+:[\w.-]+(:[\w-]+=[\w.-]+(,[\w-]+=[\w.-]+)*)?$/;

/** Everything about one board, or null when the id is unknown. An id is a short name or an fqbn. */
export function getBoard(id) {
  if (typeof id !== 'string' || id.length > 120) return null;
  if (ready.has(id)) return ready.get(id);
  let entry = rows.get(id);
  if (!entry) {
    if (!FQBN.test(id)) return null;
    // Installed on the server, but not in the catalog: the core still tells a lot about it.
    const core = id.split(':').slice(0, 2).join(':');
    const chip = Object.values(CHIPS).find((candidate) => candidate.core === core) || CHIPS.other;
    entry = { id, name: id.split(':')[2], chip: { ...chip, core, simulate: false }, row: { b: id, u: 'arduino,115200' }, custom: true };
  }
  const { row, chip } = entry;
  const digital = expand(row.d || chip.digital);
  let analog = expand(row.a || chip.analog || chip.first);
  if (chip.first && !/^A/.test(row.a || '')) {
    const steady = expand(chip.first);
    analog = analog.filter((pin) => steady.includes(pin)).length ? analog.filter((pin) => steady.includes(pin)) : analog;
  }
  if (row.d) digital.push(...analog.filter((pin) => pin.startsWith('A') && !digital.includes(pin) && chip.family !== 'esp8266' && chip.family !== 'rp2040'));
  const inputOnly = expand(chip.inputOnly);
  const outputs = digital.filter((pin) => !inputOnly.includes(pin));
  const usable = new Set(digital);
  const pwm = chip.pwm && !row.d?.startsWith('D') ? expand(chip.pwm).filter((pin) => usable.has(pin)) : outputs;
  const wire = (row.w || chip.wire || '').split(',');
  const board = {
    id, fqbn: row.b, name: entry.name, family: chip.family, chip: chip.label, core: chip.core || row.b.split(':').slice(0, 2).join(':'), custom: Boolean(entry.custom),
    digital, output: outputs, analog, pwm, interrupt: chip.interrupt ? expand(chip.interrupt) : digital.filter((pin) => !chip.noInterrupt?.includes(pin)),
    // LED_BUILTIN when the core knows the light, a number when it does not, empty when the board has none.
    led: chip.led || row.l ? 'LED_BUILTIN' : row.d ? '' : chip.ledPin || '', ledInverted: Boolean(chip.ledInverted),
    i2c: wire.length === 2 ? `SDA ${wire[0]}, SCL ${wire[1]}` : '', wifi: Boolean(chip.wifi || row.r), touch: Boolean(chip.touch),
    simulate: Boolean(chip.simulate && !row.f), upload: uploadFor(chip, row)
  };
  ready.set(id, board);
  return board;
}

/** Pins that decide how a board starts, or that USB uses. They work, but are a poor first choice. */
const AVOID = { avr: '0,1', megaavr: '0,1', samd: '0,1', renesas: '0,1', mbed: '0,1', sam: '0,1', teensy: '0,1', esp32: '0,2,3,12,15,45,46', esp8266: '0,2,15,16,D0,D3,D4,D8', rp2040: '0,1', stm32: 'PA9-12,PB3,PB4,PA15,PC13-15' };
export const PIN_NAME = /^(LED_BUILTIN|P[A-K]\d{1,2}|[AD]?\d{1,3})$/;

/** The pin that does the job of `wanted` on this board: the same one when it exists, otherwise a sensible other one. */
export function suggestPin(board, kind, wanted, taken = new Set()) {
  const pins = board[kind] || board.digital;
  if (wanted === 'LED_BUILTIN' ? board.led : pins.includes(wanted)) return wanted;
  if (pins.includes(`D${wanted}`) && !taken.has(`D${wanted}`)) return `D${wanted}`;
  if (wanted === '13' && kind === 'output' && board.led) return 'LED_BUILTIN';
  const avoid = new Set(expand(AVOID[board.family]));
  const wire = board.i2c.match(/\w+(?=,|$)/g) || [];
  const calm = kind === 'analog' ? pins : [...pins.filter((pin) => !avoid.has(pin) && !wire.includes(pin)), ...pins.filter((pin) => avoid.has(pin) || wire.includes(pin))];
  const free = calm.filter((pin) => !taken.has(pin));
  const list = free.length ? free : calm;
  return list[(Number(wanted.replace(/\D/g, '')) || 0) % list.length] || '0';
}

export const DEFAULT_BOARD = 'uno';
export const isBoard = (id) => Boolean(getBoard(id));

const ESP32_URL = 'https://espressif.github.io/arduino-esp32/package_esp32_index.json';
// Installed by `npm run arduino:setup`. `short` is the name used with --boards.
export const CORES = {
  'arduino:avr': { short: 'avr', label: 'Arduino Uno, Nano, Mega and Leonardo', megabytes: 250 },
  'esp8266:esp8266': { short: 'esp8266', label: 'all ESP8266 boards', megabytes: 700, url: 'https://arduino.esp8266.com/stable/package_esp8266com_index.json' },
  'esp32:esp32': { short: 'esp32', label: 'all ESP32 boards', megabytes: 6000, url: ESP32_URL },
  'rp2040:rp2040': { short: 'rp2040', label: 'Raspberry Pi Pico boards', megabytes: 2500, url: 'https://github.com/earlephilhower/arduino-pico/releases/download/global/package_rp2040_index.json' },
  'arduino:renesas_uno': { short: 'renesas', label: 'Arduino Uno R4 boards', megabytes: 700 },
  'arduino:megaavr': { short: 'megaavr', label: 'Arduino Nano Every and Uno WiFi Rev2', megabytes: 250 },
  'arduino:samd': { short: 'samd', label: 'Arduino Zero, MKR and Nano 33 IoT', megabytes: 500 },
  'arduino:mbed_nano': { short: 'mbed', label: 'Arduino Nano 33 BLE and RP2040 Connect', megabytes: 1500 },
  'arduino:sam': { short: 'sam', label: 'Arduino Due', megabytes: 500 },
  'STMicroelectronics:stm32': { short: 'stm32', label: 'STM32 boards', megabytes: 3500, url: 'https://github.com/stm32duino/BoardManagerFiles/raw/main/package_stmicroelectronics_index.json' },
  'teensy:avr': { short: 'teensy', label: 'Teensy boards', megabytes: 800, url: 'https://www.pjrc.com/teensy/package_teensy_index.json' },
  'ATTinyCore:avr': { short: 'attiny', label: 'ATtiny and Digispark boards', megabytes: 300, url: 'http://drazzy.com/package_drazzy.com_index.json' }
};
export const DEFAULT_CORES = ['avr', 'esp8266', 'esp32'];

export const LIBRARIES = [
  'Servo', 'ESP32Servo', 'Stepper', 'LiquidCrystal', 'LiquidCrystal I2C', 'Adafruit GFX Library', 'Adafruit SSD1306', 'Adafruit BusIO',
  'Adafruit NeoPixel', 'Adafruit Unified Sensor', 'DHT sensor library', 'Adafruit BMP280 Library', 'OneWire', 'DallasTemperature',
  'IRremote', 'TM1637', 'Keypad', 'MFRC522', 'RTClib', 'HX711 Arduino Library', 'MPU6050_light', 'PubSubClient', 'ArduinoJson'
];
