// The to-do list of a workspace: tick tasks off, and describe what they are about.
import { api } from './api.js';
import { ask, el, icon, toast } from './ui.js';

export function createTodos({ roomId, viewing, changed = () => {} }) {
  const base = `/api/projects/${roomId}/todos`;
  let todos = [];
  let draw = () => {};

  function set(list) {
    todos = list;
    changed(todos.filter((todo) => !todo.done).length);
    draw();
  }
  const load = async () => set((await api(base)).todos);
  async function send(path, options) {
    try { set((await api(path, options)).todos); return true; } catch (error) { toast(error.message, 'bad'); draw(); return false; }
  }

  function open() {
    let editing = null; // id of the task in the form, or null for a new one
    const title = el('input', { maxLength: 120, required: true, placeholder: 'What needs to be done?', 'aria-label': 'Task' });
    const description = el('textarea', { rows: 3, maxLength: 2000, placeholder: 'Description (optional)', 'aria-label': 'Description' });
    const submit = el('button', { type: 'submit', class: 'button primary' }, 'Add task');
    const cancel = el('button', { type: 'button', class: 'button', hidden: true, onclick: () => fill(null) }, 'Cancel');
    function fill(todo) {
      editing = todo?.id || null;
      title.value = todo?.title || '';
      description.value = todo?.description || '';
      submit.textContent = todo ? 'Save' : 'Add task';
      cancel.hidden = !todo;
    }
    const form = el('form', { class: 'todo-form', onsubmit: async (event) => {
      event.preventDefault();
      submit.disabled = true;
      const body = { title: title.value, description: description.value };
      if (await send(editing ? `${base}/${editing}` : base, { body, method: editing ? 'PATCH' : 'POST' })) { fill(null); title.focus(); }
      submit.disabled = false;
    } }, title, description, el('div', { class: 'dialog-actions' }, cancel, submit));
    const rows = el('ul', { class: 'todo-list' });
    const note = el('p', { class: 'hint', role: 'status' });

    draw = () => {
      const read = viewing();
      form.hidden = read;
      rows.replaceChildren(...todos.map((todo) => el('li', { class: todo.done ? 'done' : '' },
        el('input', { type: 'checkbox', checked: todo.done, disabled: read, 'aria-label': `Done: ${todo.title}`, onchange: (event) => void send(`${base}/${todo.id}`, { method: 'PATCH', body: { done: event.target.checked } }) }),
        el('div', {}, el('b', { text: todo.title }), todo.description && el('p', { text: todo.description }),
          el('small', { text: todo.done && todo.doneBy ? `Done by @${todo.doneBy}` : `Added by @${todo.by}` })),
        !read && el('button', { type: 'button', class: 'link', onclick: () => { fill(todo); title.focus(); } }, 'Edit'),
        !read && el('button', { type: 'button', class: 'link', onclick: async () => {
          if (await ask({ title: 'Delete this task?', text: todo.title, action: 'Delete', danger: true })) await send(`${base}/${todo.id}`, { method: 'DELETE' });
        } }, 'Delete'))));
      note.textContent = todos.length ? `${todos.filter((todo) => todo.done).length} of ${todos.length} done` : 'No tasks yet.';
    };

    const dialog = el('dialog', { class: 'dialog create', 'aria-label': 'To-do list' }, el('div', { class: 'dialog-body' },
      el('div', { class: 'dialog-title' }, el('h2', { text: 'To-do list' }), el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
      note, rows, form));
    dialog.addEventListener('close', () => { dialog.remove(); draw = () => {}; });
    document.body.append(dialog);
    draw();
    dialog.showModal();
    load().catch((error) => toast(error.message, 'bad'));
  }

  return { open, load, set };
}
