// The dialog with the settings of one board, like the Tools menu of the Arduino IDE.
import { api } from '../lib/api.js';
import { DANGER, ENCRYPTION } from '../../shared/board-options.js';
import { el, icon, toast } from '../lib/ui.js';
import { boardName } from './board-picker.js';

let opened = null;
/** Shows another person's saved change in the open dialog. */
export const syncSettings = (board, values) => opened?.(board, values || {});

/** Resolves to the changed settings ({} for all defaults), or null when nothing should change. */
export async function chooseSettings(board, current) {
  let options;
  try { ({ options } = await api(`/api/arduino/options?board=${encodeURIComponent(board)}`)); } catch (error) { toast(error.message, 'bad'); return null; }
  if (!options.length) { toast(`${boardName(board)} has no settings to change.`); return null; }
  return new Promise((resolve) => {
    let answer = null;
    const rows = options.map((option) => {
      const select = el('select', { id: `option-${option.key}` }, option.values.map(({ value, label }) => el('option', { value, text: label })));
      // A saved value that this server no longer offers falls back to the default.
      select.value = option.values.some(({ value }) => value === current[option.key]) ? current[option.key] : option.default;
      const node = el('div', { class: 'setting' }, el('label', { for: `option-${option.key}`, text: option.label }), select);
      if (option.key === ENCRYPTION.key) { node.classList.add('dangerous'); node.append(el('p', { class: 'danger-note', text: DANGER })); }
      return { option, select, node };
    });
    const dialog = el('dialog', { class: 'dialog create', 'aria-label': 'Board settings' }, el('form', { class: 'dialog-body', onsubmit: (event) => {
      event.preventDefault();
      answer = Object.fromEntries(rows.filter(({ option, select }) => select.value !== option.default).map(({ option, select }) => [option.key, select.value]));
      dialog.close();
    } },
      el('div', { class: 'dialog-title' }, el('h2', { text: 'Board settings' }), el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
      el('p', { class: 'hint', text: `${boardName(board)}. Everyone in this workspace shares these settings.` }),
      el('div', { class: 'settings' }, rows.map(({ node }) => node)),
      el('div', { class: 'dialog-actions' },
        el('button', { type: 'button', class: 'button quiet', onclick: () => { for (const { option, select } of rows) select.value = option.default; } }, 'Reset to defaults'),
        el('button', { type: 'button', class: 'button', onclick: () => dialog.close() }, 'Cancel'),
        el('button', { type: 'submit', class: 'button primary' }, 'Save'))));
    opened = (changedBoard, values) => {
      if (changedBoard !== board) return;
      for (const { option, select } of rows) select.value = values[option.key] ?? option.default;
      toast('Settings were updated by someone else.');
    };
    dialog.addEventListener('close', () => { opened = null; dialog.remove(); resolve(answer); });
    document.body.append(dialog);
    dialog.showModal();
  });
}
