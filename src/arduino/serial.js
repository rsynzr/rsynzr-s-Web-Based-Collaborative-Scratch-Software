// The board on the USB cable: choosing the port, the serial monitor and the live chart.
import { el, icon, toast } from '../lib/ui.js';

export const serialSupported = () => 'serial' in navigator;
const KEEP = 1000;

export function createSerialPort() {
  let port = null;
  let reader = null;
  let running = null;
  const events = new EventTarget();
  const tell = (type, detail) => events.dispatchEvent(new CustomEvent(type, { detail }));

  const api = {
    events,
    get port() { return port; },
    get open() { return Boolean(running); },
    /** Uses the port from last time when there is exactly one, otherwise the browser shows its list. */
    async choose(fresh = false) {
      if (!serialSupported()) throw Object.assign(new Error('This browser cannot use USB boards. Use Chrome or Edge on a computer.'), { unsupported: true });
      if (!fresh && port) return port;
      const known = fresh ? [] : await navigator.serial.getPorts();
      port = known.length === 1 ? known[0] : await navigator.serial.requestPort();
      return port;
    },
    async start(baudRate) {
      await api.choose();
      if (running) await api.stop();
      await port.open({ baudRate });
      const decoder = new TextDecoder();
      running = (async () => {
        try {
          while (port.readable && !api.stopping) {
            reader = port.readable.getReader();
            try {
              for (;;) {
                const { value, done } = await reader.read();
                if (done) break;
                tell('text', decoder.decode(value, { stream: true }));
              }
            } catch (error) {
              if (error.name === 'NetworkError' || !port.readable) break; // unplugged
            } finally {
              reader.releaseLock();
              reader = null;
            }
          }
        } finally {
          try { await port.close(); } catch { /* unplugged */ }
          running = null;
          api.stopping = false;
          tell('closed');
        }
      })();
      tell('opened');
    },
    async stop() {
      if (!running) return;
      api.stopping = true;
      await reader?.cancel().catch(() => {});
      await running;
    },
    async send(text) {
      if (!port?.writable) throw new Error('Connect a board first.');
      const writer = port.writable.getWriter();
      try { await writer.write(new TextEncoder().encode(text)); } finally { writer.releaseLock(); }
    }
  };
  if (serialSupported()) navigator.serial.addEventListener('disconnect', (event) => { if (event.target === port) port = null; });
  return api;
}

const LINES = ['#2563c9', '#d98200', '#774dcb', '#c43d8a', '#0e93b8', '#4a8a1c'];

/** The Serial tab. Text can come from a real board or from the simulator. */
export function createMonitor({ serial, simulatorSend }) {
  let source = null; // 'board' or 'simulator'
  let rest = '';
  let view = 'text';
  const samples = [];
  let names = [];

  const output = el('div', { class: 'serial-text', tabIndex: 0, role: 'log', 'aria-label': 'Serial messages' });
  const canvas = el('canvas', { class: 'serial-chart', hidden: true, role: 'img', 'aria-label': 'Chart of printed numbers' });
  const legend = el('div', { class: 'serial-legend', hidden: true });
  const empty = el('p', { class: 'panel-hint', text: 'Messages from “print” blocks appear here. Start the simulator, or connect a board with a USB cable.' });
  const baud = el('select', { 'aria-label': 'Serial speed' }, ...[9600, 19200, 38400, 57600, 115200].map((rate) => el('option', { value: rate, text: `${rate} baud` })));
  const connect = el('button', { type: 'button', class: 'button' });
  const input = el('input', { placeholder: 'Send a message', 'aria-label': 'Message to send', maxLength: 500, autocomplete: 'off' });
  const tabs = ['text', 'chart'].map((name) => el('button', { type: 'button', role: 'tab', onclick: () => show(name) }, name === 'text' ? 'Text' : 'Chart'));
  const clear = el('button', { type: 'button', class: 'button quiet', onclick: () => { output.replaceChildren(); samples.length = 0; names = []; rest = ''; empty.hidden = false; draw(); } }, 'Clear');
  const form = el('form', { class: 'serial-send', onsubmit: async (event) => {
    event.preventDefault();
    const text = `${input.value}\n`;
    try {
      if (source === 'board') await serial.send(text);
      else if (source === 'simulator') simulatorSend(text);
      else { toast('Start the simulator or connect a board first.'); return; }
      input.value = '';
    } catch (error) { toast(error.message, 'bad'); }
  } }, input, el('button', { type: 'submit', class: 'button' }, 'Send'));
  const node = el('div', { class: 'serial' }, el('div', { class: 'serial-bar' }, connect, baud, el('span', { class: 'grow' }), el('div', { class: 'switch', role: 'tablist' }, tabs), clear), empty, output, legend, canvas, form);

  function show(name) {
    view = name;
    tabs.forEach((tab, i) => tab.setAttribute('aria-selected', String(['text', 'chart'][i] === name)));
    output.hidden = name !== 'text';
    canvas.hidden = legend.hidden = name !== 'chart';
    draw();
  }
  function showConnection() {
    connect.replaceChildren(icon('plug', 16), serial.open ? 'Disconnect' : 'Connect board');
    baud.disabled = serial.open;
  }

  /** Reads "name:value" pairs, or plain numbers separated by commas, spaces or tabs. */
  function sample(line) {
    const pairs = [...line.matchAll(/([^:,\t]+):\s*(-?\d+(?:\.\d+)?)/g)].map(([, name, value]) => [name.trim(), Number(value)]);
    const plain = pairs.length || !/^[\s\d.,+-]+$/.test(line) ? [] : line.split(/[\s,]+/).filter(Boolean).map((value, i) => [`value ${i + 1}`, Number(value)]);
    const values = (pairs.length ? pairs : plain).filter(([, value]) => Number.isFinite(value));
    if (!values.length) return;
    for (const [name] of values) if (!names.includes(name) && names.length < LINES.length) names.push(name);
    samples.push(Object.fromEntries(values));
    if (samples.length > 300) samples.shift();
  }

  let waiting = false;
  function add(text) {
    empty.hidden = true;
    const lines = (rest + text).split(/\r?\n/);
    rest = lines.pop().slice(-2000);
    const atEnd = output.scrollHeight - output.scrollTop - output.clientHeight < 40;
    const batch = lines.slice(-KEEP);
    for (const line of batch) sample(line);
    output.append(...batch.map((line) => el('div', { text: line || '\u200b' })));
    while (output.childElementCount > KEEP) output.firstElementChild.remove();
    if (atEnd) output.scrollTop = output.scrollHeight;
    if (view === 'chart' && !waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; draw(); }); }
  }

  function draw() {
    if (canvas.hidden || !canvas.clientWidth) return;
    const ratio = devicePixelRatio || 1;
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    Object.assign(canvas, { width: width * ratio, height: height * ratio });
    const pen = canvas.getContext('2d');
    pen.scale(ratio, ratio);
    legend.replaceChildren(...names.map((name, i) => { const item = el('span', { text: `${name} ${samples.findLast((row) => name in row)?.[name] ?? ''}` }); item.style.setProperty('--line', LINES[i]); return item; }));
    const all = samples.flatMap((row) => Object.values(row));
    if (!all.length) {
      pen.fillStyle = '#586473';
      pen.font = '14px "Atkinson Hyperlegible Next Variable", sans-serif';
      pen.fillText('Print numbers, or use the “plot” block, to draw a chart.', 16, 32);
      return;
    }
    let [low, high] = [Math.min(...all), Math.max(...all)];
    if (low === high) { low -= 1; high += 1; }
    const [left, top, bottom] = [48, 10, height - 14];
    const y = (value) => bottom - (value - low) / (high - low) * (bottom - top);
    pen.font = '12px "Atkinson Hyperlegible Next Variable", sans-serif';
    pen.textAlign = 'right';
    for (let i = 0; i <= 4; i += 1) {
      const value = low + (high - low) * i / 4;
      pen.strokeStyle = '#e3e7eb';
      pen.beginPath(); pen.moveTo(left, y(value)); pen.lineTo(width - 8, y(value)); pen.stroke();
      pen.fillStyle = '#586473';
      pen.fillText(Math.abs(high - low) < 10 ? value.toFixed(1) : Math.round(value), left - 8, y(value) + 4);
    }
    const step = (width - left - 8) / Math.max(1, Math.max(samples.length, 60) - 1);
    pen.lineWidth = 2;
    pen.lineJoin = 'round';
    names.forEach((name, i) => {
      pen.strokeStyle = LINES[i];
      pen.beginPath();
      let started = false;
      samples.forEach((row, x) => {
        if (!(name in row)) return;
        if (started) pen.lineTo(left + x * step, y(row[name])); else pen.moveTo(left + x * step, y(row[name]));
        started = true;
      });
      pen.stroke();
    });
  }

  connect.addEventListener('click', async () => {
    connect.disabled = true;
    try {
      if (serial.open) await serial.stop(); else await serial.start(Number(baud.value));
    } catch (error) {
      if (error.name !== 'NotFoundError') toast(error.unsupported ? error.message : 'The board could not be opened. Close other programs that use it, such as the Arduino IDE.', 'bad');
    } finally { connect.disabled = false; }
  });
  serial.events.addEventListener('text', (event) => { source = 'board'; add(event.detail); });
  serial.events.addEventListener('opened', () => { source = 'board'; showConnection(); });
  serial.events.addEventListener('closed', () => { if (source === 'board') source = null; showConnection(); });
  new ResizeObserver(draw).observe(node);
  show('text');
  showConnection();

  return {
    node,
    baud: () => Number(baud.value),
    setBaud(value) { if (!serial.open) baud.value = String(value); },
    fromSimulator(text) { source = 'simulator'; if (text) add(text); },
    simulatorStopped() { if (source === 'simulator') source = null; },
    draw
  };
}
