// Classes, assignments and accounts. Which parts appear depends on the kind of account.
import './style.css';
import { api } from './lib/api.js';
import { ask, el, icon, toast } from './lib/ui.js';

const root = document.querySelector('#school');
let projects = [];
let created = null;

// ---- small parts ------------------------------------------------------------------------------
async function act(route, body, done = 'Saved.') {
  try { await api(`/api/school/${route}`, { body }); await render(); toast(done); } catch (error) { toast(error.message, 'bad'); }
}
const button = (label, run, kind = '') => el('button', { type: 'button', class: `button ${kind}`, onclick: async (event) => {
  const node = event.currentTarget;
  node.disabled = true;
  try { await run(); } finally { node.disabled = false; }
} }, label);
const sure = (label, question, action, run) => button(label, async () => { if (await ask({ ...question, action, danger: true })) await run(); });
/** A labelled field. Returns [label, control] so that it can be placed in a form. */
let count = 0;
function field(label, props = {}, tag = 'input', ...children) {
  const id = `field-${count += 1}`;
  const control = el(tag, { id, ...props }, ...children);
  return Object.assign(el('div', { class: 'field' }, el('label', { for: id, text: label }), control), { control });
}
const form = (submit, ...children) => el('form', { class: 'fields', onsubmit: (event) => { event.preventDefault(); void submit(); } }, ...children);
const send = (label) => el('button', { type: 'submit', class: 'button primary' }, label);

// Sections that stay open when the page is drawn again.
const opened = new Set(location.hash ? [location.hash.slice(1)] : []);
function fold(key, title, ...children) {
  const node = el('details', { id: key, open: opened.has(key) }, el('summary', { text: title }), el('div', { class: 'fold' }, ...children));
  node.addEventListener('toggle', () => (node.open ? opened.add(key) : opened.delete(key)));
  return node;
}
const people = (user) => el('span', { class: 'person' }, el('b', { text: user.displayName }), el('small', { text: `@${user.username}` }));
function searchList(label, items, row) {
  const list = el('ul', { class: 'rows' });
  const note = el('p', { class: 'hint' });
  const search = el('input', { type: 'search', name: 'filter-q', autocomplete: 'off', 'data-lpignore': 'true', 'data-1p-ignore': '', placeholder: label, 'aria-label': label, autocomplete: 'off' });
  const show = () => {
    const found = items.filter((item) => `${item.displayName} ${item.username}`.toLowerCase().includes(search.value.trim().toLowerCase()));
    list.replaceChildren(...found.slice(0, 50).map(row));
    note.textContent = found.length > 50 ? `Showing 50 of ${found.length}. Search to find the others.` : '';
  };
  search.addEventListener('input', show);
  show();
  return el('div', {}, items.length > 8 && el('div', { class: 'search' }, icon('search', 16), search), list, note);
}
function code(value) {
  return el('span', { class: 'code-word' }, value, el('button', { type: 'button', class: 'button quiet square', title: 'Copy the code', 'aria-label': 'Copy the code', onclick: () => navigator.clipboard.writeText(value).then(() => toast('Code copied.'), () => toast('The browser did not allow copying.', 'bad')) }, icon('copy', 16)));
}
function codeForm(classId) {
  const wanted = field('New code (leave empty for a random one)', { maxLength: 20, autocomplete: 'off' });
  return form(async () => {
    if (await ask({ title: 'Change the code?', text: 'The old code stops working. People who are in already stay.', action: 'Change code' })) await act('code', { classId, code: wanted.control.value });
  }, wanted, el('button', { type: 'submit', class: 'button' }, 'Change code'));
}
function userForm(label, classId, kind) {
  const list = field('One person on each line: username, full name', { rows: 4, spellcheck: false, placeholder: 'amy_7b, Amy Wong' }, 'textarea');
  return form(async () => {
    try {
      created = (await api('/api/school/users', { body: { classId, kind, list: list.control.value } })).created;
      await render();
      root.querySelector('.new-accounts')?.scrollIntoView({ block: 'center' });
    } catch (error) { toast(error.message, 'bad'); }
  }, list, send(label));
}
const teacherSelect = (teachers, selected) => {
  const node = field('Teacher', {}, 'select', ...teachers.map((teacher) => el('option', { value: teacher.id, text: teacher.displayName })));
  if (selected) node.control.value = selected;
  return node;
};

// ---- assignments ------------------------------------------------------------------------------
const endOf = (due) => new Date(`${due}T23:59:59`).getTime();
const when = (time) => new Date(time).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dueText = (due) => (due ? `Hand in by ${new Date(`${due}T12:00`).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}` : 'No end date');
const late = (task, submission) => task.due && submission.at > endOf(task.due);

function handedIn(task, submission) {
  const score = field('Score, 0 to 100', { type: 'number', min: 0, max: 100, value: submission.score ?? '', required: true });
  const feedback = field('Feedback', { value: submission.feedback || '', maxLength: 1000 });
  return el('li', { class: 'handed-in' }, people(submission), el('span', { class: 'grow' }, `${submission.project}, ${when(submission.at)}`, late(task, submission) && el('b', { class: 'late', text: ' late' })),
    el('a', { class: 'button', href: `/api/school/submission?assignment=${task.id}&student=${submission.id}` }, icon('download', 16), 'Download'),
    form(() => act('grade', { assignmentId: task.id, studentId: submission.id, score: score.control.value, feedback: feedback.control.value }, 'Grade saved.'), score, feedback, el('button', { type: 'submit', class: 'button' }, 'Save grade')));
}

function classTask(room, task) {
  const missing = room.students.filter((student) => !task.submissions.some((submission) => submission.id === student.id));
  return fold(`task-${task.id}`, `${task.title} (${task.submissions.length} of ${room.students.length} handed in)`, el('p', { class: 'hint', text: dueText(task.due) }), task.instructions && el('p', { class: 'instructions', text: task.instructions }),
    el('ul', { class: 'rows' }, task.submissions.map((submission) => handedIn(task, submission))),
    missing.length > 0 && el('p', { text: `Still to come: ${missing.map((student) => student.displayName).join(', ')}` }),
    sure('Delete assignment', { title: `Delete “${task.title}”?`, text: 'Everything that was handed in for it is deleted too.' }, 'Delete assignment', () => act('assignments/delete', { id: task.id }, 'Assignment deleted.')));
}

function studentTask(task) {
  const choice = field('Workspace', {}, 'select', ...projects.map((project) => el('option', { value: project.id, text: project.name })));
  const { submission } = task;
  return el('article', { class: 'task' }, el('h3', { text: task.title }), el('p', { class: 'hint', text: dueText(task.due) }), task.instructions && el('p', { class: 'instructions', text: task.instructions }),
    submission && el('p', {}, `You handed in `, el('b', { text: submission.project }), ` on ${when(submission.at)}.`, late(task, submission) && el('b', { class: 'late', text: ' Late.' })),
    submission?.score !== undefined && el('p', { class: 'grade' }, el('b', { text: `${submission.score} / 100` }), submission.feedback && ` ${submission.feedback}`),
    projects.length ? form(() => act('submit', { assignmentId: task.id, projectId: choice.control.value }, 'Handed in.'), choice, send(submission ? 'Hand in again' : 'Hand in')) : el('p', { text: 'Make a workspace first. Then you can hand it in here.' }));
}

// ---- classes and accounts ---------------------------------------------------------------------
function classSection(room, data) {
  const name = field('Class name', { value: room.name, required: true, maxLength: 48 });
  const teacher = data.type === 'school' ? teacherSelect(data.teachers, room.teacher.id) : null;
  const title = field('Title', { required: true, maxLength: 80 });
  const due = field('Hand in by', { type: 'date' });
  const notes = field('Instructions', { rows: 3, maxLength: 2000 }, 'textarea');
  return el('section', { class: 'class' }, el('div', { class: 'class-title' }, el('h2', { text: room.name }), el('p', {}, 'Class code ', code(room.code)), data.type === 'school' && el('p', { class: 'hint', text: `Teacher: ${room.teacher.displayName}` })),
    room.assignments.map((task) => classTask(room, task)),
    fold(`new-${room.id}`, 'New assignment', form(() => act('assignments', { classId: room.id, title: title.control.value, due: due.control.value, instructions: notes.control.value }, 'Assignment given.'), title, due, notes, send('Give assignment'))),
    fold(`students-${room.id}`, `Students (${room.students.length})`,
      room.students.length ? searchList('Find a student', room.students, (student) => el('li', {}, people(student), el('span', { class: 'grow' }), sure('Remove', { title: `Remove ${student.displayName} from this class?`, text: 'The account and its projects stay.' }, 'Remove', () => act('release', { classId: room.id, userId: student.id })))) : el('p', { text: 'Nobody yet. Give your students the class code, or make accounts for them.' }),
      el('h4', { text: 'Make student accounts' }), userForm('Make accounts', room.id),
      room.students.length > 0 && sure('Remove all students', { title: `Remove all ${room.students.length} students?`, text: 'For example when a class graduates. Their accounts and projects stay.' }, 'Remove all', () => act('release', { classId: room.id, all: true }))),
    fold(`settings-${room.id}`, 'Class settings', form(() => act('classes/update', { classId: room.id, name: name.control.value, teacherId: teacher?.control.value }), name, teacher, el('button', { type: 'submit', class: 'button' }, 'Save')), codeForm(room.id),
      sure('Delete class', { title: `Delete ${room.name}?`, text: 'Its assignments and everything handed in are deleted too.' }, 'Delete class', () => act('classes/delete', { classId: room.id }, 'Class deleted.'))));
}

function accountRow(account) {
  const password = field('New password', { type: 'password', autocomplete: 'new-password', minLength: 10, required: true });
  return el('li', {}, people(account), el('span', { class: 'grow', text: `${account.type === 'teacher' ? 'Teacher' : 'Student'}${account.disabled ? ', switched off' : ''}` }),
    form(async () => { if (await ask({ title: `Set a new password for ${account.displayName}?`, text: 'They are logged out everywhere.', action: 'Set password' })) await act('account', { userId: account.id, action: 'reset', password: password.control.value }, 'Password changed.'); }, password, el('button', { type: 'submit', class: 'button' }, 'Set password')),
    button(account.disabled ? 'Switch on' : 'Switch off', async () => {
      if (account.disabled || await ask({ title: `Switch off ${account.displayName}’s account?`, text: 'They cannot log in until you switch it on again. Nothing is deleted.', action: 'Switch off', danger: true })) await act('account', { userId: account.id, action: account.disabled ? 'enable' : 'disable' });
    }));
}

function newAccounts() {
  const text = created.map((account) => `${account.username}, ${account.password}`).join('\n');
  const csv = `data:text/csv,${encodeURIComponent(['username,password', ...created.map((account) => `${account.username},${account.password}`)].join('\n'))}`;
  return el('section', { class: 'new-accounts' }, el('h2', { text: `${created.length} new account${created.length === 1 ? '' : 's'}` }), el('p', { text: 'Copy the passwords now. They are shown only this once.' }),
    el('textarea', { readOnly: true, rows: Math.min(created.length + 1, 14), value: text, 'aria-label': 'Usernames and passwords' }), el('a', { class: 'button', download: 'accounts.csv', href: csv }, icon('download', 16), 'Download as a table (.csv)'));
}

const joinForm = (title, text) => {
  const wanted = field('Code', { required: true, maxLength: 20, autocapitalize: 'characters', autocomplete: 'off', spellcheck: false });
  return el('section', {}, el('h2', { text: title }), el('p', { text }), form(() => act('join', { code: wanted.control.value }, 'You are in.'), wanted, send('Join')));
};

function passwordFold() {
  const current = field('Current password', { type: 'password', autocomplete: 'current-password', required: true });
  const next = field('New password, at least 10 characters', { type: 'password', autocomplete: 'new-password', minLength: 10, required: true });
  return fold('password', 'Change my password', form(async () => {
    try {
      await api('/api/auth/password', { body: { current: current.control.value, password: next.control.value } });
      current.control.value = next.control.value = '';
      toast('Password changed. Other devices are logged out.');
    } catch (error) { toast(error.message, 'bad'); }
  }, current, next, send('Change password')));
}

async function render() {
  const [data, own] = await Promise.all([api('/api/school'), api('/api/projects')]);
  projects = own.projects.filter((project) => project.role !== 'viewer');
  const parts = [el('h1', { text: 'Classes' })];
  if (created) { parts.push(newAccounts()); created = null; }
  if (data.type === 'personal') {
    if (data.myClass) parts.push(el('section', {}, el('h2', { text: data.myClass.name }), el('p', { class: 'hint', text: `Teacher: ${data.myClass.teacher}` }), data.myClass.assignments.length ? data.myClass.assignments.map(studentTask) : el('p', { text: 'No assignments yet.' })));
    else parts.push(joinForm('Join a class', 'Your teacher has a code for you.'));
  }
  if (data.type === 'school') {
    parts.push(el('section', {}, el('h2', { text: 'Teachers' }), el('p', {}, 'Teachers join your school with this code: ', code(data.code)),
      data.teachers.length > 0 && el('ul', { class: 'rows' }, data.teachers.map((teacher) => el('li', {}, people(teacher), el('span', { class: 'grow' }), sure('Remove', { title: `Remove ${teacher.displayName} from the school?` }, 'Remove', () => act('remove-teacher', { userId: teacher.id }))))),
      fold('new-teachers', 'Make teacher accounts', userForm('Make accounts')), fold('new-personal', 'Make personal accounts', userForm('Make accounts', undefined, 'personal')), fold('school-code', 'Change the teacher code', codeForm())));
  }
  if (data.type === 'teacher') parts.push(data.school ? el('p', { text: `School: ${data.school}` }) : fold('join-school', 'Join a school', joinForm('Join a school', 'Ask your school administrator for the teacher code. You can also work without a school.')));
  parts.push(...data.classes.map((room) => classSection(room, data)));
  if (data.type === 'teacher' || data.teachers.length) {
    const name = field('Class name', { required: true, maxLength: 48 });
    const teacher = data.type === 'school' ? teacherSelect(data.teachers) : null;
    parts.push(el('section', {}, el('h2', { text: data.classes.length ? 'Another class' : 'Your first class' }), form(() => act('classes', { name: name.control.value, teacherId: teacher?.control.value }, 'Class made.'), name, teacher, send('Make class'))));
  }
  if (data.accounts.length) parts.push(el('section', {}, el('h2', { text: 'Accounts' }), fold('accounts', `${data.accounts.length} accounts that you look after`, searchList('Find an account', data.accounts, accountRow))));
  parts.push(el('section', {}, el('h2', { text: 'My account' }), passwordFold()));
  const at = scrollY;
  root.replaceChildren(...parts.flat().filter(Boolean));
  scrollTo(0, at);
}

try {
  await render();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
} catch (error) {
  root.replaceChildren(el('h1', { text: 'Classes' }), el('p', { text: error.status === 401 ? 'Log in to see your classes.' : error.message }), el('a', { class: 'button primary', href: '/' }, error.status === 401 ? 'Log in' : 'Back to workspaces'));
}
