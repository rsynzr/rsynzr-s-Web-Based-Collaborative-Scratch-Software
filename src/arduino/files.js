// The files of a project that go onto the board together with the program.
import { strToU8, zipSync } from 'fflate';
import { cleanPath, DATA_LIMITS } from '../../shared/data-files.js';
import { api, put } from '../lib/api.js';
import { ask, askText, el, icon, save, toast } from '../lib/ui.js';

const size = (bytes) => (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`);
const EDITABLE = /\.(txt|html?|css|js|json|csv|xml|svg|ini|cfg|conf|md|yaml|yml)$/i;
const checkName = (name) => (cleanPath(name) ? '' : 'Use letters, digits, spaces, . - _ and / only.');

export function createFiles({ roomId, viewing }) {
  const project = `project=${roomId}`;
  const address = (path) => `/api/arduino/file?${project}&path=${encodeURIComponent(path)}`;
  const list = () => api(`/api/arduino/files?${project}`);
  const write = (path, bytes) => put(`/api/arduino/files?${project}&path=${encodeURIComponent(path)}`, bytes);
  let refresh = () => {};

  async function read(path) {
    const response = await fetch(address(path));
    if (!response.ok) throw new Error(`${path} could not be read.`);
    return new Uint8Array(await response.arrayBuffer());
  }
  async function contents() {
    const { files } = await list();
    const all = {};
    for (const { path } of files) all[`data/${path}`] = await read(path);
    return all;
  }

  /** One zip with the program, its parts, the files and how to flash them. */
  async function bundle({ result, name, code, extra = {} }) {
    const all = { ...await contents(), ...extra, 'sketch.ino': strToU8(code) };
    const bytes = (file) => Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0));
    const [program, image, combined] = result.files;
    all[program.name] = bytes(program);
    if (image) {
      all[image.name] = bytes(image);
      all[combined.name] = bytes(combined);
      all['FLASH.txt'] = strToU8(['Program and files in one step:', '  esptool write_flash 0x0 flash-all.bin', '',
        'Or as two parts, which keeps the settings the board has stored:', `  esptool write_flash 0x0 ${program.name} 0x${image.address.toString(16)} ${image.name}`, ''].join('\n'));
    }
    save(name, zipSync(all), 'application/zip');
  }

  async function edit(path, isNew) {
    let text = '';
    if (!isNew) text = new TextDecoder().decode(await read(path));
    const area = el('textarea', { rows: 16, spellcheck: false, 'aria-label': `Contents of ${path}`, readOnly: viewing() });
    area.value = text;
    const dialog = el('dialog', { class: 'dialog create' }, el('form', { class: 'dialog-body', onsubmit: async (event) => {
      event.preventDefault();
      try { await write(path, new TextEncoder().encode(area.value)); dialog.close(); refresh(); } catch (error) { toast(error.message, 'bad'); }
    } }, el('h2', { text: path }), area, el('div', { class: 'dialog-actions' },
      el('button', { type: 'button', class: 'button', onclick: () => dialog.close() }, viewing() ? 'Close' : 'Cancel'),
      !viewing() && el('button', { type: 'submit', class: 'button primary' }, 'Save'))));
    dialog.addEventListener('close', () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
  }

  async function open() {
    const rows = el('ul', { class: 'file-list' });
    const note = el('p', { class: 'hint', role: 'status' });
    const picker = el('input', { type: 'file', multiple: true, hidden: true });
    const type = el('select', { id: 'filesystem', disabled: viewing() }, [['littlefs', 'LittleFS'], ['spiffs', 'SPIFFS'], ['none', 'Do not upload the files']].map(([value, text]) => el('option', { value, text })));
    const act = async (work) => { try { await work(); } catch (error) { toast(error.message, 'bad'); } await show(); };

    async function show() {
      const { files, filesystem } = await list();
      type.value = filesystem;
      rows.replaceChildren(...files.map(({ path, size: bytes }) => el('li', {},
        el('span', {}, el('b', { text: path }), el('small', { text: size(bytes) })),
        EDITABLE.test(path) && el('button', { type: 'button', class: 'link', onclick: () => void edit(path).catch((error) => toast(error.message, 'bad')) }, viewing() ? 'View' : 'Edit'),
        el('button', { type: 'button', class: 'link', onclick: () => void act(async () => save(path.split('/').at(-1), await read(path))) }, 'Download'),
        !viewing() && el('button', { type: 'button', class: 'link', onclick: async () => {
          const to = await askText({ title: 'Rename file', label: 'Name', value: path, maxLength: DATA_LIMITS.path, check: checkName });
          if (to) await act(() => api(`/api/arduino/files?${project}`, { body: { from: path, to: cleanPath(to) } }));
        } }, 'Rename'),
        !viewing() && el('button', { type: 'button', class: 'link', onclick: async () => {
          if (await ask({ title: `Delete ${path}?`, text: 'It is removed for everyone in this workspace.', action: 'Delete', danger: true })) await act(() => api(`/api/arduino/files?${project}&path=${encodeURIComponent(path)}`, { method: 'DELETE' }));
        } }, 'Delete'))));
      const total = files.reduce((sum, file) => sum + file.size, 0);
      note.textContent = files.length ? `${files.length} file${files.length === 1 ? '' : 's'}, ${size(total)}. Uploading replaces everything in the board's file system.` : 'No files yet. They go onto ESP32 and ESP8266 boards together with the program.';
    }

    picker.addEventListener('change', () => void act(async () => {
      for (const file of picker.files) {
        if (file.size > DATA_LIMITS.fileBytes) throw new Error(`${file.name} is larger than 4 MB.`);
        note.textContent = `Adding ${file.name}…`;
        await write(file.name, file);
      }
      picker.value = '';
    }));
    type.addEventListener('change', () => void act(() => api(`/api/arduino/files?${project}`, { body: { filesystem: type.value } })));

    const dialog = el('dialog', { class: 'dialog create', 'aria-label': 'Project files' }, el('div', { class: 'dialog-body' },
      el('div', { class: 'dialog-title' }, el('h2', { text: 'Project files' }), el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
      el('div', { class: 'settings' }, el('div', { class: 'setting' }, el('label', { for: 'filesystem', text: 'File system on the board' }), type)),
      note, rows, picker,
      !viewing() && el('div', { class: 'dialog-actions' },
        el('button', { type: 'button', class: 'button', onclick: async () => {
          const path = await askText({ title: 'New file', label: 'Name, for example index.html', action: 'Create', maxLength: DATA_LIMITS.path, check: checkName });
          if (!path) return;
          if ((await list()).files.some((file) => file.path === cleanPath(path))) toast('A file with that name exists already.', 'bad');
          else await edit(cleanPath(path), true);
        } }, 'New text file'),
        el('button', { type: 'button', class: 'button primary', onclick: () => picker.click() }, icon('upload', 16), 'Add files'))));
    dialog.addEventListener('close', () => { dialog.remove(); refresh = () => {}; });
    refresh = () => void show().catch((error) => toast(error.message, 'bad'));
    document.body.append(dialog);
    dialog.showModal();
    refresh();
  }

  return { open, list, write, contents, bundle, changed: () => refresh() };
}
