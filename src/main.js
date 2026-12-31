import './lib/update.js';
// The app around the editors: accounts, the list of workspaces, and the bar on top of an open workspace.
import './style.css';
import { api } from './lib/api.js';
import { drawStack } from './lib/block-art.js';
import { createCollab } from './lib/collab.js';
import { createTodos } from './lib/todos.js';
import { arrive, forgetFailover, watchServers } from './lib/failover.js';
import { openAppearance, ago, ask, askText, avatar, el, fillIcons, icon, showMenu, toast } from './lib/ui.js';
import { openVersions } from './lib/versions.js';

const $ = (selector) => document.querySelector(selector);
const KINDS = {
  scratch: { name: 'Scratch', art: [{ c: '#FFBF00', w: 3, d: 0 }, { c: '#4C97FF', w: 3, d: 0 }, { c: '#FFAB19', w: 2, d: 0 }, { c: '#9966FF', w: 3, d: 1 }, { c: '#CF63CF', w: 2, d: 1 }] },
  arduino: { name: 'Arduino', art: [{ c: '#FFBF00', w: 4, d: 0 }, { c: '#FFAB19', w: 2, d: 0 }, { c: '#9966FF', w: 4, d: 1 }, { c: '#3584E4', w: 3, d: 1 }, { c: '#3FA3CF', w: 4, d: 0 }] }
};
let user = null;
let moveTargets = []; // servers that workspaces can be moved to
let hasUnsaved = () => false;

function showScreen(name) {
  for (const id of ['landing', 'dashboard', 'workspace']) $(`#${id}`).hidden = id !== name;
}
const home = () => location.assign(location.pathname);

// ---- accounts ---------------------------------------------------------------------------------
let registering = false;
function setRegistering(on) {
  registering = on;
  $('#auth-title').textContent = on ? 'Create an account' : 'Log in';
  $('#auth-submit').textContent = on ? 'Create account' : 'Log in';
  $('#auth-switch-text').textContent = on ? 'Already have one?' : 'New here?';
  $('#auth-switch').textContent = on ? 'Log in' : 'Create an account';
  document.querySelectorAll('.only-register').forEach((node) => { node.hidden = !on; });
  $('#auth-password').autocomplete = on ? 'new-password' : 'current-password';
  showPassword(false);
  $('#auth-error').textContent = '';
}
function showPassword(on) {
  $('#auth-password').type = on ? 'text' : 'password';
  $('#auth-show').textContent = on ? 'Hide' : 'Show';
}
$('#auth-switch').addEventListener('click', () => { setRegistering(!registering); $('#auth-username').focus(); });
$('#auth-show').addEventListener('click', () => showPassword($('#auth-password').type === 'password'));
$('#auth-type').addEventListener('change', () => { $('#school-code-field').hidden = $('#auth-type').value !== 'school'; });
$('#auth-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('#auth-error').textContent = '';
  $('#auth-submit').disabled = true;
  try {
    const result = await api(`/api/auth/${registering ? 'register' : 'login'}`, {
      body: {
        username: $('#auth-username').value, password: $('#auth-password').value, displayName: $('#auth-display-name').value,
        type: $('#auth-type').value, schoolCode: $('#auth-school-code').value
      }
    });
    await enter(result.user);
  } catch (error) {
    $('#auth-error').textContent = error.message;
  } finally {
    $('#auth-submit').disabled = false;
  }
});
async function logOut() {
  await api('/api/auth/logout', { method: 'POST', body: {} }).catch((error) => toast(error.message, 'bad'));
  await forgetFailover();
  home();
}

// ---- list of workspaces -----------------------------------------------------------------------
let projects = [];
let filter = '';
let shown = '';

function projectCard(project) {
  const kind = KINDS[project.kind] ? project.kind : 'scratch';
  const link = el('a', { class: 'card-link', href: `/?room=${project.id}` }, project.name);
  const more = el('button', { type: 'button', class: 'button quiet square', 'aria-label': `Options for ${project.name}`, 'aria-haspopup': 'menu', onclick: () => showMenu(more, projectMenu(project)) }, icon('more'));
  const people = project.memberCount === 1 ? 'Only you' : `${project.memberCount} people`;
  const owner = project.role === 'owner' ? people : project.role === 'viewer' ? `${project.owner} lets you look` : `Shared by ${project.owner}`;
  return el('article', { class: `project kind-${kind}` },
    el('div', { class: 'paper' }, project.preview?.length ? drawStack(project.preview, 19) : el('span', { class: 'paper-empty', text: 'No blocks yet' })),
    el('div', { class: 'project-text' }, el('h2', {}, link), more,
      el('p', { text: `${kind === 'arduino' ? project.board || 'Arduino' : 'Scratch'}, edited ${ago(project.updatedAt)}` }), el('p', { text: owner })));
}

async function act(work, done) {
  try { await work(); if (done) toast(done); await loadProjects(); } catch (error) { toast(error.message, 'bad'); }
}
function projectMenu(project) {
  const path = `/api/projects/${project.id}`;
  return [
    { label: 'Open in a new tab', icon: 'open', run: () => window.open(`/?room=${project.id}`, '_blank', 'noopener') },
    project.role !== 'viewer' && { label: 'Rename', icon: 'edit', run: async () => {
      const name = await askText({ title: 'Rename workspace', label: 'Name', value: project.name, action: 'Rename' });
      if (name) await act(() => api(path, { method: 'PATCH', body: { name } }));
    } },
    { label: 'Make a copy', icon: 'copy', run: () => act(() => api(`${path}/duplicate`, { body: {} }), 'Copied. The copy is only yours.') },
    ...(project.role === 'owner' ? moveTargets.map((server) => ({ label: `Move to server ${server}`, icon: 'open', run: async () => {
      if (await ask({ title: `Move “${project.name}” to server ${server}?`, text: `It leaves this server, with its history. Members find it on server ${server}.`, action: 'Move workspace' })) {
        await act(() => api('/api/cluster/move', { body: { project: project.id, to: server } }), `Moved to server ${server}.`);
      }
    } })) : []),
    null,
    project.role === 'owner' ? { label: 'Delete', icon: 'trash', danger: true, run: async () => {
      const others = project.memberCount > 1 ? ` The other ${project.memberCount - 1} ${project.memberCount === 2 ? 'person loses' : 'people lose'} it too.` : '';
      if (await ask({ title: `Delete “${project.name}”?`, text: `This cannot be undone.${others}`, action: 'Delete workspace', danger: true })) await act(() => api(path, { method: 'DELETE' }), 'Workspace deleted.');
    } } : { label: 'Leave', icon: 'leave', danger: true, run: async () => {
      if (await ask({ title: `Leave “${project.name}”?`, text: 'You need a new invitation to come back.', action: 'Leave workspace', danger: true })) await act(() => api(`${path}/members/${user.id}`, { method: 'DELETE' }));
    } }
  ].filter((item) => item !== false);
}

function showProjects() {
  const words = $('#project-search').value.trim().toLowerCase();
  const list = projects.filter((project) => (!filter || project.kind === filter) && project.name.toLowerCase().includes(words));
  $('#project-grid').replaceChildren(...list.map(projectCard), ...(projects.length && !list.length ? [el('p', { class: 'nothing', text: 'No workspace matches.' })] : []));
  $('#first-steps').hidden = projects.length > 0;
  $('#filters').hidden = projects.length < 2;
}

async function loadProjects() {
  const [projectResult, invitationResult] = await Promise.all([api('/api/projects'), api('/api/invitations')]);
  // The list refreshes by itself; leave the page alone when nothing changed.
  const now = JSON.stringify([projectResult, invitationResult, projectResult.projects.map((project) => ago(project.updatedAt))]);
  if (now === shown) return;
  shown = now;
  projects = projectResult.projects;
  showProjects();
  const { invitations } = invitationResult;
  $('#invitations').hidden = !invitations.length;
  $('#invitations').replaceChildren(...invitations.map((invitation) => {
    const answer = (accept) => () => act(() => api(`/api/invitations/${invitation.id}/${accept ? 'accept' : 'decline'}`, { body: {} }), accept && `“${invitation.projectName}” is now in your list.`);
    return el('article', {}, el('p', {}, el('b', { text: `@${invitation.invitedBy}` }), ` invites you to ${invitation.role === 'viewer' ? 'look at' : 'work on'} `, el('b', { text: invitation.projectName }), ` (${KINDS[invitation.kind]?.name || 'Scratch'}).`),
      el('div', { class: 'row' }, el('button', { type: 'button', class: 'button primary', onclick: answer(true) }, 'Accept'), el('button', { type: 'button', class: 'button', onclick: answer(false) }, 'Decline')));
  }));
}

$('#project-search').addEventListener('input', showProjects);
document.querySelectorAll('#filters [data-kind]').forEach((button) => button.addEventListener('click', () => {
  filter = button.dataset.kind;
  document.querySelectorAll('#filters [data-kind]').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
  showProjects();
}));
$('#account-button').addEventListener('click', async () => {
  const { peers } = await api('/api/federation/peers').catch(() => ({ peers: [] }));
  showMenu($('#account-button'), [
    { label: 'Appearance', icon: 'sliders', run: openAppearance },
  ...peers.map((name) => ({ label: `Go to server ${name}`, icon: 'open', run: () => location.assign(`/api/federation/go?to=${name}`) })),
  { label: 'Change password', icon: 'edit', run: () => location.assign('/school.html#password') },
  { label: 'Log out', icon: 'leave', run: logOut }
  ]);
});

// ---- creating a workspace ---------------------------------------------------------------------
let examples = [];
let board = 'uno';
let boards = null; // the list of 850 boards is only loaded when it is needed
async function openCreate(kind = 'scratch') {
  const dialog = $('#create-dialog');
  if (!examples.length) {
    ({ EXAMPLES: examples } = await import('./arduino/examples.js'));
    boards = await import('./arduino/board-picker.js');
    $('#create-examples').append(...examples.map(({ id, name, about }, i) => el('label', {}, el('input', { type: 'radio', name: 'example', value: id, defaultChecked: i === 0 }), el('span', {}, el('b', { text: name }), el('small', { text: about })))));
  }
  $('#create-form').reset();
  board = 'uno';
  $('#create-board').textContent = boards.boardName(board);
  $('#create-error').textContent = '';
  $(`#create-form [value="${kind}"]`).checked = true;
  showKind();
  dialog.showModal();
}
function showKind() {
  const kind = $('#create-form').elements.kind.value;
  $('#arduino-options').hidden = kind !== 'arduino';
  const example = examples.find(({ id }) => id === $('#create-form').elements.example?.value);
  $('#create-name').placeholder = kind === 'scratch' ? 'My game' : example && example.id !== 'blank' ? example.name : 'My gadget';
}
$('#create-form').addEventListener('change', showKind);
$('#create-board').addEventListener('click', async () => {
  board = await boards.chooseBoard(board) || board;
  $('#create-board').textContent = boards.boardName(board);
});
$('#create-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const kind = event.target.elements.kind.value;
  $('#create-submit').disabled = true;
  try {
    const example = examples.find(({ id }) => id === event.target.elements.example.value);
    const { project } = await api('/api/projects', {
      body: { kind, name: $('#create-name').value.trim() || $('#create-name').placeholder, ...(kind === 'arduino' && { board, state: example.state }) }
    });
    location.assign(`/?room=${project.id}`);
  } catch (error) {
    $('#create-error').textContent = error.message;
    $('#create-submit').disabled = false;
  }
});
$('#create-button').addEventListener('click', () => void openCreate());
document.querySelectorAll('[data-create]').forEach((button) => button.addEventListener('click', () => void openCreate(button.dataset.create)));
document.querySelectorAll('dialog [data-close]').forEach((button) => button.addEventListener('click', () => button.closest('dialog').close()));

// ---- an open workspace ------------------------------------------------------------------------
const STATUS = {
  loading: ['Opening…', ''], saved: ['Saved', 'good'], saving: ['Saving…', ''], offline: ['Offline, changes wait here', 'bad'],
  viewing: ['You can look, not change', ''], waiting: ['Waiting for the owner to open it first', '']
};

async function openWorkspace(roomId, invite) {
  const project = await api(`/api/projects/${roomId}`).catch((error) => {
    if (!invite) throw error;
    return api(`/api/projects/${roomId}/join`, { body: { invite } });
  }).then((result) => result.project);
  history.replaceState(null, '', `${location.pathname}?room=${roomId}`);
  showScreen('workspace');
  const name = $('#project-name');
  let { role } = project;
  let session = null;

  const renamed = (value) => {
    if (!value) return;
    project.name = value;
    if (document.activeElement !== name) name.value = value;
    document.title = `${value} · Scratch Collab`;
    fitName();
  };
  const fitName = () => { name.style.width = `calc(${Math.max(5, Math.min(34, name.value.length))}ch + 34px)`; };
  let timer = null;
  const setStatus = (id) => {
    const [text, tone] = STATUS[id];
    // "Saving" flashes by dozens of times while building, so it only shows when it takes a moment.
    clearTimeout(timer);
    const show = () => { $('#status').textContent = text; $('#status').className = `status ${tone}`; };
    if (id === 'saving') timer = setTimeout(show, 700); else show();
    if (id !== 'loading') $('#loading').hidden = true;
  };
  const showRole = () => {
    name.readOnly = role === 'viewer';
    document.querySelectorAll('.owner-only').forEach((node) => { node.hidden = role !== 'owner'; });
  };

  const todos = createTodos({ roomId, viewing: () => role === 'viewer', changed: (left) => {
    $('#todo-badge').textContent = left;
    $('#todo-badge').hidden = !left;
  } });
  $('#todo-button').addEventListener('click', () => todos.open());
  const collab = createCollab({
    roomId, user, setStatus,
    onOpen(message) {
      todos.load().catch((error) => console.warn('To-do list:', error.message));
      renamed(message.projectName);
      if (message.role && message.role !== role) { role = message.role; showRole(); session.roleChanged(); }
      session.opened(message);
    },
    onLost: () => session.lost(),
    onClosed(code) {
      const [title, text] = { 4001: ['You are logged out', 'Log in again to continue.'], 4003: ['You no longer have access', 'The owner removed you from this workspace.'], 4004: ['This workspace was deleted', 'The owner deleted it.'], 4005: ['This workspace moved', 'The owner moved it to another server.'] }[code];
      window.onbeforeunload = null;
      void ask({ title, text, action: 'OK', cancel: null }).then(() => (code === 4001 ? location.reload() : home()));
    },
    onMessage(message) {
      if (message.type === 'project:renamed') renamed(message.name);
      else if (message.type === 'project:todos') todos.set(message.todos);
      else if (message.type === 'project:permissions-updated') {
        if (message.userId === user.id && message.role !== role) {
          role = message.role;
          showRole();
          session.roleChanged();
          toast(role === 'viewer' ? 'The owner changed your access: you can look now, not change.' : 'You can edit this workspace now.');
        }
        if ($('#share-dialog').open) void showMembers();
      } else session.message(message);
    }
  });

  const kind = KINDS[project.kind] ? project.kind : 'scratch';
  $('#editor-root').className = `editor-root ${kind}`;
  renamed(project.name);
  showRole();
  setStatus('loading');

  const context = { roomId, user, root: $('#editor-root'), collab, role: () => role, setStatus, projectName: () => project.name, renamed };
  session = kind === 'arduino'
    ? (await import('./arduino/session.js')).createArduinoSession(context)
    : (await import('./scratch/session.js')).createScratchSession(context);
  $('#file-input').accept = session.accept;

  // ---- name ----
  name.addEventListener('input', fitName);
  name.addEventListener('keydown', (event) => { if (event.key === 'Enter') name.blur(); else if (event.key === 'Escape') { name.value = project.name; name.blur(); } });
  name.addEventListener('blur', async () => {
    const value = name.value.trim();
    if (!value || value === project.name || role === 'viewer') { name.value = project.name; fitName(); return; }
    try { renamed((await api(`/api/projects/${roomId}`, { method: 'PATCH', body: { name: value } })).project.name); } catch (error) { toast(error.message, 'bad'); name.value = project.name; }
  });

  // ---- leaving ----
  window.onbeforeunload = (event) => { if (session.unsaved) event.preventDefault(); };
  async function leave() {
    if (session.unsaved && !(await session.flush())) {
      if (!(await ask({ title: 'Leave without saving?', text: 'The last changes are not on the server yet.', action: 'Leave', danger: true, cancel: 'Stay' }))) return;
    }
    window.onbeforeunload = null;
    collab.close();
    home();
  }
  $('#leave-button').addEventListener('click', () => void leave());

  // ---- menu ----
  const run = (work) => async () => { try { await work(); } catch (error) { toast(error.message, 'bad'); } };
  $('#menu-button').addEventListener('click', () => showMenu($('#menu-button'), [
    { label: kind === 'arduino' ? 'Open project file' : 'Open a Scratch file', icon: 'open', disabled: role === 'viewer', run: async () => {
      if (await ask({ title: 'Open another project here?', text: 'It replaces this one for everyone in the workspace. The current project stays in the version history.', action: 'Choose file' })) $('#file-input').click();
    } },
    { label: 'Save to this computer', icon: 'download', run: run(() => session.download()) },
    { label: 'Version history', icon: 'history', run: run(() => openVersions({ roomId, session, viewing: role === 'viewer' })) },
    ...session.menu(),
    null,
    { label: 'Appearance', icon: 'sliders', run: openAppearance },
    { label: 'Guide', icon: 'guide', run: () => window.open('/guide.html', '_blank', 'noopener') }
  ]));
  $('#file-input').addEventListener('change', async () => {
    const [file] = $('#file-input').files;
    $('#file-input').value = '';
    if (file) await run(() => session.importFile(file))();
  });

  // ---- sharing ----
  async function showMembers() {
    const { members, invitations = [] } = await api(`/api/projects/${roomId}/members`);
    const change = (work) => async () => { try { await work(); } catch (error) { toast(error.message, 'bad'); } await showMembers(); };
    $('#members').replaceChildren(...members.map((member) => {
      const path = `/api/projects/${roomId}/members/${member.id}`;
      const select = role === 'owner' && member.role !== 'owner' && el('select', { 'aria-label': `What ${member.displayName} can do` }, el('option', { value: 'editor', text: 'can edit' }), el('option', { value: 'viewer', text: 'can look' }));
      if (select) { select.value = member.role; select.addEventListener('change', change(() => api(path, { method: 'PATCH', body: { role: select.value } }))); }
      return el('li', {}, avatar(member.displayName, member.username), el('div', {}, el('b', { text: member.displayName }), el('small', { text: `@${member.username}` })),
        select || el('span', { class: 'member-role', text: { owner: 'Owner', editor: 'can edit', viewer: 'can look' }[member.role] }),
        select && el('button', { type: 'button', class: 'button quiet square', 'aria-label': `Remove ${member.displayName}`, onclick: async () => {
          if (await ask({ title: `Remove ${member.displayName}?`, action: 'Remove', danger: true })) await change(() => api(path, { method: 'DELETE' }))();
        } }, icon('close', 16)));
    }), ...invitations.map((invitation) => el('li', { class: 'invited' }, avatar(invitation.username, invitation.username), el('div', {}, el('b', { text: `@${invitation.username}` }), el('small', { text: 'Invited, no answer yet' })),
      el('span', { class: 'member-role', text: invitation.role === 'viewer' ? 'can look' : 'can edit' }),
      el('button', { type: 'button', class: 'button quiet square', 'aria-label': `Cancel the invitation for ${invitation.username}`, onclick: change(() => api(`/api/projects/${roomId}/invitations/${invitation.id}`, { method: 'DELETE' })) }, icon('close', 16)))));
  }
  $('#share-button').addEventListener('click', async () => {
    $('#invite-note').textContent = '';
    try { await showMembers(); $('#share-dialog').showModal(); } catch (error) { toast(error.message, 'bad'); }
  });
  $('#invite-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const note = $('#invite-note');
    try {
      const { invitation } = await api(`/api/projects/${roomId}/invitations`, { body: { username: $('#invite-username').value, role: $('#invite-role').value } });
      note.className = 'form-note';
      note.textContent = `Invitation sent. @${invitation.username} sees it on their Workspaces page.`;
      $('#invite-username').value = '';
      await showMembers();
    } catch (error) { note.className = 'form-note form-error'; note.textContent = error.message; }
  });
  $('#invite-link').addEventListener('click', run(async () => {
    const { invite } = await api(`/api/projects/${roomId}/invite`, { method: 'POST', body: {} });
    const link = `${location.origin}${location.pathname}?room=${roomId}&invite=${invite}`;
    try { await navigator.clipboard.writeText(link); toast('Link copied.'); } catch { await askText({ title: 'Copy this link', label: 'Link', value: link, action: 'Done', maxLength: 400 }); }
  }));

  hasUnsaved = () => session.unsaved;
  await session.mount();
  collab.connect();
}

// ---- start ------------------------------------------------------------------------------------
async function enter(account) {
  user = account;
  const button = $('#account-button');
  button.replaceChildren(avatar(user.displayName, user.username), el('span', { text: user.displayName }));
  void watchServers({ unsaved: () => hasUnsaved() });
  const query = new URLSearchParams(location.search);
  const roomId = query.get('room');
  if (/^[a-f0-9]{24}$/.test(roomId || '')) {
    try {
      await openWorkspace(roomId, query.get('invite'));
      return;
    } catch (error) {
      console.error('Could not open the workspace:', error);
      history.replaceState(null, '', location.pathname);
      toast(error.status === 404 || error.status === 403 ? 'That workspace does not exist, or you are not a member.' : error.message, 'bad');
    }
  }
  showScreen('dashboard');
  ({ targets: moveTargets } = await api('/api/cluster/targets').catch(() => ({ targets: [] })));
  document.title = "Workspaces · rsynzr's Scratch Collab";
  await loadProjects().catch((error) => toast(error.message, 'bad'));
  setInterval(() => { if (!document.hidden) void loadProjects().catch(() => {}); }, 20_000);
}

fillIcons();
document.querySelectorAll('[data-art]').forEach((node) => { node.classList.add('paper'); node.append(drawStack(KINDS[node.dataset.art].art, 19)); });
setRegistering(false);
try {
  await arrive();
  const { user: account } = await api('/api/auth/me');
  if (account) await enter(account);
  else {
    showScreen('landing');
    if (new URLSearchParams(location.search).get('invite')) $('#auth-title').textContent = 'Log in to join the workspace';
    const { drawDemo } = await import('./lib/demo.js');
    drawDemo({ program: $('#program'), stage: $('#stage'), text: $('#pitch-text') });
  }
} catch (error) {
  // Opened on a standby: go to the server that leads.
  if (error.result?.leader) location.replace(`${error.result.leader}/${location.search}`);
  // Right after a change of lead the standby may not know yet who it is.
  else if (error.result?.standby) setTimeout(() => location.reload(), 3000);
  showScreen('landing');
  $('#auth-error').textContent = error.message;
}
