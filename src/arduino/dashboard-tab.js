import './dashboard.css';
import * as Blockly from 'blockly/core';
import { el, toast } from '../lib/ui.js';
import { KINDS, INPUTS, clean, renderWidgets, paint } from './dashboard-widgets.js';

export function createDashboard({ workspace, serial, baud, readOnly, title }) {
  let set = () => {}, signature = null, rest = '';
  const latest = {};
  const grid = el('div', { class: 'dw-grid' });
  const kind = el('select', { 'aria-label': 'Widget type' }, ...Object.entries(KINDS).map(([value, text]) => el('option', { value, text })));
  const name = el('input', { placeholder: 'Name, e.g. lamp', maxLength: 20, 'aria-label': 'Widget name' });
  const blocks = () => workspace().getAllBlocks(false);
  const styleOf = (b) => { try { return JSON.parse(b.getFieldValue('STYLE')) || {}; } catch { return {}; } };
  const named = (id) => blocks().filter((b) => /^dash_(show|get|var)$/.test(b.type) && clean(b.getFieldValue('NAME')) === id);
  const page = () => blocks().find((b) => b.type === 'dash_page');
  const look = () => ({ t: page()?.getFieldValue('TITLE') || '', bg: page()?.getFieldValue('BG') || '#ffffff' });
  function edit(id, change) {
    if (readOnly()) return toast('You can only view this project.');
    const list = named(id);
    const next = JSON.stringify({ ...Object.assign({}, ...list.map(styleOf)), ...change });
    for (const b of list) b.setFieldValue(next, 'STYLE');
    update();
  }
  function setPage(field, value) {
    if (readOnly()) return toast('You can only view this project.');
    if (!page()) append({ type: 'dash_page' });
    page().setFieldValue(value, field);
    update();
  }
  const heading = el('input', { placeholder: 'Big title at the top', maxLength: 60, 'aria-label': 'Dashboard title', onchange: () => setPage('TITLE', heading.value) });
  const background = el('input', { type: 'color', value: '#ffffff', 'aria-label': 'Background colour', onchange: () => setPage('BG', background.value) });
  const preview = el('div', { class: 'dash-preview' });
  const headline = el('h2');
  const widgets = () => [...new Map(blocks().filter((b) => /^dash_(show|get|var)$/.test(b.type))
    .map((b) => [clean(b.getFieldValue('NAME')), { kind: b.getFieldValue('KIND') || 'var', name: clean(b.getFieldValue('NAME')), label: styleOf(b).l, colour: styleOf(b).c }])).values()];
  const append = (state) => Blockly.serialization.blocks.append({ ...state, x: 40, y: 40 + blocks().length * 24 }, workspace(), { recordUndo: true });

  function add() {
    if (readOnly()) return toast('You can only view this project.');
    const id = clean(name.value || kind.value);
    if (widgets().some((w) => w.name === id)) return toast('That name is already used.');
    const input = INPUTS.includes(kind.value);
    append({ type: kind.value === 'var' ? 'dash_var' : input ? 'dash_get' : 'dash_show', fields: { ...(kind.value !== 'var' && { KIND: kind.value }), NAME: id },
      ...(!input && kind.value !== 'var' && { inputs: { VALUE: { shadow: { type: 'words', fields: { TEXT: '0' } } } } }) });
    name.value = '';
    toast(input ? 'Block added. Use it inside your program.' : 'Block added. Put it inside “forever” and give it a value.');
    update();
  }
  function remove(id) {
    if (readOnly()) return toast('You can only view this project.');
    for (const b of blocks()) if (/^dash_(show|get|var)$/.test(b.type) && clean(b.getFieldValue('NAME')) === id) b.dispose(true);
    update();
  }
  async function send(id, value) {
    if (!serial.open) return toast('Connect the board with USB first.');
    try { await serial.send(`~${id}=${value}\n`); } catch (error) { toast(error.message, 'bad'); }
  }
  function update() {
    const list = widgets();
    const { t: title, bg } = look();
    const now = JSON.stringify([list, title, bg]);
    if (now === signature) return;
    signature = now;
    heading.value = title;
    background.value = bg;
    headline.textContent = title;
    paint(preview, bg);
    set = renderWidgets(grid, list, send, remove, edit);
    for (const [id, value] of Object.entries(latest)) set(id, value);
  }
  async function deploy() {
    if (!widgets().length) return toast('Add a widget first.');
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    let host = location.hostname;
    if (local) host = await fetch('/api/mqtt').then((r) => r.json()).then((info) => info.hosts[0] || host).catch(() => host);
    let online = blocks().find((b) => b.type === 'dash_online');
    if (!online) {
      if (readOnly()) return toast('This project has no “dashboard online” block yet.');
      const secret = [...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, '0')).join('');
      const { key } = await fetch('/api/mqtt', { headers: { 'x-board-secret': secret } }).then((r) => r.json());
      append({ type: 'dash_online', fields: { KEY: key, SECRET: secret }, inputs: { PIN: { shadow: { type: 'words', fields: { TEXT: '' } } }, SSID: { shadow: { type: 'words', fields: { TEXT: 'my wifi' } } }, PASS: { shadow: { type: 'words', fields: { TEXT: 'password' } } }, HOST: { shadow: { type: 'words', fields: { TEXT: host } } } } });
      online = blocks().find((b) => b.type === 'dash_online');
    }
    if (pin.value && !readOnly()) online.getInputTargetBlock('PIN')?.setFieldValue(pin.value, 'TEXT');
    const data = { k: online.getFieldValue('KEY'), t: look().t || title(), bg: look().bg, w: widgets() };
    link.value = `${local ? `${location.protocol}//${host}:${location.port}` : location.origin}/dash.html#${encodeURIComponent(JSON.stringify(data))}`;
    linkRow.hidden = false;
    toast('Link ready. Put “dashboard online” under “when board starts”, set your Wi-Fi, then upload.');
  }
  const pin = el('input', { type: 'password', maxLength: 32, placeholder: 'PIN for private mode (optional)', 'aria-label': 'Private PIN' });
  const link = el('input', { readOnly: true, 'aria-label': 'Dashboard link' });
  const linkRow = el('div', { class: 'dash-row', hidden: true }, link,
    el('button', { type: 'button', class: 'button', onclick: () => (navigator.clipboard?.writeText(link.value) ?? Promise.reject()).then(() => toast('Link copied.'), () => link.select()) }, 'Copy'),
    el('button', { type: 'button', class: 'button quiet', onclick: () => window.open(link.value, '_blank', 'noopener') }, 'Open'));
  const node = el('div', { class: 'dash-tab' },
    el('div', { class: 'dash-row' }, heading, background),
    el('div', { class: 'dash-row' }, kind, name, el('button', { type: 'button', class: 'button', onclick: add }, 'Add widget')),
    el('div', { class: 'dash-row' },
      el('button', { type: 'button', class: 'button quiet', onclick: () => serial.start(baud()).catch((error) => toast(error.message, 'bad')) }, 'Test live over USB'),
      el('button', { type: 'button', class: 'button', onclick: deploy }, 'Deploy link')),
    el('div', { class: 'dash-row' }, pin), linkRow, preview);
  preview.append(headline, grid);

  serial.events.addEventListener('text', ({ detail }) => {
    const lines = (rest + detail).split('\n');
    rest = lines.pop().slice(-200);
    for (const line of lines) {
      const match = line.trim().match(/^~([\w-]+)=(.*)$/);
      if (match) { latest[match[1]] = match[2]; set(match[1], match[2]); }
    }
  });
  return { node, update };
}
