// Libraries of a project: search the Arduino list, install on the server, or add a .zip or a GitHub link.
import { api, each, put } from '../lib/api.js';
import { el, icon, showMenu, toast } from '../lib/ui.js';
import { codeLines } from './highlight.js';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
/** Waits until the server finished an installation. */
export async function follow(job, step = () => {}) {
  let now = job;
  while (['waiting', 'running'].includes(now.state)) {
    step(now.state === 'waiting' ? 'Waiting for another installation…' : now.step || 'Installing…');
    await wait(700);
    now = await api(`/api/arduino/installs/${job.id}`);
  }
  if (now.state === 'failed') throw new Error(now.error);
}

const GITHUB = /github\.com\/[\w.-]+\/[\w.-]+/;
const size = (bytes) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes ? `${Math.max(1, Math.round(bytes / 1000))} KB` : '');

export function createLibraries({ roomId, viewing, changed }) {
  let mine = []; // the libraries of this project
  const known = new Map(); // name and folder -> what the server read in it
  let refresh = () => {};
  const keyOf = (library) => `${library.name} ${library.own || ''}`;

  async function set(list = []) {
    mine = list;
    await each(list.filter((library) => !known.has(keyOf(library))), async (library) => {
      try { known.set(keyOf(library), await api(`/api/arduino/library?project=${roomId}&name=${encodeURIComponent(library.name)}`)); } catch (error) { console.warn(`${library.name}:`, error.message); }
    }, 4);
    if (list !== mine) return; // changed again meanwhile
    changed(mine.map((library) => known.get(keyOf(library))).filter(Boolean));
    refresh();
  }
  const has = (name) => mine.some((library) => library.name === name);

  async function add(request, step) {
    let answer = await api('/api/arduino/libraries', { body: { projectId: roomId, ...request } });
    if (answer.job) {
      await follow(answer.job, step);
      answer = await api('/api/arduino/libraries', { body: { projectId: roomId, ...request } });
    }
    toast(`${answer.library.name} added. Its blocks are at the end of the list.`);
  }

  function showExample(library, name) {
    const code = el('pre', { class: 'code', tabIndex: 0, text: 'Loading…' });
    let text = '';
    const dialog = el('dialog', { class: 'dialog create' }, el('div', { class: 'dialog-body' },
      el('div', { class: 'dialog-title' }, el('h2', { text: name }), el('button', { type: 'button', class: 'button quiet', onclick: () => navigator.clipboard.writeText(text).then(() => toast('Code copied.'), () => toast('The browser did not allow copying.', 'bad')) }, icon('copy', 16), 'Copy'),
        el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
      el('p', { class: 'hint', text: `An example that comes with ${library.name}. It shows the order in which its functions are used.` }), code));
    dialog.addEventListener('close', () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
    api(`/api/arduino/library?project=${roomId}&name=${encodeURIComponent(library.name)}&example=${encodeURIComponent(name)}`)
      .then((answer) => { text = answer.code; code.replaceChildren(...codeLines(text)); }, (error) => { code.textContent = error.message; });
  }

  function ownRow(library) {
    const info = known.get(keyOf(library));
    const blocks = info?.classes.reduce((sum, entry) => sum + entry.methods.length, 0) || 0;
    const examples = info?.examples.length > 0 && el('button', { type: 'button', class: 'button quiet', 'aria-haspopup': 'menu', onclick: () => showMenu(examples, info.examples.slice(0, 12).map((name) => ({ label: name, run: () => showExample(library, name) }))) }, 'Examples');
    return el('li', {}, el('div', {}, el('b', { text: library.name }), el('p', { text: !info ? 'Not on the server any more. Add it again.' : [info.version, blocks ? `${blocks} blocks` : 'for C++ blocks', library.own && 'only in this project'].filter(Boolean).join(', ') })),
      examples, !viewing() && el('button', { type: 'button', class: 'button', onclick: async (event) => {
        event.currentTarget.disabled = true;
        try { await api(`/api/arduino/libraries?project=${roomId}&name=${encodeURIComponent(library.name)}`, { method: 'DELETE' }); } catch (error) { toast(error.message, 'bad'); }
      } }, 'Remove'));
  }

  function foundRow(library) {
    const note = el('p', { class: 'library-step', hidden: true, role: 'status' });
    const button = el('button', { type: 'button', class: 'button', disabled: has(library.name) || viewing(), onclick: async () => {
      button.disabled = true;
      note.hidden = false;
      note.className = 'library-step';
      try { await add({ name: library.name }, (text) => { note.textContent = text; }); note.hidden = true; button.textContent = 'Added'; } catch (error) {
        note.textContent = error.message;
        note.className = 'library-step form-error';
        button.disabled = false;
      }
    } }, has(library.name) ? 'Added' : 'Add');
    const facts = [library.version, library.author, library.installed ? 'on the server' : size(library.size)].filter(Boolean).join(', ');
    return el('li', {}, el('div', {}, library.website ? el('a', { href: library.website, target: '_blank', rel: 'noopener noreferrer', text: library.name }) : el('b', { text: library.name }), el('p', { text: library.about }), el('small', { text: facts }), note), button);
  }

  async function open(text = '') {
    const search = el('input', { type: 'search', name: 'filter-q', autocomplete: 'off', 'data-lpignore': 'true', 'data-1p-ignore': '', value: text, placeholder: 'Name, sensor or chip, or a GitHub link', 'aria-label': 'Search libraries', autocomplete: 'off', maxLength: 300 });
    const title = el('h3');
    const list = el('ul', { class: 'library-list' });
    const note = el('p', { class: 'hint', role: 'status' });
    let asked = 0;

    function showOwn() {
      title.textContent = 'In this project';
      list.replaceChildren(...mine.map(ownRow));
      note.textContent = mine.length ? '' : 'No extra libraries yet. The standard blocks add what they need by themselves.';
    }
    async function look() {
      const query = search.value.trim();
      const mark = asked += 1;
      if (!query) { showOwn(); return; }
      if (GITHUB.test(query)) {
        title.textContent = 'From GitHub';
        const name = /github\.com\/[\w.-]+\/([\w.-]+)/.exec(query)[1];
        const button = el('button', { type: 'button', class: 'button primary', disabled: viewing(), onclick: async () => {
          button.disabled = true;
          note.textContent = 'Downloading from GitHub…';
          try { await add({ github: query }); search.value = ''; showOwn(); } catch (error) { note.textContent = error.message; button.disabled = false; }
        } }, 'Add');
        list.replaceChildren(el('li', {}, el('div', {}, el('b', { text: name }), el('p', { text: 'The newest version, only for this project.' })), button));
        note.textContent = '';
        return;
      }
      title.textContent = 'Results';
      note.textContent = 'Searching…';
      try {
        const { libraries, total, listed } = await api(`/api/arduino/libraries?q=${encodeURIComponent(query)}`);
        if (mark !== asked) return;
        list.replaceChildren(...libraries.map(foundRow));
        list.scrollTop = 0;
        note.textContent = !total ? `None of the ${listed.toLocaleString('en')} libraries matches. Try the name of the chip, or paste a GitHub link.` : total > libraries.length ? `The best ${libraries.length} of ${total.toLocaleString('en')} matches.` : '';
      } catch (error) { if (mark === asked) { list.replaceChildren(); note.textContent = error.message; } }
    }
    let timer = null;
    search.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => void look(), 250); });
    refresh = () => { if (!search.value.trim()) showOwn(); };

    const file = el('input', { type: 'file', accept: '.zip', hidden: true, onchange: async () => {
      const [chosen] = file.files;
      file.value = '';
      if (!chosen) return;
      search.value = '';
      showOwn();
      note.textContent = `Sending ${chosen.name}…`;
      try {
        const { library } = await put(`/api/arduino/libraries?project=${roomId}&name=${encodeURIComponent(chosen.name)}`, chosen);
        toast(`${library.name} added. Its blocks are at the end of the list.`);
        note.textContent = '';
      } catch (error) { note.textContent = error.message; }
    } });
    const dialog = el('dialog', { class: 'dialog create libraries', 'aria-label': 'Libraries' }, el('div', { class: 'dialog-body' },
      el('div', { class: 'dialog-title' }, el('h2', { text: 'Libraries' }), el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
      el('div', { class: 'row' }, el('label', { class: 'search' }, icon('search', 16), search), !viewing() && el('button', { type: 'button', class: 'button', onclick: () => file.click() }, 'Use a .zip file'), file),
      title, list, note));
    dialog.addEventListener('close', () => { refresh = () => {}; dialog.remove(); });
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    document.body.append(dialog);
    dialog.showModal();
    await look();
    search.focus();
  }

  return { set, open };
}
