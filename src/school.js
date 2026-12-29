import './style.css';

document.documentElement.style.overflow = document.body.style.overflow = 'auto';
const root = document.querySelector('#school');
let projects = [];
let created = [];

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
};
const button = (label, run) => el('button', { type: 'button', className: 'button button-primary', onclick: async (event) => {
  const node = event.currentTarget;
  node.disabled = true;
  try { await run(); } finally { node.disabled = false; }
} }, label);
const toast = el('div', { className: 'toast', role: 'status' });
document.body.append(toast);
function notify(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 4000);
}
// Collapsible block that stays open across re-renders.
const opened = new Set();
function fold(key, title, ...children) {
  const node = el('details', { open: opened.has(key) }, el('summary', {}, title), ...children);
  node.ontoggle = () => (node.open ? opened.add(key) : opened.delete(key));
  return node;
}
function searchList(label, items, row) {
  const list = el('ul');
  const count = el('p');
  const search = input(label, { type: 'search' });
  const show = () => {
    const found = items.filter((x) => `${x.displayName} ${x.username}`.toLowerCase().includes(search.value.toLowerCase()));
    list.replaceChildren(...found.slice(0, 50).map(row));
    count.textContent = found.length > 50 ? `Showing 50 of ${found.length}. Search to narrow the list.` : '';
  };
  search.oninput = show;
  show();
  return el('div', {}, items.length > 8 && search, list, count);
}
const input = (label, props = {}, tag = 'input') => el(tag, { placeholder: label, ariaLabel: label, ...props });

async function api(path, body) {
  const response = await fetch(path, body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}
async function act(route, body) {
  try { await api(`/api/school/${route}`, body); await render(); notify('Saved.'); } catch (error) { notify(error.message); }
}
const ask = (label, question, route, body) => button(label, () => confirm(question) && act(route, body));
const late = (due, at) => due && at > new Date(`${due}T23:59:59`).getTime();
const stamp = (due, s) => `${s.project}, ${new Date(s.at).toLocaleString()}${late(due, s.at) ? ' (late)' : ''}`;
const graded = (s) => s.score === undefined ? '' : `Score: ${s.score}/100. ${s.feedback || ''}`;
function gradeForm(task, s) {
  const score = input('Score 0–100', { type: 'number', min: 0, max: 100, value: s.score ?? '' });
  const feedback = input('Feedback', { value: s.feedback || '' });
  return el('div', {}, score, feedback, button('Save grade',
    () => act('grade', { assignmentId: task.id, studentId: s.id, score: score.value, feedback: feedback.value })));
}
function accountRow(a) {
  const password = input('New password', { type: 'password', autocomplete: 'new-password' });
  const send = (action) => act('account', { userId: a.id, action, password: password.value });
  return el('li', {}, `${a.displayName} (${a.username}, ${a.type === 'teacher' ? 'teacher' : 'student'}${a.disabled ? ', disabled' : ''}) `,
    password, button('Reset password', () => confirm(`Reset the password for ${a.username}?`) && send('reset')),
    button(a.disabled ? 'Enable account' : 'Disable account', () => confirm(`Change access for ${a.username}?`) && send(a.disabled ? 'enable' : 'disable')));
}
function userForm(label, classId, kind) {
  const list = input('One per line: username, Full name', { rows: 4, cols: 32 }, 'textarea');
  return el('div', {}, list, button(label, async () => {
    try {
      created = (await api('/api/school/users', { classId, kind, list: list.value })).created;
      await render();
    } catch (error) { notify(error.message); }
  }));
}
function codeForm(classId) {
  const code = input('Custom code (empty = random)', { maxLength: 20 });
  return el('div', {}, code, button('Change code', () => confirm('The old code will stop working. Continue?') && act('code', { classId, code: code.value })));
}
const download = (task, studentId) => el('a', { href: `/api/school/submission?assignment=${task.id}&student=${studentId}` }, 'Download .sb3');
const heading = (task) => [el('h4', {}, task.title + (task.due ? ` (due ${task.due})` : '')), el('p', {}, task.instructions)];
const teacherSelect = (teachers, selected) => {
  const select = el('select', { ariaLabel: 'Teacher' }, ...teachers.map((t) => el('option', { value: t.id }, t.displayName)));
  if (selected) select.value = selected;
  return select;
};

function classCard(room, data) {
  const name = input('Class name', { value: room.name });
  const teacher = data.type === 'school' ? teacherSelect(data.teachers, room.teacher.id) : null;
  const title = input('Assignment title');
  const notes = input('Instructions', {}, 'textarea');
  const due = input('Due date', { type: 'date' });
  return el('section', {}, fold(room.id, `${room.name} (${room.students.length} students)`,
    el('p', {}, `Class code: ${room.code} · Teacher: ${room.teacher.displayName}`),
    fold(`${room.id}settings`, 'Class settings', codeForm(room.id),
      name, teacher, button('Save class', () => act('classes/update', { classId: room.id, name: name.value, teacherId: teacher?.value })),
      ask('Delete class', `Delete ${room.name} with its assignments and submissions?`, 'classes/delete', { classId: room.id })),
    fold(`${room.id}students`, `Students (${room.students.length})`,
    searchList('Search students', room.students, (s) => el('li', {}, `${s.displayName} (${s.username}) `,
      ask('Release', `Release ${s.displayName}?`, 'release', { classId: room.id, userId: s.id }))),
    room.students.length > 0 && ask('Release all (graduated)', `Release every student in ${room.name}?`, 'release', { classId: room.id, all: true }),
    userForm('Create student accounts', room.id)),
    el('h3', {}, 'Assignments'),
    ...room.assignments.map((task) => el('div', {}, ...heading(task),
      el('ul', {}, ...task.submissions.map((s) => el('li', {}, `${s.displayName}: ${stamp(task.due, s)} `, download(task, s.id), gradeForm(task, s)))),
      el('p', {}, `Not submitted: ${room.students.filter((s) => !task.submissions.some((x) => x.id === s.id)).map((s) => s.displayName).join(', ') || 'none'}`),
      ask('Delete assignment', `Delete "${task.title}" and its submissions?`, 'assignments/delete', { id: task.id }))),
    fold(`${room.id}new`, 'New assignment', title, due, notes,
    button('Give assignment', () => act('assignments', { classId: room.id, title: title.value, due: due.value, instructions: notes.value })))));
}

function studentTask(task) {
  const choice = el('select', { ariaLabel: 'Workspace to submit' }, ...projects.map((p) =>
    el('option', { value: p.id }, `${p.name}, edited ${new Date(p.updatedAt).toLocaleString()}`)));
  return el('section', {}, ...heading(task),
    task.submission && el('p', {}, `Submitted: ${stamp(task.due, task.submission)} `),
    task.submission && el('p', {}, graded(task.submission)),
    projects.length ? el('div', {}, choice, button(task.submission ? 'Submit again' : 'Submit',
      () => act('submit', { assignmentId: task.id, projectId: choice.value })))
      : el('p', {}, 'Create a workspace first, then submit it here.'));
}

async function render() {
  const data = await api('/api/school');
  projects = (await api('/api/projects')).projects.filter((p) => p.role !== 'viewer');
  const logo = document.querySelector('#logo').content.cloneNode(true);
  root.replaceChildren(el('header', { className: 'school-header' },
    el('a', { className: 'brand', href: '/' }, logo, "rsynzr's Scratch Collab"), el('nav', {}, el('a', { href: '/guide.html' }, 'Guide'), ' ', el('a', { href: '/' }, 'My workspaces'))), el('h1', {}, 'Classes and assignments'));
  const join = (label) => {
    const code = input(label);
    root.append(code, button(label, () => act('join', { code: code.value })));
  };
  if (data.type === 'school') {
    root.append(el('p', {}, `Teacher invite code: ${data.code}`), el('h2', {}, 'Teachers'),
      el('ul', {}, ...data.teachers.map((t) => el('li', {}, `${t.displayName} `,
        ask('Remove', `Remove ${t.displayName} from the school?`, 'remove-teacher', { userId: t.id })))));
  }
  if (data.type === 'school') root.append(codeForm(), el('h3', {}, 'New teacher accounts'), userForm('Create teacher accounts'),
    el('h3', {}, 'New personal accounts'), userForm('Create personal accounts', undefined, 'personal'));
  if (data.type === 'teacher') {
    if (data.school) root.append(el('p', {}, `School: ${data.school}`));
    else join('Join school with code');
  }
  if (data.type === 'teacher' || data.teachers.length) {
    const name = input('New class name');
    const teacher = data.type === 'school' ? teacherSelect(data.teachers) : null;
    root.append(el('div', {}, name, teacher, button('Create class', () => act('classes', { name: name.value, teacherId: teacher?.value }))));
  }
  const current = input('Current password', { type: 'password', autocomplete: 'current-password' });
  const next = input('New password (10+ characters)', { type: 'password', autocomplete: 'new-password' });
  root.append(fold('password', 'Change my password', current, next, button('Change password', async () => {
    try {
      await api('/api/auth/password', { current: current.value, password: next.value });
      current.value = next.value = '';
      notify('Password changed.');
    } catch (error) { notify(error.message); }
  })));
  if (created.length) {
    root.append(el('section', {}, el('h2', {}, 'New accounts'), el('p', {}, 'Copy these now. Passwords are shown only once.'),
      el('textarea', { readOnly: true, rows: Math.min(created.length + 1, 20), cols: 40, value: created.map((c) => `${c.username}, ${c.password}`).join('\n') }),
      el('p', {}, el('a', { download: 'accounts.csv', href: `data:text/csv,${encodeURIComponent(['username,password', ...created.map((c) => `${c.username},${c.password}`)].join('\n'))}` }, 'Download CSV'))));
    created = [];
  }
  if (data.accounts.length) root.append(el('section', {}, fold('accounts', `Accounts (${data.accounts.length})`, searchList('Search accounts', data.accounts, accountRow))));
  root.append(...data.classes.map((room) => classCard(room, data)));
  if (data.type === 'personal') {
    if (!data.myClass) join('Join class with code');
    else root.append(el('h2', {}, `${data.myClass.name} · ${data.myClass.teacher}`), ...data.myClass.assignments.map(studentTask));
  }
}

render().catch((error) => root.replaceChildren(el('p', {}, error.message), el('a', { href: '/' }, 'Log in first')));
