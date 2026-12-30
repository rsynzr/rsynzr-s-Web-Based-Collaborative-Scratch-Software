// An Arduino Uno in the browser: runs the compiled program on avr8js and plays the parts that are connected to it.
import {
  AVRADC, AVREEPROM, AVRIOPort, AVRSPI, AVRTimer, AVRTWI, AVRUSART, AVRWatchdog, AVRClock, CPU, EEPROMMemoryBackend, PinState, adcConfig, avrInstruction,
  clockConfig, eepromConfig, portBConfig, portCConfig, portDConfig, spiConfig, timer0Config, timer1Config, timer2Config, twiConfig, usart0Config, watchdogConfig
} from 'avr8js';
import { parseHex } from '../flash/hex.js';

export const CLOCK = 16_000_000;
const microseconds = (count) => Math.round(count * CLOCK / 1_000_000);
export const pinIndex = (pin) => (pin === 'LED_BUILTIN' ? 13 : String(pin).startsWith('A') ? 14 + Number(String(pin).slice(1)) : Number(pin));

export class Machine {
  constructor(hex, parts = []) {
    const program = new Uint8Array(0x8000).fill(0xff);
    program.set(parseHex(hex).subarray(0, 0x8000));
    this.cpu = new CPU(new Uint16Array(program.buffer));
    const { cpu } = this;
    this.ports = [new AVRIOPort(cpu, portDConfig), new AVRIOPort(cpu, portBConfig), new AVRIOPort(cpu, portCConfig)];
    this.timers = [timer0Config, timer1Config, timer2Config].map((config) => new AVRTimer(cpu, config));
    this.usart = new AVRUSART(cpu, usart0Config, CLOCK);
    this.adc = new AVRADC(cpu, adcConfig);
    this.twi = new AVRTWI(cpu, twiConfig, CLOCK);
    this.spi = new AVRSPI(cpu, spiConfig, CLOCK);
    this.eeprom = new AVREEPROM(cpu, new EEPROMMemoryBackend(1024), eepromConfig);
    this.watchdog = new AVRWatchdog(cpu, watchdogConfig, new AVRClock(cpu, CLOCK, clockConfig));
    this.spi.onByte = () => this.spi.completeTransfer?.(255);

    this.levels = new Array(20).fill(0);
    this.driven = new Array(20).fill(null); // what a part puts on an input pin
    this.pulledUp = new Array(20).fill(false); // a resistor on the part itself
    this.listeners = Array.from({ length: 20 }, () => []);
    this.pwm = Array.from({ length: 20 }, () => ({ high: 0, since: 0 }));
    this.output = '';
    this.input = [];
    this.frameStart = 0;
    this.usart.onByteTransmit = (byte) => { this.output += String.fromCharCode(byte); };
    this.usart.onRxComplete = () => this.feedSerial();
    for (const [port, first] of [[0, 0], [1, 8], [2, 14]]) {
      this.ports[port].addListener(() => { for (let bit = 0; bit < (port === 0 ? 8 : 6); bit += 1) this.refresh(first + bit); });
    }
    this.i2c = new Map();
    this.connectI2c();
    this.parts = parts.map((part) => attach(this, part)).filter(Boolean);
    for (let pin = 0; pin < 20; pin += 1) this.refresh(pin);
  }

  port(pin) { return pin < 8 ? [this.ports[0], pin] : pin < 14 ? [this.ports[1], pin - 8] : [this.ports[2], pin - 14]; }
  state(pin) { const [port, bit] = this.port(pin); return port.pinState(bit); }

  /** Works out the voltage on a pin and tells the parts that listen to it. */
  refresh(pin) {
    const [port, bit] = this.port(pin);
    const state = port.pinState(bit);
    const output = state === PinState.Low || state === PinState.High;
    const level = output ? Number(state === PinState.High) : this.driven[pin] ?? Number(this.pulledUp[pin] || state === PinState.InputPullUp);
    if (!output) port.setPin(bit, Boolean(level));
    if (level === this.levels[pin]) return;
    this.levels[pin] = level;
    const track = this.pwm[pin];
    if (level) track.since = this.cpu.cycles;
    else track.high += this.cpu.cycles - track.since;
    for (const listener of this.listeners[pin]) listener(level, this.cpu.cycles, output);
  }

  /** Connects a voltage to an input pin: true, false, or null to let go of it. */
  drive(pin, value) {
    this.driven[pin] = value === null ? null : Number(value);
    this.refresh(pin);
  }
  watch(pin, listener) { this.listeners[pin].push(listener); }
  after(us, action) { this.cpu.addClockEvent(action, microseconds(us)); }
  /** @param {number} level from 0 to 1023 */
  setAnalog(pin, level) { this.adc.channelValues[pinIndex(pin) - 14] = level * 5 / 1023; }

  sendSerial(text) { for (const byte of new TextEncoder().encode(text)) this.input.push(byte); this.feedSerial(); }
  feedSerial() { if (this.input.length && !this.usart.rxBusy && this.usart.rxEnable) this.usart.writeByte(this.input.shift()); }

  connectI2c() {
    let device = null;
    this.twi.eventHandler = {
      start: () => this.twi.completeStart(),
      stop: () => { device?.stop?.(); device = null; this.twi.completeStop(); },
      connectToSlave: (address, write) => { device = this.i2c.get(address) || null; device?.start?.(write); this.twi.completeConnect(Boolean(device)); },
      writeByte: (value) => { device?.write(value); this.twi.completeWrite(Boolean(device)); },
      readByte: () => this.twi.completeRead(device?.read?.() ?? 255)
    };
  }

  /** Runs for a number of milliseconds of board time. Stops early when `deadline` (real time) has passed. */
  run(ms, deadline = Infinity) {
    const { cpu } = this;
    const end = cpu.cycles + ms * CLOCK / 1000;
    let guard = 0;
    while (cpu.cycles < end) {
      avrInstruction(cpu);
      cpu.tick();
      if ((guard = (guard + 1) & 16383) === 0 && performance.now() > deadline) break;
    }
    this.feedSerial();
    return cpu.cycles;
  }

  /** How much of the time each pin was on since the last call, from 0 to 1. */
  duty() {
    const now = this.cpu.cycles;
    const span = now - this.frameStart || 1;
    this.frameStart = now;
    return this.pwm.map((track, pin) => {
      let { high } = track;
      if (this.levels[pin]) high += now - track.since;
      track.high = 0;
      track.since = now;
      return Math.max(0, Math.min(1, high / span));
    });
  }

  takeOutput() { const text = this.output; this.output = ''; return text; }
  get seconds() { return this.cpu.cycles / CLOCK; }
}

// ---- Parts ----------------------------------------------------------------------------------
const BUILDERS = {
  led: (m, p) => ({ pins: [pinIndex(p.pin)] }),
  rgb: (m, p) => ({ pins: [p.r, p.g, p.b].map(pinIndex) }),
  motor: (m, p) => ({ pins: [p.en, p.a, p.b].map(pinIndex) }),
  button: (m, p) => ({ set: (pressed) => m.drive(pinIndex(p.pin), pressed ? 0 : null) }),
  switch(m, p) {
    m.drive(pinIndex(p.pin), 0);
    return { set: (on) => m.drive(pinIndex(p.pin), on ? 1 : 0) };
  },
  analog(m, p) {
    m.setAnalog(p.pin, 512);
    return { value: 512, set(level) { this.value = level; m.setAnalog(p.pin, level); } };
  },
  servo(m, p) {
    const part = { angle: null };
    let rise = 0;
    m.watch(pinIndex(p.pin), (level, cycles) => {
      if (level) { rise = cycles; return; }
      const width = (cycles - rise) / 16;
      if (width > 400 && width < 2600) part.angle = Math.max(0, Math.min(180, Math.round((width - 544) * 180 / (2400 - 544))));
    });
    return part;
  },
  buzzer(m, p) {
    const part = { frequency: 0, last: 0 };
    let rise = 0;
    m.watch(pinIndex(p.pin), (level, cycles) => {
      if (!level) return;
      const period = cycles - rise;
      rise = cycles;
      part.frequency = Math.round(CLOCK / period);
      part.last = cycles;
    });
    part.tone = () => (m.cpu.cycles - part.last < CLOCK / 20 && part.frequency >= 30 && part.frequency < 20000 ? part.frequency : 0);
    return part;
  },
  ultrasonic(m, p) {
    const [trig, echo] = [pinIndex(p.trig), pinIndex(p.echo)];
    const part = { distance: 50, set(cm) { part.distance = cm; } };
    m.drive(echo, 0);
    m.watch(trig, (level) => {
      if (level || part.busy) return;
      part.busy = true;
      m.after(250, () => {
        m.drive(echo, 1);
        m.after(part.distance >= 400 ? 38_000 : part.distance * 58, () => { m.drive(echo, 0); part.busy = false; });
      });
    });
    return part;
  },
  dht(m, p) {
    const pin = pinIndex(p.pin);
    const part = { temperature: 28, humidity: 60, set(values) { Object.assign(part, values); } };
    let fell = 0;
    m.drive(pin, null);
    m.watch(pin, (level, cycles, output) => {
      if (part.busy) return;
      if (!level) { if (output) fell = cycles; return; }
      if (!fell || cycles - fell < microseconds(800)) return;
      fell = 0;
      part.busy = true;
      const { temperature: t, humidity: h } = part;
      const tenths = Math.round(Math.abs(t) * 10);
      const bytes = p.model === 'DHT22' ? [Math.round(h * 10) >> 8, Math.round(h * 10) & 255, (tenths >> 8) | (t < 0 ? 128 : 0), tenths & 255]
        : [Math.round(h), 0, Math.floor(Math.abs(t)), Math.round((Math.abs(t) % 1) * 10) | (t < 0 ? 128 : 0)];
      bytes.push(bytes.reduce((sum, byte) => sum + byte, 0) & 255);
      let at = 30;
      const plan = (us, value) => { m.after(at, () => m.drive(pin, value)); at += us; };
      plan(80, 0);
      plan(80, 1);
      for (const byte of bytes) for (let bit = 7; bit >= 0; bit -= 1) { plan(50, 0); plan((byte >> bit) & 1 ? 70 : 26, 1); }
      plan(50, 0);
      m.after(at, () => { m.drive(pin, null); part.busy = false; });
    });
    return part;
  },
  neopixel(m, p) {
    const part = { colours: new Array(Math.min(p.count, 64)).fill('#000000') };
    let rise = 0;
    let fall = 0;
    let bits = 0;
    let count = 0;
    let index = 0;
    m.watch(pinIndex(p.pin), (level, cycles) => {
      if (level) {
        if (cycles - fall > microseconds(50)) { index = 0; bits = 0; count = 0; }
        rise = cycles;
        return;
      }
      fall = cycles;
      bits = (bits << 1) | Number(cycles - rise > 9);
      count += 1;
      if (count < 24) return;
      const [g, r, b] = [(bits >> 16) & 255, (bits >> 8) & 255, bits & 255];
      if (index < part.colours.length) part.colours[index] = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      index += 1;
      bits = 0;
      count = 0;
    });
    return part;
  },
  lcd(m, p) {
    const part = { light: false, rows: Array.from({ length: p.rows }, () => new Array(p.columns).fill(' ')), glyphs: {} };
    const memory = new Array(128).fill(32);
    const starts = [0, 64, p.columns, 64 + p.columns];
    let address = 0;
    let last = 0;
    let half = null;
    let wide = true;
    const draw = () => part.rows.forEach((row, y) => row.forEach((_, x) => { row[x] = String.fromCharCode(memory[(starts[y] + x) % 128]); }));
    const accept = (byte, data) => {
      if (data) { if (address !== null) { memory[address % 128] = byte < 32 ? 32 : byte; address += 1; } }
      else if (byte === 1) { memory.fill(32); address = 0; }
      else if ((byte & 0xfe) === 2) address = 0;
      else if (byte & 128) address = byte & 127;
      else if (byte & 64) address = null; // custom letters are not drawn
      draw();
    };
    m.i2c.set(p.address, {
      write(value) {
        part.light = Boolean(value & 8);
        if (last & 4 && !(value & 4)) {
          const nibble = last >> 4;
          const data = last & 1;
          // The display starts with 8-bit commands until it is told to use half bytes.
          if (wide) { if (nibble === 2) wide = false; }
          else if (half === null) half = nibble;
          else { accept((half << 4) | nibble, data); half = null; }
        }
        last = value;
      }
    });
    return part;
  },
  oled(m, p) {
    const part = { pixels: new Uint8Array(1024), on: false, version: 0 };
    let mode = null;
    let [column, page, firstColumn, lastColumn, firstPage, lastPage] = [0, 0, 0, 127, 0, 7];
    let queue = [];
    const wants = { 0x20: 1, 0x21: 2, 0x22: 2, 0x81: 1, 0xa8: 1, 0xd3: 1, 0xd5: 1, 0xd9: 1, 0xda: 1, 0xdb: 1, 0x8d: 1 };
    const command = (byte) => {
      queue.push(byte);
      if (queue.length <= (wants[queue[0]] || 0)) return;
      const [code, a, b] = queue;
      queue = [];
      if (code === 0x21) { firstColumn = a; lastColumn = b & 127; column = a; }
      else if (code === 0x22) { firstPage = a; lastPage = Math.min(7, b); page = a; }
      else if (code === 0xae || code === 0xaf) part.on = code === 0xaf;
    };
    m.i2c.set(p.address, {
      start() { mode = null; },
      write(byte) {
        if (mode === null) { mode = byte; return; }
        if (!(mode & 0x40)) { command(byte); return; }
        part.pixels[(page * 128 + column) % 1024] = byte;
        part.version += 1;
        column += 1;
        if (column > lastColumn) { column = firstColumn; page = page >= lastPage ? firstPage : page + 1; }
      }
    });
    return part;
  },
  matrix(m, p) {
    const part = { rows: new Array(8).fill(0), on: false };
    const [din, cs] = [pinIndex(p.din), pinIndex(p.cs)];
    let word = 0;
    m.watch(pinIndex(p.clk), (level) => { if (level) word = ((word << 1) | m.levels[din]) & 0xffff; });
    m.watch(cs, (level) => {
      if (!level) return;
      const [register, value] = [(word >> 8) & 15, word & 255];
      if (register >= 1 && register <= 8) part.rows[register - 1] = value;
      else if (register === 12) part.on = Boolean(value & 1);
    });
    return part;
  },
  digits(m, p) {
    const part = { segments: [0, 0, 0, 0], on: false };
    const [clk, dio] = [pinIndex(p.clk), pinIndex(p.dio)];
    m.pulledUp[clk] = m.pulledUp[dio] = true;
    let bytes = [];
    let bits = 0;
    let count = -1;
    m.watch(dio, (level) => {
      if (!m.levels[clk]) return;
      if (!level) { bytes = []; bits = 0; count = 0; return; }
      if (count < 0) return;
      count = -1;
      const [first, ...rest] = bytes;
      if ((first & 0xc0) === 0xc0) rest.forEach((value, i) => { const at = (first & 7) + i; if (at < 4) part.segments[at] = value; });
      else if ((first & 0xc0) === 0x80) part.on = Boolean(first & 8);
    });
    m.watch(clk, (level) => {
      if (count < 0) return;
      if (level && count < 8) { bits |= m.levels[dio] << count; count += 1; }
      else if (level) { bytes.push(bits); bits = 0; count = 9; }
      else if (count === 8) m.drive(dio, 0); // acknowledge, until the clock falls again
      else if (count === 9) { count = 0; m.drive(dio, null); }
    });
    return part;
  }
};

function attach(machine, part) {
  const build = BUILDERS[part.type];
  return build ? Object.assign(build(machine, part), { spec: part }) : null;
}
