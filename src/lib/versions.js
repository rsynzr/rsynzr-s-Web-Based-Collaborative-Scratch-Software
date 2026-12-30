// The history of a workspace: look back, name a moment, or go back to it.
import { api } from './api.js';
import { ask, askText, el, icon, toast } from './ui.js';

const day = (time) => {
  const date = new Date(time);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / 86_400_000);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
};

export async function openVersions({ roomId, session, viewing }) {
  const list = el('div', { class: 'versions' });
  const dialog = el('dialog', { class: 'dialog', 'aria-label': 'Version history' }, el('div', { class: 'dialog-body' },
    el('div', { class: 'dialog-title' }, el('h2', { text: 'Version history' }), el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => dialog.close() }, icon('close'))),
    el('p', { class: 'hint', text: 'Every edit is saved at once. These are moments you can go back to: many from today, fewer from longer ago. Named ones stay.' }), list,
    !viewing && el('div', { class: 'dialog-actions' }, el('button', { type: 'button', class: 'button', onclick: async () => {
      const note = await askText({ title: 'Name this moment', label: 'Name', action: 'Save', maxLength: 60 });
      if (!note) return;
      if (await session.saveVersion(note)) await show(); else toast('That did not work, because someone is editing right now. Try again.', 'bad');
    } }, 'Name the current version'))));

  async function show() {
    const { versions } = await api(`/api/projects/${roomId}/versions`);
    const days = Map.groupBy(versions, ({ at }) => day(at));
    list.replaceChildren(...[...days].flatMap(([name, items]) => [el('h3', { text: name }), el('ul', {}, items.map((version) => el('li', {},
      el('time', { text: new Date(version.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }),
      el('div', {}, el('b', { text: version.note || '' }), el('span', { text: version.by })),
      version.current ? el('span', { class: 'member-role', text: 'Now' }) : [
        el('a', { class: 'button quiet', href: `/api/projects/${roomId}/file?version=${version.id}`, download: '' }, 'Download'),
        !viewing && el('button', { type: 'button', class: 'button', onclick: async () => {
          if (!(await ask({ title: 'Go back to this version?', text: 'Everyone in the workspace gets it. What is there now stays in this list.', action: 'Go back' }))) return;
          try { await api(`/api/projects/${roomId}/restore`, { body: { version: version.id } }); dialog.close(); toast('The older version is open again.'); } catch (error) { toast(error.message, 'bad'); }
        } }, 'Go back')])))]));
    if (!versions.length) list.replaceChildren(el('p', { class: 'nothing', text: 'Nothing is saved yet.' }));
  }
  try { await show(); } catch (error) { toast(error.message, 'bad'); return; }
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}
