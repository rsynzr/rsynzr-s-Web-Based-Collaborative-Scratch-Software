let ScratchBlocks; // the TurboWarp editor's own instance
let myLock = null;
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import './style.css';

const elements = {
  authScreen: document.querySelector('#auth-screen'),
  dashboard: document.querySelector('#workspace-dashboard'),
  dashboardAccountName: document.querySelector('#dashboard-account-name'),
  dashboardLogoutButton: document.querySelector('#dashboard-logout-button'),
  createProjectButton: document.querySelector('#create-project-button'),
  projectGrid: document.querySelector('#project-grid'),
  projectCount: document.querySelector('#project-count'),
  projectsEmpty: document.querySelector('#projects-empty'),
  inboxList: document.querySelector('#inbox-list'),
  inboxCount: document.querySelector('#inbox-count'),
  inboxEmpty: document.querySelector('#inbox-empty'),
  editorView: document.querySelector('#editor-view'),
  workspacesButton: document.querySelector('#workspaces-button'),
  permissionsButton: document.querySelector('#permissions-button'),
  permissionsDialog: document.querySelector('#permissions-dialog'),
  permissionsClose: document.querySelector('#permissions-close'),
  inviteUserForm: document.querySelector('#invite-user-form'),
  inviteUsername: document.querySelector('#invite-username'),
  inviteRole: document.querySelector('#invite-role'),
  permissionsError: document.querySelector('#permissions-error'),
  memberList: document.querySelector('#member-list'),
  authForm: document.querySelector('#auth-form'),
  authTitle: document.querySelector('#auth-title'),
  authUsername: document.querySelector('#auth-username'),
  authPassword: document.querySelector('#auth-password'),
  authDisplayName: document.querySelector('#auth-display-name'),
  authDisplayNameLabel: document.querySelector('#display-name-label'),
  authHelp: document.querySelector('#auth-help'),
  authError: document.querySelector('#auth-error'),
  authSubmit: document.querySelector('#auth-submit'),
  loginTab: document.querySelector('#login-tab'),
  registerTab: document.querySelector('#register-tab'),
  projectName: document.querySelector('#project-name'),
  sb3Input: document.querySelector('#sb3-input'),
  uploadButton: document.querySelector('#upload-button'),
  downloadButton: document.querySelector('#download-button'),
  accountName: document.querySelector('#account-name'),
  logoutButton: document.querySelector('#logout-button'),
  editor: document.querySelector('#block-editor'),
  editorPanel: document.querySelector('.editor-panel'),
  scratchGuiRoot: document.querySelector('#scratch-gui-root'),
  cursors: document.querySelector('#remote-cursors'),
  saveState: document.querySelector('#save-state'),
  inviteButton: document.querySelector('#invite-button'),
  voiceButton: document.querySelector('#voice-button'),
  voiceHint: document.querySelector('#voice-hint'),
  avatarStack: document.querySelector('#avatar-stack'),
  onlineCount: document.querySelector('#online-count'),
  messages: document.querySelector('#messages'),
  chatForm: document.querySelector('#chat-form'),
  chatInput: document.querySelector('#chat-input'),
  toast: document.querySelector('#toast'),
  roomLabel: document.querySelector('#room-label'),
};

const members = new Map();
const peers = new Map();
const pendingCandidates = new Map();
let currentUser = null;
let roomId = '';
let inviteToken = '';
let projectRole = 'editor';
let targetId = 'sprite1';
let ownConnectionId = null;
let projectRevision = null;
let socket;
let workspace;
let scratchVm = null;
let scratchWorkspace = null;
let scratchVmApplyingRemote = false;
let scratchSaveTimer = null;
let scratchSaveInProgress = false;
let scratchSavePending = false;
let cloudWelcomeReceived = false;
let cloudLoadInProgress = false;
let projectImportInProgress = false;
let scratchConflict = false;
let scratchHasUnsavedChanges = false;
let scratchCollabReady = false;
let scratchProjectSequence = 0;
let scratchServerSequence = 0;
let scratchDraftSequence = 0;
let scratchTargetCount = 0;
let scratchPendingEdits = new Map();
let scratchIncomingEdits = [];
let scratchAppliedEditIds = new Set();
let applyingRemote = false;
let pendingOps = [];
let lastSequence = 0;
let baseSequence = 0;
let checkpointRequested = null;
let checkpointInFlight = false;
let toastTimer;
let authMode = 'login';
let lastCursorSent = 0;
let lastDragSentAt = 0;
let activeDrag = null;
let remoteLocks = new Map();
let remoteDragTargets = new Map();
let remoteDragFrame = null;
let originalMovability = new Map();
let sourceProjectBytes = null;
let localStream = null;
let voiceEnabled = false;
let dashboardRefreshTimer = null;

function getRoomFromUrl() {
  const params = new URLSearchParams(location.search);
  roomId = params.get('room') || '';
  inviteToken = params.get('invite') || '';
  if (!/^[a-f0-9]{24}$/.test(roomId)) roomId = '';
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'content-type': 'application/json' } : {}),
      ...options.headers
    }
  });
  let result = {};
  try {
    result = await response.json();
  } catch {
    if (response.ok) throw new Error('The server returned an invalid response.');
  }
  if (!response.ok) {
    const error = new Error(result.error || 'Request failed.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function setAuthMode(mode) {
  authMode = mode;
  const isRegister = mode === 'register';
  elements.loginTab.classList.toggle('active', !isRegister);
  elements.registerTab.classList.toggle('active', isRegister);
  elements.authTitle.textContent = isRegister ? 'Create your account' : 'Create together';
  elements.authSubmit.textContent = isRegister ? 'Create account' : 'Log in';
  elements.authDisplayName.hidden = !isRegister;
  elements.authDisplayNameLabel.hidden = !isRegister;
  elements.authDisplayName.required = isRegister;
  document.querySelector('#auth-type-field').hidden = !isRegister;
  elements.authPassword.autocomplete = isRegister ? 'new-password' : 'current-password';
  elements.authHelp.textContent = isRegister
    ? 'Username: 3–24 letters, numbers, or underscores. Password: at least 10 characters.'
    : 'Log in with your collaboration account.';
  elements.authError.textContent = '';
}

async function authenticate(event) {
  event.preventDefault();
  elements.authError.textContent = '';
  elements.authSubmit.disabled = true;
  const payload = {
    username: elements.authUsername.value,
    password: elements.authPassword.value,
    displayName: elements.authDisplayName.value,
    type: document.querySelector('#auth-type').value,
    schoolCode: document.querySelector('#auth-school-code').value
  };
  try {
    const result = await api(`/api/auth/${authMode}`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await enterEditor(result.user);
  } catch (error) {
    elements.authError.textContent = error.message;
  } finally {
    elements.authSubmit.disabled = false;
  }
}

async function enterEditor(user) {
  currentUser = user;
  elements.authScreen.hidden = true;
  document.querySelector('#app').hidden = false;
  elements.accountName.textContent = `@${user.username}`;
  elements.dashboardAccountName.textContent = `@${user.username}`;
  if (!roomId) {
    elements.editorView.hidden = true;
    elements.dashboard.hidden = false;
    clearInterval(dashboardRefreshTimer);
    dashboardRefreshTimer = setInterval(() => {
      if (!elements.dashboard.hidden) void loadDashboard().catch((error) => {
        console.error('Could not refresh the workspace dashboard:', error);
      });
    }, 20_000);
    try {
      await loadDashboard();
    } catch (error) {
      showToast(error.message || 'Could not load your workspaces.');
    }
    return;
  }
  clearInterval(dashboardRefreshTimer);
  dashboardRefreshTimer = null;
  elements.dashboard.hidden = true;
  elements.editorView.hidden = false;
  if (!workspace) {
    setupWorkspace();
  } else {
    applyingRemote = true;
    workspace.clear();
    applyingRemote = false;
    elements.cursors.replaceChildren();
  }

  try {
    try {
      const result = await api(`/api/projects/${roomId}`);
      projectRole = result.project.role;
      targetId = result.project.targetId || 'sprite1';
      setProjectMetadata(result.project.name);
    } catch (error) {
      if (!inviteToken) throw error;
      const result = await api(`/api/projects/${roomId}/join`, {
        method: 'POST',
        body: JSON.stringify({ invite: inviteToken })
      });
      projectRole = result.project.role;
      targetId = result.project.targetId || 'sprite1';
      setProjectMetadata(result.project.name);
    }
    setRoomUrl();
    elements.roomLabel.textContent = `Room ${roomId.slice(0, 6)}`;
    if (!elements.projectName.textContent) elements.projectName.textContent = 'Scratch Project';
    elements.inviteButton.disabled = projectRole !== 'owner';
    elements.permissionsButton.hidden = projectRole !== 'owner';
    elements.inviteButton.title = projectRole === 'owner'
      ? 'Create a 7-day collaborator invite'
      : 'Only the project owner can invite collaborators';
    applyEditorPermissions();
    await mountOfficialEditor();
    connect();
  } catch (error) {
    console.error('Could not open the Scratch workspace:', error);
    elements.authScreen.hidden = true;
    document.querySelector('#app').hidden = false;
    elements.dashboard.hidden = !roomId;
    elements.editorView.hidden = Boolean(!roomId);
    if (roomId) setSaveState('Editor could not connect', 'offline');
    showToast(error.message || 'Could not open this workspace.');
  }
}

async function loadDashboard() {
  const [projectResult, invitationResult] = await Promise.all([
    api('/api/projects'),
    api('/api/invitations')
  ]);
  elements.projectGrid.replaceChildren();
  elements.projectCount.textContent = `${projectResult.projects.length} total`;
  elements.projectsEmpty.hidden = projectResult.projects.length > 0;
  for (const project of projectResult.projects) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'project-card';
    const icon = document.createElement('span');
    icon.className = 'project-icon';
    icon.textContent = 'SB3';
    const name = document.createElement('strong');
    name.textContent = project.name || 'Scratch Project';
    const meta = document.createElement('span');
    meta.className = 'project-card-meta';
    meta.textContent = `${project.memberCount} member${project.memberCount === 1 ? '' : 's'}`;
    const role = document.createElement('span');
    role.className = 'role-pill';
    role.textContent = project.role;
    meta.append(role);
    card.append(icon, name, meta);
    card.addEventListener('click', () => openProject(project.id));
    elements.projectGrid.append(card);
  }
  elements.inboxList.replaceChildren();
  const invitations = invitationResult.invitations;
  elements.inboxCount.textContent = String(invitations.length);
  elements.inboxEmpty.hidden = invitations.length > 0;
  for (const invitation of invitations) {
    const row = document.createElement('article');
    row.className = 'invitation-row';
    const details = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = invitation.projectName || 'Scratch Project';
    const description = document.createElement('small');
    description.textContent = `@${invitation.invitedBy} invited you as ${invitation.role}`;
    details.append(name, description);
    const actions = document.createElement('div');
    actions.className = 'invitation-actions';
    const accept = document.createElement('button');
    accept.type = 'button';
    accept.textContent = 'Accept';
    accept.addEventListener('click', async () => {
      accept.disabled = true;
      try {
        await api(`/api/invitations/${invitation.id}/accept`, { method: 'POST', body: '{}' });
        await loadDashboard();
        showToast('Invitation accepted. The workspace is now in your list.');
      } catch (error) {
        showToast(error.message || 'Could not accept invitation.');
      } finally {
        accept.disabled = false;
      }
    });
    const decline = document.createElement('button');
    decline.type = 'button';
    decline.className = 'decline-button';
    decline.textContent = 'Decline';
    decline.addEventListener('click', async () => {
      decline.disabled = true;
      try {
        await api(`/api/invitations/${invitation.id}/decline`, { method: 'POST', body: '{}' });
        await loadDashboard();
      } catch (error) {
        showToast(error.message || 'Could not decline invitation.');
      } finally {
        decline.disabled = false;
      }
    });
    actions.append(accept, decline);
    row.append(details, actions);
    elements.inboxList.append(row);
  }
}

function openProject(projectId) {
  const url = new URL(location.href);
  url.search = '';
  url.searchParams.set('room', projectId);
  location.assign(url.href);
}

async function createWorkspace() {
  elements.createProjectButton.disabled = true;
  try {
    const result = await api('/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        snapshot: { blocks: { languageVersion: 0, blocks: [] }, variables: {} }
      })
    });
    openProject(result.project.id);
  } catch (error) {
    showToast(error.message || 'Could not create workspace.');
  } finally {
    elements.createProjectButton.disabled = false;
  }
}

function applyEditorPermissions() {
  const isViewer = projectRole === 'viewer';
  elements.uploadButton.disabled = isViewer;
  elements.uploadButton.title = isViewer
    ? 'Viewer access does not allow project uploads'
    : 'Upload a Scratch project (.sb3)';
  elements.permissionsButton.hidden = projectRole !== 'owner';
  elements.inviteButton.disabled = projectRole !== 'owner';
}

async function openPermissionsDialog() {
  elements.permissionsError.textContent = '';
  try {
    const result = await api(`/api/projects/${roomId}/members`);
    renderProjectMembers(result.members);
    if (!elements.permissionsDialog.open) elements.permissionsDialog.showModal();
  } catch (error) {
    showToast(error.message || 'Could not load workspace members.');
  }
}

function renderProjectMembers(projectMembers) {
  elements.memberList.replaceChildren();
  for (const member of projectMembers) {
    const row = document.createElement('div');
    row.className = 'member-row';
    const identity = document.createElement('div');
    identity.className = 'member-identity';
    const name = document.createElement('strong');
    name.textContent = member.displayName;
    const username = document.createElement('small');
    username.textContent = `@${member.username}`;
    identity.append(name, username);
    row.append(identity);
    if (member.role === 'owner') {
      const ownerRole = document.createElement('span');
      ownerRole.className = 'role-pill';
      ownerRole.textContent = 'owner';
      row.append(ownerRole);
    } else {
      const actions = document.createElement('div');
      actions.className = 'member-actions';
      const role = document.createElement('select');
      role.setAttribute('aria-label', `Role for ${member.username}`);
      for (const roleName of ['editor', 'viewer']) {
        const option = document.createElement('option');
        option.value = roleName;
        option.textContent = roleName;
        option.selected = roleName === member.role;
        role.append(option);
      }
      role.addEventListener('change', async () => {
        try {
          await api(`/api/projects/${roomId}/members/${member.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ role: role.value })
          });
        } catch (error) {
          showToast(error.message || 'Could not update member role.');
          await openPermissionsDialog();
        }
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove-button';
      remove.textContent = 'Remove';
      remove.addEventListener('click', async () => {
        try {
          await api(`/api/projects/${roomId}/members/${member.id}`, { method: 'DELETE' });
          await openPermissionsDialog();
        } catch (error) {
          showToast(error.message || 'Could not remove project member.');
        }
      });
      actions.append(role, remove);
      row.append(actions);
    }
    elements.memberList.append(row);
  }
}

let targetSync = null;
let applyingTarget = false;
const clientKey = crypto.randomUUID();

function syncReady() {
  return targetSync && scratchCollabReady && !scratchConflict && !cloudLoadInProgress &&
    !applyingTarget && !activeDrag && projectRole !== 'viewer';
}

async function flushTargets() {
  if (syncReady()) await targetSync.flush();
}

function postTarget(change) {
  return api(`/api/projects/${roomId}/target`, {
    method: 'POST',
    body: JSON.stringify({ ...change, projectRevision, clientKey })
  });
}

async function mountOfficialEditor() {
  if (scratchVm) return;
  const { mountTurboWarp } = await import('./tw-editor.js');
  const editor = await mountTurboWarp(elements.scratchGuiRoot);
  ScratchBlocks = editor.ScratchBlocks;
  scratchWorkspace = editor.workspace;
  scratchVm = editor.vm;

  // Every local block edit passes through the VM, so capture it there.
  const proto = Object.getPrototypeOf(scratchVm.editingTarget.blocks);
  const listen = proto.blocklyListen;
  proto.blocklyListen = function (event) {
    const target = scratchVm.editingTarget;
    // switching sprites re-emits "create" for blocks that already exist
    const echo = (event.type === 'create' && this._blocks[event.blockId]) ||
      (event.type === 'var_create' && target?.lookupVariableById(event.varId)) ||
      (event.type === 'comment_create' && target?.comments[event.commentId]);
    listen.call(this, event);
    if (!echo && !scratchVmApplyingRemote && this === target?.blocks) handleScratchWorkspaceEdit(event);
  };

  applyEditorPermissions();
  const { createTargetSync } = await import('./target-sync.js');
  targetSync = createTargetSync(scratchVm, postTarget);
  window.setInterval(() => {
    void flushTargets().catch((error) => showToast(error.message || 'Sprite sync failed.'));
  }, 800);
  window.setInterval(tickSelectionLock, 80);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseMyLock(); });
  scratchVm.on('targetsUpdate', () => window.setTimeout(() => {
    applyCurrentRemoteLocks();
    processIncomingScratchEdits();
  }, 0));
  scratchVm.on('PROJECT_CHANGED', () => {
    if (scratchVmApplyingRemote) return;
    scratchHasUnsavedChanges = true;
    scheduleScratchAutosave();
  });
  if (cloudWelcomeReceived) void syncScratchProjectFromCloud();
}

function releaseMyLock() {
  if (myLock) send({ type: 'workspace:lock-release', lockId: myLock.lockId });
  myLock = null;
}

// Canva-style: whatever stack you have selected is yours until you select something else.
function tickSelectionLock() {
  applyCurrentRemoteLocks();
  if (document.hidden || !scratchCollabReady || projectRole === 'viewer') return releaseMyLock();
  const selected = ScratchBlocks.selected;
  const root = selected?.workspace === scratchWorkspace ? selected.getRootBlock() : null;
  if (!root || originalMovability.has(root.id)) return releaseMyLock();
  const blockIds = root.getDescendants(false).map((block) => block.id);
  const target = currentScratchTargetId();
  const key = `${target}:${root.id}:${blockIds.length}`;
  const { x, y } = root.getRelativeToSurfaceXY();
  if (myLock?.key !== key) {
    releaseMyLock();
    myLock = { key, lockId: crypto.randomUUID(), rootBlockId: root.id, blockIds, x, y };
    send({ type: 'workspace:lock-request', lockId: myLock.lockId, targetId: target,
      projectRevision, rootBlockId: root.id, blockIds });
  } else if (x !== myLock.x || y !== myLock.y) {
    Object.assign(myLock, { x, y });
    send({ type: 'workspace:drag', lockId: myLock.lockId, rootBlockId: root.id, x, y });
  }
}

function setRoomUrl() {
  const params = new URLSearchParams(location.search);
  params.set('room', roomId);
  params.delete('invite');
  inviteToken = '';
  history.replaceState(null, '', `${location.pathname}?${params}`);
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elements.toast.classList.remove('visible'), 2600);
}

function setSaveState(text, status = '') {
  elements.saveState.textContent = text;
  elements.saveState.className = `save-state ${status}`.trim();
}

function setProjectMetadata(name) {
  if (name) elements.projectName.textContent = name;
}

function setupWorkspace() {
  workspace = { clear() {} };
  window.addEventListener('pointermove', sendCursor);
}

function loadServerState() {}

function decodeSb3(bytes) {
  let totalSize = 0;
  let entryCount = 0;
  const names = new Set();
  let validationError = '';
  let files;
  try {
    files = unzipSync(bytes, {
      filter: (entry) => {
        entryCount += 1;
        totalSize += entry.originalSize || 0;
        if (entryCount > 2_000 || totalSize > 100 * 1024 * 1024) {
          validationError = 'The project archive is too large when expanded.';
        }
        if (!/^[a-zA-Z0-9._-]{1,128}$/.test(entry.name) ||
            entry.name === '.' || entry.name === '..' || names.has(entry.name)) {
          validationError = 'The archive contains an unsafe or duplicate filename.';
        }
        names.add(entry.name);
        if (entry.compression !== 0 && entry.compression !== 8) {
          validationError = 'The archive uses an unsupported compression format.';
        }
        return !validationError;
      }
    });
  } catch {
    throw new Error('This is not a valid Scratch .sb3 archive.');
  }
  if (validationError) throw new Error(validationError);
  if (!files['project.json'] || files['project.json'].length > 8 * 1024 * 1024) {
    throw new Error('The archive is missing a valid project.json file.');
  }
  let project;
  try {
    project = JSON.parse(strFromU8(files['project.json']));
  } catch {
    throw new Error('The Scratch project metadata is invalid.');
  }
  if (!project || typeof project !== 'object' || Array.isArray(project) ||
      !Array.isArray(project.targets) || !project.targets.length || project.targets.length > 100 ||
      project.targets.some((target) => !target || typeof target !== 'object' || Array.isArray(target))) {
    throw new Error('The Scratch project has an invalid target list.');
  }
  return { files, project };
}

function scratchTargetToWorkspace(target) {
  const blocks = target.blocks;
  if (!blocks || typeof blocks !== 'object' || Array.isArray(blocks) ||
      Object.keys(blocks).length > 100_000) {
    throw new Error('The selected Scratch target contains an invalid block list.');
  }
  const visiting = new Set();
  const primitiveTypes = new Map([
    [4, ['math_number', 'NUM']],
    [5, ['math_positive_number', 'NUM']],
    [6, ['math_whole_number', 'NUM']],
    [7, ['math_integer', 'NUM']],
    [8, ['math_angle', 'NUM']],
    [9, ['colour_picker', 'COLOUR']],
    [10, ['text', 'TEXT']],
    [11, ['event_broadcast_menu', 'BROADCAST_OPTION']],
    [12, ['data_variable', 'VARIABLE']],
    [13, ['data_listcontents', 'LIST']]
  ]);
  function convertBlock(id, depth = 0, forceShadow = false) {
    const source = blocks[id];
    if (!source || typeof source !== 'object') {
      throw new Error('The Scratch project contains a broken block connection.');
    }
    if (depth > 100 || visiting.has(id)) {
      throw new Error('The Scratch project contains a recursive block connection.');
    }
    if (Array.isArray(source)) {
      const primitive = primitiveTypes.get(source[0]);
      if (!primitive || source.length < 2) {
        throw new Error('The Scratch project contains an unsupported primitive input.');
      }
      const [type, fieldName] = primitive;
      if (!ScratchBlocks.Blocks[type]) {
        throw new Error(`This editor does not support the "${type}" block yet.`);
      }
      const isTopLevelVariable = [12, 13].includes(source[0]) && source.length > 3;
      return {
        type,
        id,
        shadow: !isTopLevelVariable && forceShadow,
        topLevel: isTopLevelVariable,
        ...(isTopLevelVariable ? { x: Number(source[3]) || 0, y: Number(source[4]) || 0 } : {}),
        fields: ['VARIABLE', 'LIST', 'BROADCAST_OPTION'].includes(fieldName) && typeof source[2] === 'string'
          ? { [fieldName]: { id: source[2] } }
          : { [fieldName]: source[1] }
      };
    }
    if (typeof source.opcode !== 'string') {
      throw new Error('The Scratch project contains a block without an opcode.');
    }
    if (!ScratchBlocks.Blocks[source.opcode]) {
      throw new Error(`This editor does not support the "${source.opcode}" block yet.`);
    }
    if (source.mutation) {
      throw new Error(`The "${source.opcode}" block uses a custom mutation that cannot be edited safely here.`);
    }
    visiting.add(id);
    const state = { type: source.opcode, id };
    if (source.shadow || forceShadow) state.shadow = true;
    if (source.topLevel) {
      state.x = Number.isFinite(source.x) ? source.x : 0;
      state.y = Number.isFinite(source.y) ? source.y : 0;
      state.topLevel = true;
    }
    if (source.fields && typeof source.fields === 'object') {
      state.fields = {};
      for (const [name, value] of Object.entries(source.fields)) {
        const fieldValue = Array.isArray(value) ? value[0] : value;
        const fieldId = Array.isArray(value) ? value[1] : undefined;
        state.fields[name] = ['VARIABLE', 'LIST', 'BROADCAST_OPTION'].includes(name) &&
          typeof fieldId === 'string'
          ? { id: fieldId }
          : fieldValue;
      }
    }
    if (source.inputs && typeof source.inputs === 'object') {
      state.inputs = {};
      for (const [name, input] of Object.entries(source.inputs)) {
        if (!Array.isArray(input)) throw new Error('The Scratch project contains an invalid block input.');
        const connection = {};
        if (input[0] === 1) {
          if (input[1]) connection.shadow = typeof input[1] === 'string'
            ? convertBlock(input[1], depth + 1, true)
            : convertPrimitive(input[1], depth + 1, true);
        } else if (input[0] === 2) {
          if (input[1]) connection.block = typeof input[1] === 'string'
            ? convertBlock(input[1], depth + 1)
            : convertPrimitive(input[1], depth + 1, false);
        } else if (input[0] === 3) {
          if (input[1]) connection.block = typeof input[1] === 'string'
            ? convertBlock(input[1], depth + 1)
            : convertPrimitive(input[1], depth + 1, false);
          if (input[2]) connection.shadow = typeof input[2] === 'string'
            ? convertBlock(input[2], depth + 1, true)
            : convertPrimitive(input[2], depth + 1, true);
        } else {
          throw new Error('The Scratch project contains an unsupported input type.');
        }
        if (Object.keys(connection).length) state.inputs[name] = connection;
      }
    }
    if (typeof source.next === 'string') state.next = { block: convertBlock(source.next, depth + 1) };
    visiting.delete(id);
    return state;
  }

  function convertPrimitive(primitive, depth, shadow) {
    const syntheticId = `inline-${crypto.randomUUID()}`;
    const descriptor = primitiveTypes.get(primitive[0]);
    if (!descriptor || primitive.length < 2) {
      throw new Error('The Scratch project contains an unsupported primitive input.');
    }
    const [type, fieldName] = descriptor;
    const field = ['VARIABLE', 'LIST', 'BROADCAST_OPTION'].includes(fieldName) &&
      typeof primitive[2] === 'string'
      ? { id: primitive[2] }
      : primitive[1];
    return {
      type,
      id: syntheticId,
      shadow,
      fields: { [fieldName]: field }
    };
  }

  const roots = Object.entries(blocks)
    .filter(([, block]) => block?.topLevel ||
      (Array.isArray(block) && [12, 13].includes(block[0]) && block.length > 3))
    .map(([id]) => convertBlock(id));
  const variables = [];
  for (const [id, variable] of Object.entries(target.variables || {})) {
    if (!Array.isArray(variable) || typeof variable[0] !== 'string') {
      throw new Error('The Scratch project contains an invalid variable.');
    }
    variables.push({ name: variable[0], id });
  }
  for (const [id, list] of Object.entries(target.lists || {})) {
    if (!Array.isArray(list) || typeof list[0] !== 'string') {
      throw new Error('The Scratch project contains an invalid list.');
    }
    variables.push({ name: list[0], id, type: 'list' });
  }
  for (const [id, name] of Object.entries(target.broadcasts || {})) {
    if (typeof name !== 'string') throw new Error('The Scratch project contains an invalid broadcast message.');
    variables.push({ name, id, type: 'broadcast_msg' });
  }
  return { blocks: { languageVersion: 0, blocks: roots }, variables };
}

function workspaceToScratchBlocks(snapshot, target) {
  const state = snapshot.blocks;
  const variables = new Map((snapshot.variables || []).map((variable) => [variable.id, variable]));
  const previousVariables = target.variables || {};
  const previousLists = target.lists || {};
  const blocks = {};
  function convertBlock(block, parentId = null, depth = 0) {
    if (!block || typeof block.type !== 'string' || typeof block.id !== 'string' || depth > 100) {
      throw new Error('The workspace contains an invalid block or a connection that is too deep.');
    }
    if (blocks[block.id]) throw new Error('The workspace contains a duplicated block identifier.');
    if (block.extraState || block.mutation) {
      throw new Error(`The "${block.type}" block uses a custom mutation that cannot be exported yet.`);
    }
    const topLevel = parentId === null;
    const result = {
      opcode: block.type,
      next: null,
      parent: parentId,
      inputs: {},
      fields: {},
      shadow: Boolean(block.shadow),
      topLevel
    };
    if (topLevel) {
      result.x = Number.isFinite(block.x) ? block.x : 0;
      result.y = Number.isFinite(block.y) ? block.y : 0;
    }
    for (const [name, field] of Object.entries(block.fields || {})) {
      if (field && typeof field === 'object' && typeof field.id === 'string') {
        const variable = variables.get(field.id);
        if (!variable) throw new Error(`A variable used by "${block.type}" is missing.`);
        result.fields[name] = [variable.name, field.id];
      } else {
        result.fields[name] = [String(field ?? '')];
      }
    }
    blocks[block.id] = result;
    for (const [name, input] of Object.entries(block.inputs || {})) {
      const actual = input.block ? convertBlock(input.block, block.id, depth + 1) : null;
      const shadow = input.shadow ? convertBlock(input.shadow, block.id, depth + 1) : null;
      if (actual && shadow) result.inputs[name] = [3, actual, shadow];
      else if (actual) result.inputs[name] = [1, actual];
      else if (shadow) result.inputs[name] = [2, shadow];
    }
    if (block.next?.block) result.next = convertBlock(block.next.block, block.id, depth + 1);
    return block.id;
  }
  for (const block of state?.blocks || []) convertBlock(block);

  target.blocks = blocks;
  target.variables = {};
  target.lists = {};
  target.broadcasts = {};
  for (const variable of snapshot.variables || []) {
    if (variable.type === 'broadcast_msg') {
      target.broadcasts[variable.id] = variable.name;
    } else if (variable.type === 'list') {
      const original = previousLists[variable.id];
      target.lists[variable.id] = [variable.name, Array.isArray(original?.[1]) ? original[1] : []];
    } else {
      const original = previousVariables[variable.id];
      target.variables[variable.id] = [variable.name, original?.[1] ?? 0];
    }
  }
}

function makeBlankScratchProject(snapshot) {
  const costumeHash = '9d5a5a507f3d9d9f6b3f4dbd9a43c001';
  const backdropHash = '58a3d8e16f4a8f3e90d4a84e1d3f8b20';
  const costume = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><path fill="#f97316" d="M17 37 15 9l23 15a43 43 0 0 1 24 0L85 9l-2 28a35 35 0 1 1-66 0Z"/><circle cx="37" cy="48" r="4" fill="#fff"/><circle cx="64" cy="48" r="4" fill="#fff"/><path d="m45 59 5 4 5-4M50 63v6m0 0-7 4m7-4 7 4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`;
  const backdrop = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#fff"/></svg>';
  const target = {
    isStage: false, name: 'Sprite1', variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
    currentCostume: 0,
    costumes: [{ name: 'costume1', assetId: costumeHash, dataFormat: 'svg', md5ext: `${costumeHash}.svg`, rotationCenterX: 50, rotationCenterY: 50 }],
    sounds: [], volume: 100, layerOrder: 1, visible: true, x: 0, y: 0, size: 100,
    direction: 90, draggable: false, rotationStyle: 'all around'
  };
  workspaceToScratchBlocks(snapshot, target);
  const stage = {
    isStage: true, name: 'Stage', variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
    currentCostume: 0,
    costumes: [{ name: 'backdrop1', assetId: backdropHash, dataFormat: 'svg', md5ext: `${backdropHash}.svg`, rotationCenterX: 240, rotationCenterY: 180 }],
    sounds: [], volume: 100, layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null
  };
  return {
    project: {
      targets: [stage, target],
      monitors: [],
      extensions: [],
      meta: { semver: '3.0.0', vm: '0.2.0', agent: "rsynzr's Scratch Collab" }
    },
    files: {
      'project.json': new Uint8Array(),
      [`${costumeHash}.svg`]: strToU8(costume),
      [`${backdropHash}.svg`]: strToU8(backdrop)
    }
  };
}

function bytesToBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function targetForProject(project, id) {
  if (id === 'sprite1') return project.targets.find((candidate) => !candidate.isStage) || project.targets[0];
  const index = /^target-(\d{1,3})$/.exec(id);
  return index ? project.targets[Number(index[1])] || null : null;
}

async function getCloudArchive() {
  const response = await fetch(`/api/projects/${roomId}/sb3`);
  if (response.status === 404) return null;
  if (!response.ok) {
    let message = 'Could not load the cloud project archive.';
    try {
      message = (await response.json()).error || message;
    } catch {}
    throw new Error(message);
  }
  return new Uint8Array(await response.arrayBuffer());
}

function scheduleScratchAutosave() {
  if (!scratchVm || scratchVmApplyingRemote || !cloudWelcomeReceived ||
      !scratchCollabReady || scratchConflict || !scratchHasUnsavedChanges) return;
  scratchHasUnsavedChanges = true;
  scratchSavePending = true;
  setSaveState('Draft updates in 5 seconds…', 'unsaved');
  clearTimeout(scratchSaveTimer);
  scratchSaveTimer = setTimeout(() => {
    void saveScratchProjectToCloud();
  }, 5000);
}

async function saveScratchProjectToCloud() {
  if (!scratchVm || scratchVmApplyingRemote || !cloudWelcomeReceived ||
      !scratchCollabReady || scratchConflict || !scratchHasUnsavedChanges) return;
  if (scratchSaveInProgress) {
    scratchSavePending = true;
    return;
  }
  if (scratchPendingEdits.size || scratchIncomingEdits.length) {
    scratchSavePending = true;
    scratchSaveTimer = setTimeout(() => {
      void saveScratchProjectToCloud();
    }, 500);
    return;
  }
  scratchSaveInProgress = true;
  scratchSavePending = false;
  setSaveState('Saving project draft…', 'saving');
  try {
    await flushTargets();
    const result = await api(`/api/projects/${roomId}/draft`, {
      method: 'POST',
      body: JSON.stringify({
        project: JSON.parse(scratchVm.toJSON()),
        projectRevision,
        expectedSequence: scratchServerSequence,
        draftSequence: scratchProjectSequence
      })
    });
    scratchDraftSequence = result.draftSequence;
    scratchHasUnsavedChanges = scratchDraftSequence < scratchProjectSequence;
    setSaveState(scratchHasUnsavedChanges ? 'More edits waiting to save…' : 'Draft saved',
      scratchHasUnsavedChanges ? 'saving' : 'saved');
  } catch (error) {
    if (error.status === 409 && error.message.includes('project changed')) {
      scratchSavePending = true;
      setSaveState('Syncing latest edits…', 'saving');
      clearTimeout(scratchSaveTimer);
      scratchSaveTimer = setTimeout(() => {
        void saveScratchProjectToCloud();
      }, 1000);
    } else if (error.status === 409) {
      scratchConflict = true;
      scratchHasUnsavedChanges = true;
      scratchSavePending = false;
      setSaveState('Project replaced · local draft retained', 'offline');
      showToast('The shared project was replaced. Your local draft is still open; download it before reloading.');
    } else {
      console.error('Could not save the Scratch project to cloud storage:', error);
      setSaveState('Draft save failed', 'offline');
      showToast(error.message || 'The Scratch project draft could not be saved.');
    }
  } finally {
    scratchSaveInProgress = false;
    if (scratchSavePending) {
      clearTimeout(scratchSaveTimer);
      scratchSaveTimer = setTimeout(() => {
        void saveScratchProjectToCloud();
      }, 1500);
    }
  }
}

async function syncScratchProjectFromCloud() {
  if (!scratchVm || !cloudWelcomeReceived || cloudLoadInProgress || scratchConflict) return;
  cloudLoadInProgress = true;
  try {
    for (const operation of scratchPendingEdits.values()) operation.needsReplay = true;
    scratchAppliedEditIds.clear();
    const archive = await getCloudArchive();
    if (!archive) {
      const currentArchive = await scratchVm.saveProjectSb3();
      const targetIndex = currentScratchTargetIndex();
      const result = await api(`/api/projects/${roomId}/import`, {
        method: 'POST',
        body: JSON.stringify({
          archive: bytesToBase64(new Uint8Array(await currentArchive.arrayBuffer())),
          snapshot: { blocks: { languageVersion: 0, blocks: [] }, variables: [] },
          targetId: `target-${Math.max(0, targetIndex)}`,
          projectName: elements.projectName.textContent || 'Scratch Project',
          expectedSequence: lastSequence
        })
      });
      projectRevision = result.projectRevision;
      scratchTargetCount = result.projectTargetCount;
      scratchProjectSequence = result.projectSequence;
      scratchServerSequence = result.projectSequence;
      scratchDraftSequence = result.projectSequence;
      lastSequence = result.sequence;
      baseSequence = result.sequence;
      scratchCollabReady = true;
      targetSync?.reset();
      setSaveState('Scratch project ready · edits sync live', 'saved');
      return;
    }
    const draft = await api(`/api/projects/${roomId}/draft`);
    const acceptedIds = new Set(draft.acceptedIds || []);
    for (const id of acceptedIds) scratchPendingEdits.delete(id);
    const { files, project } = decodeSb3(archive);
    if (draft.project) {
      files['project.json'] = strToU8(JSON.stringify(draft.project));
    }
    const mergedArchive = zipSync(files, { level: 1 });
    scratchVmApplyingRemote = true;
    const selected = scratchVm.editingTarget?.getName();
    await scratchVm.loadProject(mergedArchive);
    const previous = scratchVm.runtime.targets.find((t) => t.isOriginal && t.getName() === selected);
    if (previous) scratchVm.setEditingTarget(previous.id);
    targetSync?.reset();
    projectRevision = draft.projectRevision || projectRevision;
    scratchTargetCount = draft.project?.targets?.length || project.targets.length;
    scratchDraftSequence = draft.draftSequence || 0;
    scratchProjectSequence = scratchDraftSequence;
    scratchServerSequence = draft.sequence;
    const queuedIncoming = scratchIncomingEdits;
    scratchIncomingEdits = [...(draft.events || []), ...queuedIncoming]
      .filter((operation, index, events) =>
        events.findIndex((candidate) => candidate.id === operation.id) === index)
      .filter((operation) => operation.sequence > scratchDraftSequence)
      .sort((left, right) => left.sequence - right.sequence);
    scratchServerSequence = Math.max(scratchServerSequence, draft.sequence || 0);
    scratchCollabReady = true;
    processIncomingScratchEdits();
    scratchHasUnsavedChanges = scratchProjectSequence > scratchDraftSequence;
    scratchPendingEdits.forEach(sendScratchProjectEdit);
    if (scratchHasUnsavedChanges) scheduleScratchAutosave();
    else setSaveState('Scratch project ready · edits sync live', 'saved');
  } catch (error) {
    console.error('Could not load the cloud Scratch project:', error);
    showToast(error.message || 'The cloud Scratch project could not be loaded.');
  } finally {
    scratchVmApplyingRemote = false;
    cloudLoadInProgress = false;
  }
}

async function importSb3(file) {
  if (scratchConflict) {
    throw new Error('Save a local .sb3 copy and reload before replacing the cloud project.');
  }
  if (file.size > 25 * 1024 * 1024) throw new Error('The .sb3 file must be smaller than 25 MB.');
  if (pendingOps.length || scratchPendingEdits.size || activeDrag) {
    throw new Error('Wait for your current edits to finish saving before importing a project.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { project } = decodeSb3(bytes);
  const target = project.targets.find((candidate) => !candidate.isStage) || project.targets[0];
  const snapshot = scratchVm
    ? { blocks: { languageVersion: 0, blocks: [] }, variables: [] }
    : scratchTargetToWorkspace(target);
  const importedTargetId = `target-${project.targets.indexOf(target)}`;
  projectImportInProgress = true;
  try {
    const result = await api(`/api/projects/${roomId}/import`, {
      method: 'POST',
      body: JSON.stringify({
        archive: bytesToBase64(bytes),
        snapshot,
        targetId: importedTargetId,
        projectName: file.name.replace(/\.sb3$/i, ''),
        expectedSequence: lastSequence
      })
    });
    scratchHasUnsavedChanges = false;
    scratchConflict = false;
    sourceProjectBytes = bytes;
    targetId = result.targetId;
    setProjectMetadata(result.projectName);
    if (scratchVm) {
      scratchVmApplyingRemote = true;
      try {
        await scratchVm.loadProject(bytes);
      } finally {
        scratchVmApplyingRemote = false;
      }
      projectRevision = result.projectRevision;
      scratchTargetCount = result.projectTargetCount;
      scratchProjectSequence = result.projectSequence;
      scratchServerSequence = result.projectSequence;
      scratchDraftSequence = result.projectSequence;
      scratchCollabReady = true;
    }
    showToast('Imported project. The complete Scratch project is available in the editor.');
  } finally {
    projectImportInProgress = false;
  }
}

async function downloadSb3() {
  if (scratchVm) {
    const archive = await scratchVm.saveProjectSb3();
    const url = URL.createObjectURL(archive);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(elements.projectName.textContent || 'scratch-project')
      .replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'scratch-project'}.sb3`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const snapshot = ScratchBlocks.serialization.workspaces.save(workspace);
  let bytes = sourceProjectBytes || await getCloudArchive();
  let project;
  let files;
  if (bytes) {
    ({ files, project } = decodeSb3(bytes));
  } else {
    ({ files, project } = makeBlankScratchProject(snapshot));
  }
  const target = targetForProject(project, targetId);
  if (!target) throw new Error('The selected Scratch sprite is missing from this project.');
  workspaceToScratchBlocks(snapshot, target);
  files['project.json'] = strToU8(JSON.stringify(project));
  const archive = zipSync(files, { level: 6 });
  const url = URL.createObjectURL(new Blob([archive], { type: 'application/x.scratch.sb3' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(elements.projectName.textContent || 'scratch-project')
    .replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'scratch-project'}.sb3`;
  link.click();
  URL.revokeObjectURL(url);
}

function send(payload) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
    return true;
  }
  return false;
}

function sendWorkspaceOperation(operation) {
  if (send({ type: 'workspace:event', ...operation })) setSaveState('Saving changes…', 'saving');
  else setSaveState('Offline · changes waiting to sync', 'offline');
}

function sendCheckpointIfReady() {
  if (checkpointRequested === null || checkpointInFlight || pendingOps.length ||
      activeDrag?.pendingEvents.length) return;
  if (lastSequence > checkpointRequested) checkpointRequested = lastSequence;
  if (lastSequence !== checkpointRequested) return;
  if (send({
    type: 'project:snapshot',
    sequence: lastSequence,
    snapshot: ScratchBlocks.serialization.workspaces.save(workspace)
  })) checkpointInFlight = true;
}

function sendCursor(event) {
  if (!currentUser || !socket) return;
  sendDragPosition();
  if (Date.now() - lastCursorSent < 55) return;
  const bounds = elements.scratchGuiRoot.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  if (x < 0 || x > 1 || y < 0 || y > 1) return;
  lastCursorSent = Date.now();
  send({ type: 'workspace:cursor', x, y });
}

function collaborationWorkspace() {
  return scratchWorkspace || workspace;
}

function currentScratchTargetIndex() {
  if (!scratchVm?.editingTarget) return -1;
  return scratchVm.runtime.targets
    .filter((target) => target.isOriginal)
    .findIndex((target) => target.id === scratchVm.editingTarget.id);
}

function currentScratchTargetId() {
  const index = currentScratchTargetIndex();
  return index < 0 ? '' : `target-${index}`;
}

function handleScratchWorkspaceEdit(event) {
  if (!scratchCollabReady || scratchConflict || scratchVmApplyingRemote || !event || event.isUiEvent ||
      event.type === ScratchBlocks.Events.FINISHED_LOADING) return;
  const editTypes = new Set([
    'create', 'delete', 'change', 'move',
    'var_create', 'var_delete', 'var_rename',
    'block_comment_create', 'block_comment_delete', 'block_comment_change',
    'block_comment_move', 'block_comment_resize', 'block_comment_collapse',
    'comment_create', 'comment_delete', 'comment_change', 'comment_move'
  ]);
  if (!editTypes.has(event.type)) return;
  const targetIndex = currentScratchTargetIndex();
  if (targetIndex < 0 || targetIndex >= scratchTargetCount) return;
  const operation = {
    type: 'project:edit',
    id: crypto.randomUUID(),
    projectRevision,
    targetIndex,
    targetName: scratchVm.editingTarget.isStage ? undefined : scratchVm.editingTarget.getName(),
    ...(myLock?.blockIds.includes(event.blockId) ? { lockId: myLock.lockId } : {}),
    event: event.toJson()
  };
  scratchPendingEdits.set(operation.id, operation);
  scratchHasUnsavedChanges = true;
  sendScratchProjectEdit(operation);
  scheduleScratchAutosave();
}

function sendScratchProjectEdit(operation) {
  scratchPendingEdits.set(operation.id, operation);
  if (!send(operation)) {
    setSaveState('Offline · edits waiting to sync', 'offline');
    return;
  }
  setSaveState('Syncing edits…', 'saving');
}

function processIncomingScratchEdits() {
  if (!scratchCollabReady || !scratchWorkspace || !scratchVm || applyingTarget) return;
  const targetIndex = currentScratchTargetIndex();
  while (scratchIncomingEdits.length) {
    const operation = scratchIncomingEdits[0];
    if (operation.sequence <= scratchDraftSequence) {
      scratchIncomingEdits.shift();
      scratchAppliedEditIds.delete(operation.id);
      continue;
    }
    if (operation.sequence !== scratchProjectSequence + 1) return;
    if (operation.kind === 'target') {
      if (activeDrag) return;
      if (!operation.assets ||
        (operation.clientKey === clientKey && (operation.isNew || operation.action === 'delete'))) finishTargetOperation(operation);
      else {
        applyingTarget = true;
        scratchVmApplyingRemote = true;
        void targetSync.apply(operation)
          .then(() => finishTargetOperation(operation))
          .catch((error) => {
            console.error('Could not apply a sprite change:', error);
            showToast('A sprite change could not be applied. Reload the project.');
          })
          .finally(() => {
            applyingTarget = false;
            scratchVmApplyingRemote = false;
            processIncomingScratchEdits();
          });
      }
      if (applyingTarget) return;
      continue;
    }
    if (activeDrag && operation.targetIndex === targetIndex &&
        activeDrag.blockIds.includes(operation.event?.blockId)) return;
    scratchIncomingEdits.shift();
    if (!scratchAppliedEditIds.has(operation.id)) {
      try {
        const event = ScratchBlocks.Events.fromJson(operation.event, scratchWorkspace);
        const originals = scratchVm.runtime.targets.filter((candidate) => candidate.isOriginal);
        const target = originals.find((c) => !c.isStage && c.getName() === operation.targetName) ||
          originals[operation.targetIndex];
        if (!target) throw new Error('The edited Scratch target no longer exists.');
        // someone else's change landed before mine: replay mine afterwards so everyone converges
        for (const mine of scratchPendingEdits.values()) {
          if (['change', 'move'].includes(mine.event.type) && mine.event.blockId === operation.event.blockId) {
            mine.needsReplay = true;
          }
        }
        // on the Costumes/Sounds tab the block workspace is hidden: update the VM only,
        // TurboWarp redraws the blocks when the Code tab is opened again
        const blocksVisible = scratchWorkspace.getParentSvg().getBoundingClientRect().width > 0;
        if (target === scratchVm.editingTarget && blocksVisible) {
          scratchVmApplyingRemote = true;
          ScratchBlocks.Events.disable();
          try {
            event.run(true);
            scratchVm.blockListener(event);
          } finally {
            ScratchBlocks.Events.enable();
            scratchVmApplyingRemote = false;
          }
        } else {
          const previousTarget = scratchVm.runtime.getEditingTarget();
          scratchVmApplyingRemote = true;
          try {
            scratchVm.runtime.setEditingTarget(target);
            target.blocks.blocklyListen(event);
          } finally {
            scratchVm.runtime.setEditingTarget(previousTarget);
            scratchVmApplyingRemote = false;
          }
        }
      } catch (error) {
        scratchIncomingEdits.unshift(operation);
        console.error('Could not apply a collaborator block edit:', error);
        showToast('A collaborator block edit could not be applied. Reload the project to recover.');
        return;
      }
    }
    scratchAppliedEditIds.delete(operation.id);
    scratchProjectSequence = operation.sequence;
    scratchHasUnsavedChanges = true;
    scheduleScratchAutosave();
  }
}

function finishTargetOperation(operation) {
  if (scratchIncomingEdits[0]?.id === operation.id) scratchIncomingEdits.shift();
  scratchProjectSequence = operation.sequence;
  scratchTargetCount = scratchVm.runtime.targets.filter((t) => t.isOriginal).length;
  scratchHasUnsavedChanges = true;
  scheduleScratchAutosave();
}

function clearRemoteDragState() {
  myLock = null;
  const dragWorkspace = scratchWorkspace;
  for (const [blockId, movable] of originalMovability) {
    dragWorkspace?.getBlockById(blockId)?.setMovable(movable);
  }
  remoteLocks.clear();
  remoteDragTargets.clear();
  originalMovability.clear();
  if (remoteDragFrame !== null) cancelAnimationFrame(remoteDragFrame);
  remoteDragFrame = null;
}

function handleBlockDrag(event, dragWorkspace = collaborationWorkspace()) {
  if (!currentUser || (dragWorkspace === scratchWorkspace &&
      (!scratchCollabReady || scratchConflict))) return;
  if (event.isStart) {
    const pressedBlock = dragWorkspace.getBlockById(event.blockId);
    if (!pressedBlock || activeDrag) return;
    const rootBlock = pressedBlock.getRootBlock();
    const position = rootBlock.getRelativeToSurfaceXY();
    const blockIds = rootBlock.getDescendants(true).map((block) => block.id);
    activeDrag = {
      lockId: crypto.randomUUID(),
      rootBlockId: rootBlock.id,
      blockIds,
      workspace: dragWorkspace,
      targetId: dragWorkspace === scratchWorkspace ? currentScratchTargetId() : targetId,
      startX: position.x,
      startY: position.y,
      pendingEvents: [],
      granted: false,
      ended: false
    };
    if (!send({
      type: 'workspace:lock-request',
      lockId: activeDrag.lockId,
      targetId: activeDrag.targetId,
      projectRevision,
      rootBlockId: activeDrag.rootBlockId,
      blockIds
    })) {
      cancelLocalDrag('The collaboration connection is unavailable.');
    }
    return;
  }
  if (activeDrag) {
    activeDrag.ended = true;
    finishDragWhenReady(activeDrag.lockId);
  }
}

function sendDragPosition(force = false) {
  if (!activeDrag?.granted || (activeDrag.ended && !force)) return;
  const now = Date.now();
  if (!force && now - lastDragSentAt < 40) return;
  lastDragSentAt = now;
  const block = activeDrag.workspace.getBlockById(activeDrag.rootBlockId);
  if (!block) return;
  const position = block.getRelativeToSurfaceXY();
  send({
    type: 'workspace:drag',
    lockId: activeDrag.lockId,
    rootBlockId: activeDrag.rootBlockId,
    x: position.x,
    y: position.y
  });
}

function finishDragWhenReady(lockId) {
  window.setTimeout(() => {
    if (!activeDrag || activeDrag.lockId !== lockId || !activeDrag.ended) return;
    if (!activeDrag.granted) return;
    const drag = activeDrag;
    sendDragPosition(true);
    drag.pendingEvents.forEach(sendScratchProjectEdit);
    send({ type: 'workspace:lock-release', lockId: drag.lockId });
    activeDrag = null;
    sendCheckpointIfReady();
  }, 140);
}

function cancelLocalDrag(message) {
  const drag = activeDrag;
  activeDrag = null;
  for (const operation of drag?.pendingEvents || []) scratchPendingEdits.delete(operation.id);
  if (drag?.workspace.cancelCurrentGesture) drag.workspace.cancelCurrentGesture();
  const block = drag && drag.workspace.getBlockById(drag.rootBlockId);
  if (block) {
    const current = block.getRelativeToSurfaceXY();
    applyingRemote = true;
    ScratchBlocks.Events.disable();
    try {
      block.moveBy(drag.startX - current.x, drag.startY - current.y);
    } finally {
      ScratchBlocks.Events.enable();
      applyingRemote = false;
    }
  }
  if (message) showToast(message);
}

function setRemoteBlockLock(message) {
  // the server released my lock (for example a sprite was deleted): take it again
  if (message.action === 'unlocked' && myLock?.lockId === message.lockId) myLock = null;
  if (message.action === 'locked') {
    remoteLocks.set(message.lockId, message);
    applyCurrentRemoteLocks();
    return;
  }
  const lock = remoteLocks.get(message.lockId);
  if (!lock) return;
  const finalPosition = remoteDragTargets.get(message.lockId);
  const rootBlock = collaborationWorkspace().getBlockById(lock.rootBlockId);
  if (rootBlock && finalPosition) {
    const current = rootBlock.getRelativeToSurfaceXY();
    ScratchBlocks.Events.disable();
    try {
      rootBlock.moveBy(finalPosition.x - current.x, finalPosition.y - current.y);
    } finally {
      ScratchBlocks.Events.enable();
    }
  }
  for (const blockId of lock.blockIds) {
    const original = originalMovability.get(blockId);
    const block = collaborationWorkspace().getBlockById(blockId);
    if (block && original !== undefined) {
      block.setMovable(original);
      block.setEditable(true);
      block.getSvgRoot().style.filter = '';
    }
    originalMovability.delete(blockId);
  }
  remoteLocks.delete(message.lockId);
  remoteDragTargets.delete(message.lockId);
}

function applyCurrentRemoteLocks() {
  const dragWorkspace = collaborationWorkspace();
  for (const lock of remoteLocks.values()) {
    if (scratchWorkspace && lock.targetId !== currentScratchTargetId()) continue;
    for (const blockId of lock.blockIds) {
      const block = dragWorkspace.getBlockById(blockId);
      if (!block) continue;
      if (!originalMovability.has(blockId)) {
        originalMovability.set(blockId, block.isMovable());
      }
      block.setMovable(false);
      block.setEditable(false);
      block.getSvgRoot().style.filter = 'drop-shadow(0 0 4px #ff4c4c)';
    }
  }
}

function applyRemoteDrag(message) {
  if (!remoteLocks.has(message.lockId)) return;
  remoteDragTargets.set(message.lockId, {
    rootBlockId: message.rootBlockId,
    x: message.x,
    y: message.y
  });
  if (remoteDragFrame === null) remoteDragFrame = requestAnimationFrame(animateRemoteDrags);
}

function animateRemoteDrags() {
  remoteDragFrame = null;
  const dragWorkspace = collaborationWorkspace();
  let hasMovingBlocks = false;
  applyingRemote = true;
  ScratchBlocks.Events.disable();
  try {
    for (const [lockId, target] of remoteDragTargets) {
      if (!remoteLocks.has(lockId)) {
        remoteDragTargets.delete(lockId);
        continue;
      }
      const block = dragWorkspace.getBlockById(target.rootBlockId);
      if (!block) continue;
      const current = block.getRelativeToSurfaceXY();
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      block.moveBy(Math.abs(dx) < 1 ? dx : dx * 0.55, Math.abs(dy) < 1 ? dy : dy * 0.55);
      hasMovingBlocks = true;
    }
  } finally {
    ScratchBlocks.Events.enable();
    applyingRemote = false;
  }
  if (hasMovingBlocks) remoteDragFrame = requestAnimationFrame(animateRemoteDrags);
}

function renderRemoteCursor(message) {
  if (message.userId === ownConnectionId || !members.has(message.userId)) return;
  let cursor = elements.cursors.querySelector(`[data-user-id="${CSS.escape(message.userId)}"]`);
  if (!cursor) {
    cursor = document.createElement('span');
    cursor.className = 'remote-cursor';
    cursor.dataset.userId = message.userId;
    const pointer = document.createElement('span');
    pointer.className = 'remote-cursor-pointer';
    const label = document.createElement('span');
    label.className = 'remote-cursor-label';
    label.textContent = `@${message.username}`;
    cursor.append(pointer, label);
    elements.cursors.append(cursor);
  }
  cursor.style.left = `${Math.max(0, Math.min(1, message.x)) * 100}%`;
  cursor.style.top = `${Math.max(0, Math.min(1, message.y)) * 100}%`;
}

function connect() {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const query = new URLSearchParams({ room: roomId });
  socket = new WebSocket(`${protocol}//${location.host}/sync?${query}`);
  socket.addEventListener('open', () => setSaveState('Terhubung', 'saved'));
  socket.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    handleServerMessage(message);
  });
  socket.addEventListener('close', (event) => {
    if (activeDrag) {
      const drag = activeDrag;
      activeDrag = null;
      if (drag.workspace === scratchWorkspace) {
        drag.workspace.cancelCurrentGesture?.();
        for (const operation of scratchPendingEdits.values()) {
          if (operation.lockId === drag.lockId) delete operation.lockId;
        }
      } else {
        pendingOps.push(...drag.pendingEvents.map((operation) => {
          const pending = { ...operation };
          delete pending.lockId;
          return pending;
        }));
        workspace.cancelCurrentGesture?.();
      }
    }
    setSaveState('Connection lost', 'offline');
    if (event.code === 4003) {
      stopVoice();
      const url = new URL(location.href);
      url.search = '';
      location.replace(url.pathname);
      return;
    }
    if (event.code === 4001) {
      stopVoice();
      currentUser = null;
      cloudWelcomeReceived = false;
      scratchConflict = false;
      scratchHasUnsavedChanges = false;
      clearTimeout(scratchSaveTimer);
      location.replace(location.href);
      return;
    }
    window.setTimeout(() => {
      if (currentUser && roomId) connect();
    }, 1500);
  });
  socket.addEventListener('error', () => setSaveState('Reconnecting…', 'offline'));
}

function handleServerMessage(message) {
  if (message.type === 'welcome') {
    ownConnectionId = message.id;
    const sameProject = projectRevision === null || projectRevision === message.projectRevision;
    if (!sameProject && pendingOps.length) {
      pendingOps = [];
      showToast('The shared project was replaced while you were offline. Unsynced local edits were discarded.');
    }
    projectRevision = message.projectRevision;
    baseSequence = message.baseSequence;
    scratchProjectSequence = message.projectDraftSequence || 0;
    scratchDraftSequence = message.projectDraftSequence || 0;
    scratchServerSequence = message.projectSequence || 0;
    scratchTargetCount = message.projectTargetCount || 0;
    scratchCollabReady = false;
    targetId = message.targetId || 'sprite1';
    setProjectMetadata(message.projectName);
    clearRemoteDragState();
    const operations = message.events || [];
    loadServerState(message.snapshot, operations, message.sequence);
    const acceptedIds = new Set([...(message.acceptedIds || []), ...operations.map((operation) => operation.id)]);
    pendingOps = pendingOps.filter((operation) => !acceptedIds.has(operation.id));
    applyingRemote = true;
    ScratchBlocks.Events.disable();
    try {
      for (const operation of pendingOps) {
        delete operation.lockId;
        operation.targetId = targetId;
        operation.baseSequence = baseSequence;
        try {
          const event = ScratchBlocks.Events.fromJson(operation.event, workspace);
          event.run(true);
        } catch (error) {
          console.error('Could not restore a pending local change:', error);
        }
      }
    } finally {
      ScratchBlocks.Events.enable();
      applyingRemote = false;
    }
    pendingOps.forEach(sendWorkspaceOperation);
    renderChat(message.messages || []);
    updateMembers(message.members || []);
    if (voiceEnabled) send({ type: 'voice:state', active: true });
    cloudWelcomeReceived = true;
    if (scratchVm) void syncScratchProjectFromCloud();
    if (scratchConflict) {
      setSaveState('Conflict · local draft retained', 'offline');
    } else {
      setSaveState(pendingOps.length ? 'Syncing changes…' : 'Saved to cloud',
        pendingOps.length ? 'saving' : 'saved');
    }
    return;
  }
  if (message.type === 'presence') {
    updateMembers(message.members || []);
    return;
  }
  if (message.type === 'project:permissions-updated') {
    if (message.userId === currentUser?.id) {
      projectRole = message.role;
      applyEditorPermissions();
      if (projectRole === 'viewer' && activeDrag) {
        cancelLocalDrag('Your access changed to viewer.');
      }
    }
    if (elements.permissionsDialog.open) void openPermissionsDialog();
    return;
  }
  if (message.type === 'inbox:invitation') {
    if (!elements.dashboard.hidden) void loadDashboard();
    return;
  }
  if (message.type === 'project:update') {
    return;
  }
  if (message.type === 'workspace:lock-denied') {
    if (myLock?.lockId === message.lockId) {
      myLock = null;
      ScratchBlocks.selected?.unselect();
      showToast(message.reason || `@${message.username} is editing this block.`);
    }
    return;
  }
  if (message.type === 'workspace:lock-state') {
    setRemoteBlockLock(message);
    return;
  }
  if (message.type === 'workspace:drag') {
    applyRemoteDrag(message);
    return;
  }
  if (message.type === 'project:replaced') {
    if (scratchVm && message.actorUserId === currentUser?.id &&
        (cloudLoadInProgress || projectImportInProgress)) return;
    const hadLocalDraft = scratchHasUnsavedChanges || scratchSaveInProgress ||
      scratchSavePending || scratchPendingEdits.size > 0;
    if (scratchVm && message.actorUserId !== currentUser?.id && hadLocalDraft) {
      if (activeDrag) cancelLocalDrag('The project was replaced. Your current drag was cancelled.');
      scratchConflict = true;
      scratchSavePending = false;
      clearTimeout(scratchSaveTimer);
      setSaveState('Conflict · local draft retained', 'offline');
      showToast('Another collaborator replaced the project while you had local edits. Your local draft is still open; download it before reloading.');
      return;
    }
    if (activeDrag) cancelLocalDrag('The project was replaced. Your current drag was cancelled.');
    targetId = message.targetId;
    projectRevision = message.projectRevision;
    setProjectMetadata(message.name);
    baseSequence = message.baseSequence;
    sourceProjectBytes = null;
    pendingOps = [];
    clearRemoteDragState();
    lastSequence = message.sequence;
    loadServerState(message.snapshot, [], message.sequence);
    scratchProjectSequence = 0;
    scratchDraftSequence = 0;
    scratchServerSequence = 0;
    scratchTargetCount = 0;
    scratchPendingEdits.clear();
    scratchIncomingEdits = [];
    scratchAppliedEditIds.clear();
    scratchHasUnsavedChanges = false;
    scratchConflict = false;
    scratchCollabReady = false;
    if (scratchVm) {
      if (message.actorUserId !== currentUser?.id) void syncScratchProjectFromCloud();
    }
    if (!scratchConflict) setSaveState('Project imported · saved to cloud', 'saved');
    return;
  }
  if (message.type === 'workspace:reset') {
    if (activeDrag) cancelLocalDrag('The shared project changed. Your current drag was cancelled.');
    baseSequence = message.baseSequence;
    targetId = message.targetId;
    projectRevision = message.projectRevision || projectRevision;
    pendingOps = [];
    clearRemoteDragState();
    lastSequence = message.sequence;
    loadServerState(message.snapshot, message.events || [], message.sequence);
    showToast('The shared project changed. Your editor has been synced.');
    return;
  }
  if (message.type === 'workspace:event') {
    if (message.targetId !== targetId || message.sequence <= lastSequence) return;
    applyingRemote = true;
    ScratchBlocks.Events.disable();
    try {
      const event = ScratchBlocks.Events.fromJson(message.event, workspace);
      event.run(true);
      lastSequence = message.sequence;
    } catch (error) {
      console.error('Could not apply a collaborator change:', error);
      showToast('A block change could not be applied. Reload the project.');
    } finally {
      ScratchBlocks.Events.enable();
      applyingRemote = false;
    }
    return;
  }
  if (message.type === 'project:edit') {
    if (!scratchVm || message.projectRevision !== projectRevision ||
        !Number.isSafeInteger(message.sequence) || message.sequence <= scratchDraftSequence) return;
    scratchServerSequence = Math.max(scratchServerSequence, message.sequence);
    if (!scratchIncomingEdits.some((operation) => operation.id === message.id) &&
        !scratchAppliedEditIds.has(message.id)) {
      scratchIncomingEdits.push(message);
      scratchIncomingEdits.sort((left, right) => left.sequence - right.sequence);
    }
    processIncomingScratchEdits();
    return;
  }
  if (message.type === 'project:edit-accepted') {
    const operation = scratchPendingEdits.get(message.id);
    if (operation) {
      scratchPendingEdits.delete(message.id);
      operation.sequence = message.sequence;
      if (!operation.needsReplay) scratchAppliedEditIds.add(message.id);
      scratchIncomingEdits.push(operation);
      scratchIncomingEdits.sort((left, right) => left.sequence - right.sequence);
      scratchServerSequence = Math.max(scratchServerSequence, message.sequence);
      processIncomingScratchEdits();
    }
    return;
  }
  if (message.type === 'project:edit-rejected') {
    const operation = scratchPendingEdits.get(message.id);
    scratchPendingEdits.delete(message.id);
    if (operation) {
      showToast(message.message || 'That edit was rejected. Reloading the shared version.');
      scratchIncomingEdits = [];
      void syncScratchProjectFromCloud();
      return;
    }
    showToast(message.message || 'A collaborator block edit was rejected.');
    return;
  }
  if (message.type === 'project:draft-saved') {
    if (message.sequence <= scratchProjectSequence) {
      scratchDraftSequence = Math.max(scratchDraftSequence, message.sequence);
    }
    return;
  }
  if (message.type === 'project:draft-needed') {
    scratchSavePending = true;
    scratchHasUnsavedChanges = true;
    clearTimeout(scratchSaveTimer);
    scratchSaveTimer = setTimeout(() => {
      void saveScratchProjectToCloud();
    }, 0);
    showToast(message.message || 'Saving a project draft before continuing.');
    return;
  }
  if (message.type === 'workspace:accepted') {
    pendingOps = pendingOps.filter((operation) => operation.id !== message.id);
    lastSequence = Math.max(lastSequence, message.sequence);
    if (checkpointRequested !== null) checkpointRequested = Math.max(checkpointRequested, message.sequence);
    sendCheckpointIfReady();
    if (!pendingOps.length) {
      setSaveState(`Saved ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`, 'saved');
    } else {
      setSaveState('Saving changes…', 'saving');
    }
    return;
  }
  if (message.type === 'workspace:rejected') {
    pendingOps = pendingOps.filter((operation) => operation.id !== message.id);
    showToast(message.message || 'A block change was rejected by the server.');
    sendCheckpointIfReady();
    return;
  }
  if (message.type === 'snapshot:request') {
    if (checkpointRequested !== message.sequence) checkpointInFlight = false;
    checkpointRequested = message.sequence;
    sendCheckpointIfReady();
    return;
  }
  if (message.type === 'snapshot:compacted') {
    baseSequence = message.sequence;
    if (checkpointRequested !== null && message.sequence >= checkpointRequested) {
      checkpointRequested = null;
      checkpointInFlight = false;
    }
    return;
  }
  if (message.type === 'workspace:cursor') {
    renderRemoteCursor(message);
    return;
  }
  if (message.type === 'chat:message') {
    appendChat(message.message);
    return;
  }
  if (message.type === 'voice:signal') {
    handleVoiceSignal(message.from, message.signal);
    return;
  }
  if (message.type === 'error') showToast(message.message || 'Something went wrong.');
}

function updateMembers(list) {
  const next = new Map(list.map((member) => [member.id, member]));
  for (const [peerId, peer] of peers) {
    if (!next.has(peerId)) {
      peer.connection.close();
      peer.audio.remove();
      peers.delete(peerId);
      pendingCandidates.delete(peerId);
    }
  }
  members.clear();
  for (const [id, member] of next) members.set(id, member);
  for (const cursor of elements.cursors.querySelectorAll('[data-user-id]')) {
    if (!members.has(cursor.dataset.userId)) cursor.remove();
  }
  renderMembers();
  if (voiceEnabled) startVoiceConnections();
}

function renderMembers() {
  elements.avatarStack.replaceChildren();
  for (const member of [...members.values()].slice(0, 4)) {
    const avatar = document.createElement('span');
    avatar.className = `avatar ${member.voice ? 'speaking' : ''}`;
    avatar.textContent = member.name.slice(0, 1).toUpperCase();
    avatar.title = `${member.name}${member.voice ? ' · voice active' : ''}`;
    elements.avatarStack.append(avatar);
  }
  const others = members.size - 4;
  if (others > 0) {
    const count = document.createElement('span');
    count.className = 'avatar avatar-extra';
    count.textContent = `+${others}`;
    elements.avatarStack.append(count);
  }
  elements.onlineCount.textContent = `${members.size} online`;
}

function renderChat(messages) {
  elements.messages.replaceChildren();
  messages.forEach(appendChat);
  elements.messages.scrollTop = elements.messages.scrollHeight;
}

function appendChat(message) {
  if (!message || typeof message.text !== 'string') return;
  const row = document.createElement('article');
  row.className = `chat-message ${message.userId === currentUser?.id ? 'own-message' : ''}`;
  const meta = document.createElement('div');
  meta.className = 'message-meta';
  const name = document.createElement('strong');
  name.textContent = message.userId === currentUser?.id ? 'You' : `@${message.username || message.name}`;
  const time = document.createElement('time');
  time.textContent = new Date(message.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  meta.append(name, time);
  const text = document.createElement('p');
  text.textContent = message.text;
  row.append(meta, text);
  elements.messages.append(row);
  elements.messages.scrollTop = elements.messages.scrollHeight;
}

elements.chatForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = elements.chatInput.value.trim();
  if (!text) return;
  if (!send({ type: 'chat:send', text })) {
    showToast('You are not connected to the room chat yet.');
    return;
  }
  elements.chatInput.value = '';
});

elements.uploadButton.addEventListener('click', () => elements.sb3Input.click());
elements.sb3Input.addEventListener('change', async () => {
  const file = elements.sb3Input.files?.[0];
  if (!file) return;
  elements.uploadButton.disabled = true;
  elements.downloadButton.disabled = true;
  setSaveState('Importing project…', 'saving');
  try {
    await importSb3(file);
  } catch (error) {
    showToast(error.message || 'The Scratch project could not be imported.');
    setSaveState('Import failed', 'offline');
  } finally {
    elements.sb3Input.value = '';
    elements.uploadButton.disabled = false;
    elements.downloadButton.disabled = false;
  }
});
elements.downloadButton.addEventListener('click', async () => {
  elements.downloadButton.disabled = true;
  try {
    await downloadSb3();
    showToast('Downloaded the latest project as a .sb3 file.');
  } catch (error) {
    showToast(error.message || 'The Scratch project could not be downloaded.');
  } finally {
    elements.downloadButton.disabled = false;
  }
});

elements.inviteButton.addEventListener('click', async () => {
  let inviteUrl;
  try {
    const result = await api(`/api/projects/${roomId}/invite`, { method: 'POST', body: '{}' });
    inviteUrl = new URL(location.href);
    inviteUrl.searchParams.set('invite', result.invite);
    await navigator.clipboard.writeText(inviteUrl.href);
    showToast('Invite link copied. Share it with your collaborators.');
  } catch (error) {
    if (inviteUrl) showToast(`Copy this invite link: ${inviteUrl.href}`);
    else showToast(error.message || 'Could not create an invite link.');
  }
});

elements.createProjectButton.addEventListener('click', createWorkspace);
elements.permissionsButton.addEventListener('click', openPermissionsDialog);
elements.permissionsClose.addEventListener('click', () => elements.permissionsDialog.close());
elements.inviteUserForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  elements.permissionsError.textContent = '';
  const submit = elements.inviteUserForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const result = await api(`/api/projects/${roomId}/invitations`, {
      method: 'POST',
      body: JSON.stringify({
        username: elements.inviteUsername.value,
        role: elements.inviteRole.value
      })
    });
    elements.inviteUsername.value = '';
    elements.permissionsError.textContent =
      `Invitation sent to @${result.invitation.username} as ${result.invitation.role}.`;
  } catch (error) {
    elements.permissionsError.textContent = error.message || 'Could not invite that account.';
  } finally {
    submit.disabled = false;
  }
});
elements.workspacesButton.addEventListener('click', async () => {
  if (scratchHasUnsavedChanges || scratchPendingEdits.size || scratchIncomingEdits.length) {
    await saveScratchProjectToCloud();
    if (scratchHasUnsavedChanges || scratchPendingEdits.size || scratchIncomingEdits.length) {
      showToast('Wait for project changes to save before leaving this workspace.');
      return;
    }
  }
  const url = new URL(location.href);
  url.search = '';
  location.assign(url.pathname);
});

elements.loginTab.addEventListener('click', () => setAuthMode('login'));
elements.registerTab.addEventListener('click', () => setAuthMode('register'));
elements.authForm.addEventListener('submit', authenticate);
elements.logoutButton.addEventListener('click', async () => {
  stopVoice();
  currentUser = null;
  cloudWelcomeReceived = false;
  scratchConflict = false;
  scratchHasUnsavedChanges = false;
  clearTimeout(scratchSaveTimer);
  if (scratchVm) {
    scratchVm = null;
    scratchWorkspace = null;
  }
  elements.editorPanel.classList.remove('official-editor-active');
  socket?.close();
  try {
    await api('/api/auth/logout', { method: 'POST', body: '{}' });
  } catch (error) {
    showToast(error.message);
  }
  location.replace(location.pathname);
});
elements.dashboardLogoutButton.addEventListener('click', () => elements.logoutButton.click());

elements.voiceButton.addEventListener('click', async () => {
  if (voiceEnabled) {
    stopVoice();
    return;
  }
  try {
    localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    voiceEnabled = true;
    elements.voiceButton.textContent = 'Mute voice';
    elements.voiceButton.classList.add('active');
    elements.voiceButton.setAttribute('aria-pressed', 'true');
    elements.voiceHint.textContent = 'Microphone on · voice connects directly between collaborators.';
    send({ type: 'voice:state', active: true });
    startVoiceConnections();
  } catch (error) {
    showToast(error.name === 'NotAllowedError' ? 'Microphone permission was denied.' : 'A microphone is not available.');
  }
});

function stopVoice() {
  voiceEnabled = false;
  localStream?.getTracks().forEach((track) => track.stop());
  localStream = null;
  for (const peer of peers.values()) {
    peer.connection.close();
    peer.audio.remove();
  }
  peers.clear();
  send({ type: 'voice:state', active: false });
  elements.voiceButton.textContent = 'Voice';
  elements.voiceButton.classList.remove('active');
  elements.voiceButton.setAttribute('aria-pressed', 'false');
  elements.voiceHint.textContent = 'Turn on voice to talk with your collaborators.';
}

function startVoiceConnections() {
  if (!voiceEnabled || !ownConnectionId) return;
  for (const member of members.values()) {
    if (member.id === ownConnectionId || !member.voice || peers.has(member.id)) continue;
    if (ownConnectionId.localeCompare(member.id) < 0) createPeer(member.id, true);
  }
}

function createPeer(peerId, initiator) {
  if (!localStream || peers.has(peerId)) return peers.get(peerId);
  const connection = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
  });
  const audio = document.createElement('audio');
  audio.autoplay = true;
  audio.dataset.peerId = peerId;
  document.body.append(audio);
  const peer = { connection, audio };
  peers.set(peerId, peer);
  localStream.getTracks().forEach((track) => connection.addTrack(track, localStream));
  connection.ontrack = (event) => {
    audio.srcObject = event.streams[0];
    audio.play().catch(() => {});
  };
  connection.onicecandidate = (event) => {
    if (event.candidate) send({
      type: 'voice:signal',
      target: peerId,
      signal: { candidate: event.candidate }
    });
  };
  connection.onconnectionstatechange = () => {
    if (['failed', 'closed'].includes(connection.connectionState)) {
      audio.remove();
      peers.delete(peerId);
    }
  };
  if (initiator) {
    connection.createOffer()
      .then((offer) => connection.setLocalDescription(offer))
      .then(() => send({
        type: 'voice:signal',
        target: peerId,
        signal: { description: connection.localDescription }
      }))
      .catch((error) => {
        console.error('Could not start voice connection:', error);
        showToast('Could not start the voice connection.');
      });
  }
  return peer;
}

async function handleVoiceSignal(peerId, signal) {
  if (!voiceEnabled || !localStream || !signal) return;
  let peer = peers.get(peerId);
  if (!peer && signal.description?.type === 'offer') peer = createPeer(peerId, false);
  if (!peer) return;
  try {
    if (signal.description) {
      await peer.connection.setRemoteDescription(signal.description);
      const waiting = pendingCandidates.get(peerId) || [];
      pendingCandidates.delete(peerId);
      for (const candidate of waiting) await peer.connection.addIceCandidate(candidate);
      if (signal.description.type === 'offer') {
        const answer = await peer.connection.createAnswer();
        await peer.connection.setLocalDescription(answer);
        send({
          type: 'voice:signal',
          target: peerId,
          signal: { description: peer.connection.localDescription }
        });
      }
    } else if (signal.candidate) {
      if (peer.connection.remoteDescription) await peer.connection.addIceCandidate(signal.candidate);
      else pendingCandidates.set(peerId, [...(pendingCandidates.get(peerId) || []), signal.candidate]);
    }
  } catch (error) {
    console.error('Voice negotiation failed:', error);
    showToast('Voice disconnected. Turn voice off and on to reconnect.');
  }
}

async function boot() {
  setAuthMode('login');
  getRoomFromUrl();
  try {
    const result = await api('/api/auth/me');
    if (result.user) {
      await enterEditor(result.user);
    } else {
      elements.authScreen.hidden = false;
    }
  } catch (error) {
    elements.authScreen.hidden = false;
    elements.authError.textContent = error.message;
  }
}

boot();

function bindToggle(id, apply) {
  const button = document.querySelector(id);
  button.addEventListener('click', () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    if (apply(on) !== false) button.setAttribute('aria-pressed', String(on));
  });
}
bindToggle('#chat-toggle', (on) => {
  document.querySelector('.workspace-shell').classList.toggle('chat-open', on);
  window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
});
