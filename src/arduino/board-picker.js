// The dialog for choosing one of about 850 boards.
import { BOARD_LIST, CORES, getBoard, GROUPS } from '../../shared/boards.js';
import { api } from '../lib/api.js';
import { ask, el, icon, toast } from '../lib/ui.js';
import { follow } from './libraries.js';

let server = null;
/** What the server can compile right now. */
export async function serverStatus() {
  server = await api('/api/arduino/status');
  return server;
}
export const isInstalled = (id) => !server?.ready || server.cores.includes(getBoard(id)?.core);
export const boardName = (id) => server?.extra?.find((board) => board.id === id)?.name || getBoard(id)?.name || id;

/** Asks the owner of the server to install the boards of this maker. Others learn whom to ask. */
export async function offerInstall(id) {
  const { core } = getBoard(id);
  const { label = 'these boards', megabytes = 500 } = CORES[core] || {};
  if (!server?.admin) {
    await ask({ title: `${boardName(id)} is not installed`, text: 'You can build blocks and read the C++ code. To compile for this board, the owner of this server has to install it first.', action: 'OK', cancel: null });
    return;
  }
  const amount = megabytes >= 1000 ? `${(megabytes / 1000).toFixed(1)} GB` : `${megabytes} MB`;
  if (!(await ask({ title: `Install ${label}?`, text: `The server downloads the compiler for ${label}. It needs about ${amount} of disk space and a few minutes. Building blocks works meanwhile.`, action: 'Install on the server', cancel: 'Not now' }))) return;
  const step = el('p', { text: 'Starting…', role: 'status' });
  const dialog = el('dialog', { class: 'dialog small' }, el('div', { class: 'dialog-body' }, el('h2', { text: `Installing ${label}` }), step, el('div', { class: 'dialog-actions' }, el('button', { type: 'button', class: 'button', onclick: () => dialog.close() }, 'Continue in the background'))));
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.showModal();
  try {
    const { job } = await api('/api/arduino/cores', { body: { core } });
    await follow(job, (text) => { step.textContent = text; });
    await serverStatus();
    toast(`${label} can be used now.`);
  } catch (error) { toast(error.message, 'bad'); }
  dialog.close();
}

/** When the server has no compiler at all. Returns true when it cannot compile right now. */
export async function offerCompiler() {
  if (server?.ready) return false;
  await serverStatus().catch(() => {});
  if (!server || server.ready) return false;
  if (server.installing) await ask({ title: 'The compiler is being installed', text: 'This takes a few minutes. You can build blocks and use the C++ code meanwhile.', action: 'OK', cancel: null });
  else if (!server.admin) await ask({ title: 'This server has no Arduino compiler yet', text: 'Its owner can install it with one click: log in, open an Arduino workspace, and press Check.', action: 'OK', cancel: null });
  else if (await ask({ title: 'Install the Arduino compiler?', text: 'The server downloads arduino-cli with support for Arduino AVR, ESP8266 and ESP32, and the libraries of the blocks. It needs about 8 GB of disk space and 10 to 30 minutes.', action: 'Install on the server', cancel: 'Not now' })) {
    await api('/api/arduino/setup', { body: {} }).then(() => toast('The server is installing the compiler. You can keep building.'), (error) => toast(error.message, 'bad'));
  }
  return true;
}

const HOW = { esptool: 'Uploads from the browser', stk500v1: 'Uploads from the browser', stk500v2: 'Uploads from the browser', avr109: 'Uploads from the browser', uf2: 'Drag one file to the board', file: 'Download and upload yourself' };
const SHOWN = 80;

/** Resolves to the id of the chosen board, or null. */
export async function chooseBoard(current) {
  if (!server) await serverStatus().catch(() => {});
  const all = [...BOARD_LIST, ...(server?.extra || []).map(({ id, name }) => ({ id, name, group: 'more', chip: '', core: getBoard(id)?.core }))];
  return new Promise((resolve) => {
    let answer = null;
    let group = '';
    const search = el('input', { type: 'search', name: 'filter-q', autocomplete: 'off', 'data-lpignore': 'true', 'data-1p-ignore': '', placeholder: `Search ${all.length} boards by name or chip`, 'aria-label': 'Search boards', autocomplete: 'off' });
    const list = el('ul', { class: 'board-list' });
    const note = el('p', { class: 'hint' });
    const tabs = [['', 'Popular'], ...Object.entries(GROUPS)].map(([id, name]) => el('button', { type: 'button', 'aria-pressed': String(id === ''), onclick: (event) => {
      group = id;
      for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab === event.currentTarget));
      show();
    } }, name));

    function show() {
      const words = search.value.toLowerCase().split(/[\s-]+/).filter(Boolean);
      const matches = all.filter((board) => (words.length || !group ? true : board.group === group) && (words.length || group || board.popular) &&
        words.every((word) => `${board.name} ${board.chip} ${board.id}`.toLowerCase().replace(/-/g, ' ').includes(word) || `${board.name}${board.chip}`.toLowerCase().replace(/[\s-]/g, '').includes(word)));
      list.replaceChildren(...matches.slice(0, SHOWN).map((board) => {
        const info = getBoard(board.id);
        const missing = !isInstalled(board.id);
        return el('li', {}, el('button', { type: 'button', class: board.id === current ? 'current' : '', onclick: () => { answer = board.id; dialog.close(); } },
          el('span', {}, el('b', { text: board.name }), el('small', { text: [board.chip, info.wifi && 'Wi-Fi', info.simulate && 'simulator'].filter(Boolean).join(', ') })),
          el('small', { class: missing ? 'missing' : '', text: missing ? 'Not installed on this server' : HOW[info.upload.protocol] }), board.id === current && icon('check', 16)));
      }));
      note.textContent = !matches.length ? 'No board matches. Try the name of the chip, for example ESP32-S3.' : matches.length > SHOWN ? `Showing ${SHOWN} of ${matches.length}. Type more to find yours.` : '';
      note.hidden = !note.textContent;
    }
    search.addEventListener('input', show);
    search.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); list.querySelector('button')?.click(); } });
    const dialog = el('dialog', { class: 'dialog create boards', 'aria-label': 'Choose a board' }, el('div', { class: 'dialog-body' },
      el('div', { class: 'dialog-title' }, el('h2', { text: 'Choose a board' }), el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
      el('label', { class: 'search' }, icon('search', 16), search), el('div', { class: 'switch', role: 'group', 'aria-label': 'Kind of board' }, tabs), list, note));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(answer); });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    document.body.append(dialog);
    show();
    dialog.showModal();
    search.focus();
  });
}
