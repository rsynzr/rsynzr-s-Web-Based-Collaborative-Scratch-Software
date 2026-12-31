// Small building blocks for the interface: elements, icons, dialogs, menus and notices.
const PATHS = {
  pause: 'M8 5v14M16 5v14',
  next: 'M6 5l10 7-10 7zM18 5v14',
  prev: 'M18 5L8 12l10 7zM6 5v14',
  shuffle: 'M4 6h3l10 12h3M4 18h3l10-12h3M18 4l2 2-2 2M18 16l2 2-2 2',
  repeat: 'M5 11V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3',
  library: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l4-1 1 15-4 1z',
  guide: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.500 2.300c-.7.3-1 .9-1 1.7M12 17h.01',
  back: 'M15 5l-7 7 7 7',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  chat: 'M4 5h16v11H9l-5 4z',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  micOff: 'M4 4l16 16M9 9v2a3 3 0 0 0 4.5 2.6M15 11V6a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11 5.7M12 18v3',
  leave: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9',
  music: 'M9 18V5l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  hangup: 'M3 15.5v-2.2C5.4 11 8.5 10 12 10s6.6 1 9 3.3v2.2l-4 1-1-3.2c-2.6-.8-5.4-.8-8 0l-1 3.2z',
  share: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M19 8v6M16 11h6',
  download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
  open: 'M12 16V5M7 9l5-5 5 5M4 20h16',
  play: 'M7 4.5v15l12-7.5z',
  stop: 'M6 6h12v12H6z',
  upload: 'M12 15V3M8 7l4-4 4 4M5 13v6h14v-6',
  chip: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  edit: 'M4 20l1-4L16.5 4.5l3 3L8 19z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3',
  redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3',
  plug: 'M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4',
  history: 'M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2',
  book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 1 2-2',
  panel: 'M4 4h16v16H4zM14 4v16',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6h4V4zM6 14v6h4v-6z',
  folder: 'M3 6h6l2 2h10v11H3z',
  warning: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  sound: 'M5 9v6h4l5 4V5L9 9zM17 9a4 4 0 0 1 0 6',
  mute: 'M5 9v6h4l5 4V5L9 9zM17 10l4 4M21 10l-4 4'
};

export function icon(name, size = 18) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', PATHS[name]);
  if (name === 'more') path.setAttribute('stroke-width', 3.2);
  svg.append(path);
  return svg;
}
/** Fills <span data-icon="name"> placeholders in the page. */
export function fillIcons(root = document) {
  for (const node of root.querySelectorAll('[data-icon]')) if (!node.firstChild) node.append(icon(node.dataset.icon, node.dataset.size || 18));
}

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && key !== 'list') node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

let toastTimer;
export function toast(message, kind = '') {
  let box = document.querySelector('#toast');
  if (!box) { box = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(box); }
  box.textContent = message;
  box.className = `toast visible ${kind}`;
  // Inside an open dialog the page behind it is covered, so the notice has to move there.
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  (dialog || document.body).append(box);
  dialog?.addEventListener('close', () => { if (box.parentNode === dialog) document.body.append(box); }, { once: true });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.classList.remove('visible'); }, Math.max(2800, message.length * 60));
}

function openDialog(build) {
  return new Promise((resolve) => {
    let answer = null;
    const dialog = el('dialog', { class: 'dialog small' });
    const finish = (value) => { answer = value; dialog.close(); };
    dialog.append(build(finish));
    dialog.addEventListener('close', () => { dialog.remove(); resolve(answer); });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('[autofocus], input, select')?.focus();
  });
}

/** Asks a yes/no question. Resolves to true only when the action button is pressed. */
export function ask({ title, text, action, danger = false, cancel = 'Cancel' }) {
  return openDialog((finish) => el('form', { class: 'dialog-body', onsubmit: (event) => { event.preventDefault(); finish(true); } },
    el('h2', { text: title }), text && el('p', { text }),
    el('div', { class: 'dialog-actions' },
      cancel && el('button', { type: 'button', class: 'button', onclick: () => finish(null) }, cancel),
      el('button', { type: 'submit', class: `button ${danger ? 'danger' : 'primary'}`, autofocus: true }, action)))).then(Boolean);
}

/** Asks for a line of text, and optionally one choice. Resolves to null when cancelled. */
export function askText({ title, text, label, value = '', action = 'Save', choices = null, maxLength = 64, check = () => '' }) {
  return openDialog((finish) => {
    const input = el('input', { value, maxLength, required: true, id: 'ask-text', autocomplete: 'off' });
    const problem = el('p', { class: 'form-error', role: 'alert' });
    const options = choices && el('fieldset', { class: 'choices' }, el('legend', { text: choices.label }), choices.options.map(([id, name, hint], i) =>
      el('label', {}, el('input', { type: 'radio', name: 'choice', value: id, checked: i === 0 }), el('span', {}, el('b', { text: name }), hint && el('small', { text: hint })))));
    setTimeout(() => input.select());
    return el('form', { class: 'dialog-body', onsubmit: (event) => {
      event.preventDefault();
      const answer = input.value.trim();
      problem.textContent = answer ? check(answer) : 'Enter a name.';
      if (!problem.textContent) finish(choices ? { text: answer, choice: options.querySelector(':checked').value } : answer);
    } }, el('h2', { text: title }), text && el('p', { text }), el('label', { for: 'ask-text', text: label }), input, problem, options,
    el('div', { class: 'dialog-actions' }, el('button', { type: 'button', class: 'button', onclick: () => finish(null) }, 'Cancel'), el('button', { type: 'submit', class: 'button primary' }, action)));
  });
}

let openMenu = null;
/** Shows a list of actions next to a button. Items: { label, icon, run, danger } or null for a line. */
export function showMenu(anchor, items) {
  if (openMenu) { const same = openMenu.anchor === anchor; openMenu.close(); if (same) return; }
  const buttons = items.map((item) => (item ? el('button', { type: 'button', role: 'menuitem', class: item.danger ? 'danger' : '', disabled: item.disabled, onclick: () => { close(); item.run(); } }, item.icon && icon(item.icon, 16), item.label) : el('hr')));
  const menu = el('div', { class: 'menu', role: 'menu' }, buttons);
  (anchor.closest('dialog') || document.body).append(menu);
  const at = anchor.getBoundingClientRect();
  const width = menu.offsetWidth;
  menu.style.top = `${Math.min(at.bottom + 6, innerHeight - menu.offsetHeight - 8)}px`;
  menu.style.left = `${Math.max(8, Math.min(at.right - width, innerWidth - width - 8))}px`;
  const enabled = buttons.filter((button) => button.tagName === 'BUTTON' && !button.disabled);
  const outside = (event) => { if (!menu.contains(event.target) && !anchor.contains(event.target)) close(); };
  const keys = (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === 'Escape') { close(); anchor.focus(); }
    else if (step) { event.preventDefault(); enabled[(enabled.indexOf(document.activeElement) + step + enabled.length) % enabled.length]?.focus(); }
  };
  function close() {
    menu.remove();
    anchor.setAttribute('aria-expanded', 'false');
    document.removeEventListener('pointerdown', outside, true);
    document.removeEventListener('keydown', keys, true);
    window.removeEventListener('blur', close);
    openMenu = null;
  }
  anchor.setAttribute('aria-expanded', 'true');
  document.addEventListener('pointerdown', outside, true);
  document.addEventListener('keydown', keys, true);
  window.addEventListener('blur', close); // clicks inside the Scratch editor frame
  openMenu = { anchor, close };
  enabled[0]?.focus();
}

export function save(name, data, type = 'application/octet-stream') {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export const fileName = (name, extension) => `${String(name).replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'project'}.${extension}`;

const units = [['year', 31_536_000], ['month', 2_592_000], ['day', 86_400], ['hour', 3600], ['minute', 60]];
export function ago(time) {
  const seconds = (Date.now() - time) / 1000;
  const unit = units.find(([, size]) => seconds >= size);
  return unit ? new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(-Math.floor(seconds / unit[1]), unit[0]) : 'just now';
}

const PEOPLE = ['#3949ab', '#bf4408', '#774dcb', '#bb2d74', '#285ca3', '#4a7a12', '#9a5b00', '#8a3a9e'];
/** Every account keeps the same colour everywhere. */
export function personColour(username) {
  let sum = 0;
  for (const char of username || '') sum = (sum * 31 + char.codePointAt(0)) >>> 0;
  return PEOPLE[sum % PEOPLE.length];
}
export function avatar(name, username, className = 'avatar') {
  const node = el('span', { class: className, title: name, text: [...(name || '?')][0].toUpperCase() });
  node.style.background = personColour(username);
  return node;
}

const look = (() => { try { return JSON.parse(localStorage.getItem('look')) || {}; } catch { return {}; } })();
function applyLook() {
  const root = document.documentElement;
  // Only a plain colour may reach the style sheet.
  for (const name of ['accent', 'secondary']) if (look[name] && !/^#[0-9a-f]{6}$/i.test(look[name])) delete look[name];
  root.dataset.theme = (look.dark ?? matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  // A light colour of the person's own needs dark lettering on it.
  const light = look.accent && [1, 3, 5].reduce((sum, at, i) => sum + parseInt(look.accent.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][i], 0) > 150;
  for (const [name, value] of [['--accent', look.accent], ['--accent-edge', look.accent && `color-mix(in srgb, ${look.accent} 75%, black)`], ['--on-accent', light && '#1b2430'], ['--secondary', look.secondary], ['--secondary-edge', look.secondary && `color-mix(in srgb, ${look.secondary} 76%, black)`]]) value ? root.style.setProperty(name, value) : root.style.removeProperty(name);
  dispatchEvent(new Event('look'));
  try { localStorage.setItem('look', JSON.stringify(look)); } catch {}
}
applyLook();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyLook);
export function openAppearance() {
  const d = document.createElement('dialog');
  d.className = 'dialog create';
  d.innerHTML = '<form method="dialog" class="dialog-body"><h2>Appearance</h2><label><input type="checkbox" name="dark"> Dark mode</label><label class="setting">Main colour<input type="color" name="accent"></label><label class="setting">Secondary colour<input type="color" name="secondary"></label><div class="dialog-actions"><button type="button" class="button quiet">Reset colours</button><button class="button primary">Done</button></div></form>';
  const f = d.querySelector('form');
  f.dark.checked = document.documentElement.dataset.theme === 'dark'; f.secondary.value = look.secondary || '#ffbf00'; f.secondary.oninput = () => { look.secondary = f.secondary.value; applyLook(); }; f.accent.value = look.accent || '#3584e4';
  f.dark.onchange = () => { look.dark = f.dark.checked; applyLook(); };
  f.accent.oninput = () => { look.accent = f.accent.value; applyLook(); };
  f.querySelector('.quiet').onclick = () => { delete look.accent; delete look.secondary; f.accent.value = '#3584e4'; f.secondary.value = '#ffbf00'; applyLook(); };
  d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
}
