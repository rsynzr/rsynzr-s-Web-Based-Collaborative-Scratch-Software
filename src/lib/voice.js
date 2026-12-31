// Voice chat straight between browsers. The server only passes the connection messages along.
import { toast } from './ui.js';
import { carry } from './failover.js';

export function createVoice({ send, members, ownId, changed, ice }) {
  const prefs = { echo: true, mode: 'vad', level: 12, key: 'Space' };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('voice') || '{}')); } catch {}
  let held = false, meter, context, timer, quietAt = 0, queue = Promise.resolve();
  const gate = (open) => stream?.getAudioTracks().forEach((t) => { t.enabled = !muted && open; });
  const hold = (on) => { held = on; if (prefs.mode === 'ptt') gate(on); };
  // A button outside a dialog keeps the focus after a click. There the talk key has to talk, not press it again.
  const typing = (e) => e.target.closest?.('input, textarea, select, dialog button, [contenteditable="true"]');
  const down = (e) => { if (stream && prefs.mode === 'ptt' && e.code === prefs.key && !typing(e)) { e.preventDefault(); hold(true); } };
  const up = (e) => { if (e.code !== prefs.key) return; if (held) e.preventDefault(); hold(false); };
  const listenForKey = (target) => {
    target.addEventListener('keydown', down, true);
    target.addEventListener('keyup', up, true);
    target.addEventListener('blur', () => hold(false));
  };
  listenForKey(window);
  addEventListener('editor-frame', (e) => listenForKey(e.detail)); // keys pressed inside the Scratch editor stay in its frame
  /** Listens to a copy of the microphone, so the level is still heard while nothing is sent. */
  function listen() {
    const copy = stream.clone();
    context = new AudioContext();
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(copy).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    meter = copy;
    timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      const volume = Math.sqrt(data.reduce((sum, x) => sum + (x - 128) ** 2, 0) / data.length) * 4;
      if (volume >= prefs.level) quietAt = Date.now() + 350;
      gate(prefs.mode === 'open' || (prefs.mode === 'ptt' ? held : Date.now() < quietAt));
      const bar = document.querySelector('#voice-level');
      if (bar) bar.value = volume;
    }, 50);
  }
  function unlisten() { clearInterval(timer); meter?.getTracks().forEach((t) => t.stop()); void context?.close(); }
  const peers = new Map();
  const early = new Map(); // network details that arrive before the description they belong to
  let stream = null;
  let muted = false;

  function drop(id) {
    const peer = peers.get(id);
    if (!peer) return;
    peers.delete(id);
    peer.connection.onconnectionstatechange = null;
    peer.connection.close();
    peer.audio.remove();
  }

  function connect(id, initiator) {
    if (!stream) return null;
    drop(id);
    const connection = new RTCPeerConnection({ iceServers: ice?.() || [{ urls: 'stun:stun.l.google.com:19302' }] });
    const audio = document.createElement('audio');
    audio.autoplay = true;
    document.body.append(audio);
    const peer = { connection, audio };
    peers.set(id, peer);
    stream.getTracks().forEach((track) => connection.addTrack(track, stream));
    connection.ontrack = (event) => { [audio.srcObject] = event.streams; audio.play().catch(() => {}); };
    connection.onicecandidate = (event) => { if (event.candidate) send({ type: 'voice:signal', target: id, signal: { candidate: event.candidate } }); };
    connection.onconnectionstatechange = () => {
      if (!['failed', 'closed'].includes(connection.connectionState) || peers.get(id) !== peer) return;
      drop(id);
      setTimeout(update, 1000); // try again
    };
    if (initiator) {
      connection.createOffer().then((offer) => connection.setLocalDescription(offer))
        .then(() => send({ type: 'voice:signal', target: id, signal: { description: connection.localDescription } }))
        .catch((error) => { console.error('Could not start a voice connection:', error); drop(id); });
    }
    return peer;
  }

  function update() {
    if (!stream) return;
    const me = ownId();
    const talking = new Set([...members().values()].filter((member) => member.voice && member.id !== me).map((member) => member.id));
    // Someone who left voice and came back needs a new connection, so old ones are not kept.
    for (const id of [...peers.keys()]) if (!talking.has(id)) drop(id);
    for (const id of talking) if (!peers.has(id) && me.localeCompare(id) < 0) connect(id, true);
  }

  // One message at a time, so a network detail never overtakes its description.
  const receive = (id, signal) => (queue = queue.then(() => handle(id, signal)));
  async function handle(id, signal) {
    if (!stream || !signal) return;
    try {
      if (signal.description) {
        const peer = signal.description.type === 'offer' ? connect(id, false) : peers.get(id);
        if (!peer) return;
        await peer.connection.setRemoteDescription(signal.description);
        for (const candidate of early.get(id) || []) await peer.connection.addIceCandidate(candidate);
        early.delete(id);
        if (signal.description.type === 'offer') {
          await peer.connection.setLocalDescription(await peer.connection.createAnswer());
          send({ type: 'voice:signal', target: id, signal: { description: peer.connection.localDescription } });
        }
      } else if (signal.candidate) {
        const peer = peers.get(id);
        if (peer?.connection.remoteDescription) await peer.connection.addIceCandidate(signal.candidate);
        else early.set(id, [...(early.get(id) || []), signal.candidate]);
      }
    } catch (error) {
      console.error('Voice connection failed:', error);
      drop(id);
    }
  }

  const save = () => { try { localStorage.setItem('voice', JSON.stringify(prefs)); } catch {} };

  const player = new Audio();
  let current = null;
  const songNow = () => current && { id: current.id, title: current.title, elapsed: (Date.now() - current.started) / 1000 };
  carry.state = () => (stream ? JSON.stringify({ song: songNow() }) : null);
  const resumeSong = (song) => { if (song) send({ type: 'voice:music', song, elapsed: song.elapsed, resume: true }); };
  player.onended = () => { const done = current?.id; current = null; changed(); this_.onEnded?.(done); };
  const this_ = {};
  // A browser may hold back sound until the person touches the page.
  addEventListener('pointerdown', () => { if (context?.state === 'suspended') void context.resume(); if (current && player.paused) player.play().catch(() => {}); });
  function playMusic(song, elapsed = 0) {
    current = song && stream ? { ...song, started: Date.now() - elapsed * 1000 } : null;
    queueMicrotask(changed);
    if (!song || !stream) { player.pause(); player.removeAttribute('src'); return; }
    player.src = `/api/music/stream/${song.id}`;
    player.onloadedmetadata = () => { player.currentTime = (Date.now() - current.started) / 1000; player.play().catch(() => toast('Tap anywhere to hear the music.')); };
    toast(`Playing ${song.title}`);
  }
  return {
    playMusic,
    set onEnded(run) { this_.onEnded = run; },
    get musicTime() { return [player.currentTime, player.duration || 0]; },
    send: (song) => send({ type: 'voice:music', song }),
    /** After a move to the other mirror server: join voice again and keep the song going. */
    async resume() {
      let saved = null;
      try { saved = JSON.parse(sessionStorage.getItem('scs-voice')); sessionStorage.removeItem('scs-voice'); } catch { /* nothing to resume */ }
      if (!saved) return;
      await this.join();
      if (stream) resumeSong(saved.song);
    },
    get song() { return current; },
    get musicMuted() { return player.muted; },
    set musicMuted(on) { player.muted = on; changed(); },
    get musicVolume() { return player.volume; },
    set musicVolume(value) { player.volume = value; },
    get active() { return Boolean(stream); },
    get muted() { return muted; },
    update,
    hold,
    get mode() { return prefs.mode; },
    settings() {
      const d = document.createElement('dialog');
      d.className = 'dialog create';
      d.innerHTML = `<form method="dialog" class="dialog-body"><h2>Voice settings</h2>
        <label class="setting">Microphone<select name="mode"><option value="vad">Voice activity</option><option value="ptt">Push to talk</option><option value="open">Always on</option></select></label>
        <label class="setting">Sensitivity threshold (lower picks up quieter sound)<input name="level" type="range" min="1" max="60"><meter id="voice-level" max="60"></meter></label>
        <label class="setting">Push to talk key<button type="button" class="button" name="key"></button></label>
        <label><input name="echo" type="checkbox"> Echo cancellation</label>
        <div class="dialog-actions"><button class="button primary">Done</button></div></form>`;
      const f = d.querySelector('form');
      f.mode.value = prefs.mode; f.level.value = prefs.level; f.echo.checked = prefs.echo;
      f.key.textContent = prefs.key;
      f.key.onclick = () => {
        f.key.textContent = 'Press a key (Esc cancels)';
        addEventListener('keydown', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (e.code !== 'Escape') { prefs.key = e.code; save(); }
          f.key.textContent = prefs.key;
        }, { once: true, capture: true });
      };
      f.oninput = () => { Object.assign(prefs, { mode: f.mode.value, level: Number(f.level.value) }); if (prefs.mode === 'ptt') { muted = false; gate(false); } save(); changed(); };
      f.echo.onchange = async () => { prefs.echo = f.echo.checked; save(); if (stream) { this.leave(); await this.join(); } };
      d.onclose = () => d.remove();
      document.body.append(d); d.showModal();
    },
    receive,
    async join() {
      if (stream) return;
      if (!navigator.mediaDevices?.getUserMedia) { toast('Voice needs an https address.', 'bad'); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: prefs.echo, noiseSuppression: true, autoGainControl: true } });
        listen();
        muted = false;
        send({ type: 'voice:state', active: true });
        update();
      } catch (error) {
        toast(error.name === 'NotAllowedError' ? 'Allow the microphone in your browser to use voice.' : 'No microphone was found.', 'bad');
      }
      changed();
    },
    toggleMute() {
      muted = !muted;
      stream?.getAudioTracks().forEach((track) => { track.enabled = !muted && prefs.mode === 'open'; });
      changed();
    },
    leave() {
      if (!stream) return;
      unlisten();
      playMusic(null);
      stream.getTracks().forEach((track) => track.stop());
      stream = null;
      for (const id of [...peers.keys()]) drop(id);
      send({ type: 'voice:state', active: false });
      changed();
    },
    /** After the connection to the server was lost and restored. */
    reconnected() { if (stream) { for (const id of [...peers.keys()]) drop(id); send({ type: 'voice:state', active: true }); resumeSong(songNow()); } }
  };
}
