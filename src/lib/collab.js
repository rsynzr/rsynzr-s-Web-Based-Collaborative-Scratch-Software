// The live connection of one workspace: who is here, chat, voice and cursors. Both editors use it.
import { avatar, el, icon, personColour, toast } from './ui.js';
import { createVoice } from './voice.js';
import { createMusic } from './music.js';

export function createCollab({ roomId, user, onMessage, onOpen, onLost, onClosed, setStatus }) {
  const $ = (id) => document.querySelector(id);
  const nodes = {
    avatars: $('#avatars'), messages: $('#messages'), form: $('#chat-form'), input: $('#chat-input'), chat: $('#chat-panel'),
    chatButton: $('#chat-button'), badge: $('#chat-badge'), voiceButton: $('#voice-button'), voiceBar: $('#voice-bar'), cursors: $('#remote-cursors'), online: $('#online-count')
  };
  const members = new Map();
  const cursors = new Map();
  let socket = null;
  let ownId = null;
  let attempts = 0;
  let unread = 0;
  let closed = false;

  const send = (payload) => {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(payload));
    return true;
  };
  const voice = createVoice({ send, members: () => members, ownId: () => ownId, changed: showVoice, ice: () => iceServers });
  const music = createMusic(voice);
  let iceServers = null;
  $('#voice-music').addEventListener('click', () => void music.open());
  $('#voice-settings').addEventListener('click', () => voice.settings());
  for (const [type, on] of [['pointerdown', true], ['pointerup', false], ['pointerleave', false], ['pointercancel', false]]) $('#voice-bar').addEventListener(type, () => voice.hold(on));
  $('#voice-bar').addEventListener('contextmenu', (event) => event.preventDefault()); // a long press is how you talk

  function connect() {
    const address = `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/sync?room=${roomId}`;
    socket = new WebSocket(address);
    socket.addEventListener('message', (event) => {
      try { receive(JSON.parse(event.data)); } catch (error) { console.error('Could not handle a message:', error); }
    });
    socket.addEventListener('close', (event) => {
      if (closed) return;
      if ([4001, 4003, 4004, 4005].includes(event.code)) { voice.leave(); onClosed(event.code); return; }
      setStatus('offline');
      onLost();
      members.clear();
      showMembers();
      attempts += 1;
      setTimeout(connect, Math.min(15_000, 800 * 1.6 ** attempts) + Math.random() * 500);
    });
  }

  function receive(message) {
    if (message.type === 'welcome') {
      attempts = 0;
      ownId = message.id;
      iceServers = message.iceServers;
      voice.reconnected();
      setMembers(message.members || []);
      void voice.resume();
      nodes.messages.replaceChildren();
      (message.messages || []).forEach((item) => addMessage(item, false));
      nodes.messages.scrollTop = nodes.messages.scrollHeight;
      onOpen(message);
    } else if (message.type === 'presence') setMembers(message.members || []);
    else if (message.type === 'chat:message') addMessage(message.message, true);
    else if (message.type === 'voice:signal') void voice.receive(message.from, message.signal);
    else if (message.type === 'voice:music') voice.playMusic(message.song, message.elapsed);
    else if (message.type === 'error') toast(message.message || 'Something went wrong.', 'bad');
    else onMessage(message);
  }

  // ---- people ----
  function setMembers(list) {
    members.clear();
    for (const member of list) members.set(member.id, member);
    for (const id of [...cursors.keys()]) if (!members.has(id)) removeCursor(id);
    showMembers();
    voice.update();
  }
  function showMembers() {
    // One face per account, even with several tabs open.
    const people = [...new Map([...members.values()].sort((a, b) => Number(a.voice) - Number(b.voice)).map((member) => [member.userId, member])).values()];
    nodes.avatars.replaceChildren(...people.slice(0, 5).map((member) => {
      const node = avatar(member.name, member.username, `avatar${member.voice ? ' talking' : ''}`);
      node.title = `${member.name} (@${member.username})${member.userId === user.id ? ', you' : ''}${member.voice ? ', in voice' : ''}`;
      return node;
    }), ...(people.length > 5 ? [el('span', { class: 'avatar extra', text: `+${people.length - 5}` })] : []));
    nodes.online.textContent = people.length === 1 ? 'Only you are here' : `${people.length} people here`;
  }

  // ---- chat ----
  const chatOpen = () => !nodes.chat.hidden;
  function addMessage(message, isNew) {
    if (typeof message?.text !== 'string') return;
    const tagged = message.text.split(/\s+/).includes(`@${user.username}`);
    const mine = message.userId === user.id;
    const previous = nodes.messages.lastElementChild;
    const together = previous?.dataset.user === message.userId && message.time - Number(previous.dataset.time) < 120_000;
    const row = el('article', { class: `message${mine ? ' mine' : ''}${together ? ' together' : ''}`, dataset: { user: message.userId, time: message.time } },
      !together && el('header', {}, el('b', { text: mine ? 'You' : message.name || message.username }), el('time', { text: new Date(message.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })),
      el('p', {}, ...rich(message.text)), message.media && player(message.media));
    if (!together) row.style.setProperty('--person', personColour(message.username));
    const atEnd = nodes.messages.scrollHeight - nodes.messages.scrollTop - nodes.messages.clientHeight < 80;
    nodes.messages.append(row);
    if (atEnd || mine) nodes.messages.scrollTop = nodes.messages.scrollHeight;
    if (isNew && !mine && tagged) toast(`${message.name || message.username} tagged you`);
    if (isNew && !mine && !chatOpen()) {
      unread += 1;
      showUnread();
      toast(`${message.name || message.username}: ${message.text.slice(0, 80) || 'sent a file'}`);
    }
  }
  function showUnread() {
    nodes.badge.hidden = unread === 0;
    nodes.badge.textContent = unread > 9 ? '9+' : unread;
    nodes.chatButton.setAttribute('aria-label', unread ? `Chat, ${unread} new` : 'Chat');
  }
  function toggleChat(open = !chatOpen()) {
    nodes.chat.hidden = !open;
    nodes.chatButton.setAttribute('aria-pressed', String(open));
    if (open) { unread = 0; showUnread(); nodes.messages.scrollTop = nodes.messages.scrollHeight; nodes.input.focus(); }
    window.dispatchEvent(new Event('resize'));
  }
  nodes.chatButton.addEventListener('click', () => toggleChat());
  $('#chat-close').addEventListener('click', () => toggleChat(false));
  const rich = (text) => text.split(/(```[\s\S]*?```|`[^`\n]+`|\[\[block:[^|\]]+\|[^\]]*\]\]|@[\w.-]*\w)/).filter(Boolean).map((part) => {
    if (part.startsWith('```')) return el('pre', {}, el('code', { text: part.slice(3, -3).trim() }));
    if (part.startsWith('`') && part.length > 2) return el('code', { text: part.slice(1, -1) });
    const tag = /^\[\[block:([^|\]]+)\|([^\]]*)\]\]$/.exec(part);
    if (tag) {
      const link = el('button', { class: 'button quiet', type: 'button', text: `🧩 ${tag[2]}` });
      link.addEventListener('click', () => window.dispatchEvent(new CustomEvent('chat:show-block', { detail: tag[1] })));
      return link;
    }
    return part.startsWith('@') ? el('span', { class: 'mention', text: part }) : document.createTextNode(part);
  });
  const player = (src) => src.startsWith('data:image') ? el('img', { src, alt: 'Shared image' }) : el(src.startsWith('data:video') ? 'video' : 'audio', { src, controls: '' });

  const insert = (text) => {
    nodes.input.setRangeText(text, nodes.input.selectionStart, nodes.input.selectionEnd, 'end');
    nodes.input.focus();
  };
  const MAX_FILE = 1_000_000;
  const readData = (blob) => new Promise((done, fail) => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.onerror = fail; reader.readAsDataURL(blob); });
  async function sendFile(blob) {
    if (blob.size > MAX_FILE && /^image\/(png|jpeg|webp)/.test(blob.type)) { // shrink large photos
      const image = await createImageBitmap(blob);
      const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
      const canvas = el('canvas', {});
      canvas.width = image.width * scale; canvas.height = image.height * scale;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.8));
    }
    if (blob.size > MAX_FILE) return toast('The file is too big. The limit is 1 MB.', 'bad');
    if (!send({ type: 'chat:send', text: nodes.input.value.trim(), media: await readData(blob) })) return toast('You are offline. The file was not sent.', 'bad');
    nodes.input.value = '';
  }
  const picker = el('input', { type: 'file', accept: 'image/*,video/*' });
  picker.addEventListener('change', () => { if (picker.files[0]) void sendFile(picker.files[0]).catch(() => toast('Could not read the file.', 'bad')); picker.value = ''; });
  $('#chat-file').addEventListener('click', () => picker.click());

  let recorder = null;
  $('#chat-record').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (recorder) return recorder.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parts = [];
      recorder = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 });
      const limit = setTimeout(() => recorder?.stop(), 60_000);
      recorder.ondataavailable = (e) => parts.push(e.data);
      recorder.onstop = () => {
        clearTimeout(limit);
        stream.getTracks().forEach((track) => track.stop());
        void sendFile(new Blob(parts, { type: recorder.mimeType }));
        recorder = null;
        button.textContent = '🎤'; button.setAttribute('aria-pressed', 'false');
      };
      recorder.start();
      button.textContent = '⏹'; button.setAttribute('aria-pressed', 'true');
    } catch { recorder = null; toast('Could not use the microphone.', 'bad'); }
  });
  $('#chat-code').addEventListener('click', () => insert('```\n\n```'));
  $('#chat-block').addEventListener('click', () => {
    const detail = {};
    window.dispatchEvent(new CustomEvent('chat:pick-block', { detail }));
    if (detail.id) insert(`[[block:${detail.id}|${detail.label}]] `);
    else toast('Select an Arduino block first.');
  });
  const suggest = () => {
    const typed = /@([\w.-]*)$/.exec(nodes.input.value.slice(0, nodes.input.selectionStart));
    const names = typed ? [...new Set([...members.values()].map((m) => m.username))].filter((n) => n !== user.username && n.startsWith(typed[1])) : [];
    $('#chat-mentions').replaceChildren(...names.map((name) => {
      const button = el('button', { class: 'button quiet', type: 'button', text: `@${name}` });
      button.addEventListener('click', () => { nodes.input.selectionStart -= typed[1].length; insert(`${name} `); $('#chat-mentions').replaceChildren(); });
      return button;
    }));
  };
  nodes.input.addEventListener('input', suggest);
  nodes.input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); nodes.form.requestSubmit(); }
  });
  nodes.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = nodes.input.value.trim();
    if (!text) return;
    if (send({ type: 'chat:send', text })) nodes.input.value = '';
    else toast('You are offline. The message was not sent.', 'bad');
  });

  // ---- voice ----
  function showVoice() {
    nodes.voiceButton.setAttribute('aria-pressed', String(voice.active));
    nodes.voiceButton.title = voice.active ? 'Leave voice' : 'Talk with everyone here';
    nodes.voiceButton.replaceChildren(icon(voice.active ? 'hangup' : 'mic'), el('span', { text: voice.active ? 'Leave voice' : 'Voice' }));
    const ptt = voice.mode === 'ptt';
    // With a keyboard the talk key is enough. Touch screens keep a button to hold.
    const touch = matchMedia('(pointer: coarse)').matches;
    nodes.voiceBar.hidden = !voice.active || (ptt && !touch);
    nodes.voiceBar.classList.toggle('talk', ptt);
    $('#voice-settings').hidden = !voice.active;
    music.sync();
    nodes.voiceBar.replaceChildren(icon(voice.muted ? 'micOff' : 'mic', 16), el('span', { text: ptt ? 'Hold to talk' : voice.muted ? 'Muted' : 'Mute' }));
    nodes.voiceBar.setAttribute('aria-pressed', String(voice.muted));
  }
  nodes.voiceButton.addEventListener('click', () => (voice.active ? voice.leave() : void voice.join()));
  nodes.voiceBar.addEventListener('click', () => { if (voice.mode !== 'ptt') voice.toggleMute(); });
  showVoice();

  // ---- cursors ----
  function removeCursor(id) { cursors.get(id)?.node.remove(); cursors.delete(id); }
  function moveCursor(id, username, place) {
    if (id === ownId || !members.has(id)) return;
    let cursor = cursors.get(id);
    if (!cursor) {
      const node = el('span', { class: 'remote-cursor' });
      node.style.setProperty('--person', personColour(username));
      node.innerHTML = '<svg viewBox="0 0 16 20" width="16" height="20" aria-hidden="true"><path d="M1 1l13 10-6 1-3 6z"/></svg>';
      node.append(el('b', { text: members.get(id).name || username }));
      nodes.cursors.append(node);
      cursor = { node };
      cursors.set(id, cursor);
    }
    Object.assign(cursor, { place, time: Date.now() });
  }
  /** @param {(place: object) => {x: number, y: number}|null} toScreen turns a place in the project into a place on this screen */
  function drawCursors(toScreen) {
    for (const cursor of cursors.values()) {
      const at = toScreen(cursor.place);
      const visible = at && Date.now() - cursor.time < 12_000;
      cursor.node.style.opacity = visible ? 1 : 0;
      if (at) cursor.node.style.transform = `translate(${at.x}px, ${at.y}px)`;
    }
  }

  return {
    connect, send, members, moveCursor, drawCursors, toggleChat,
    get ownId() { return ownId; },
    close() { closed = true; voice.leave(); socket?.close(); }
  };
}
