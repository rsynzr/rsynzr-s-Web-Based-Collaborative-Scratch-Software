// The music player: your own songs, or songs for everyone in the voice room.
import { el, icon, toast } from './ui.js';

export function createMusic(voice) {
  const mine = new Audio();
  let tracks = [], queue = [], now = null, roomId = null, panel = null, timer;
  let held = false, shuffle = false, repeat = false, forRoom = false, tab = 'songs', find = '';
  const room = () => (voice.song && !voice.musicMuted ? voice.song : null);

  function start(track) {
    if (!track) return;
    if (forRoom && voice.active) { roomId = track.id; now = track; mine.pause(); voice.musicMuted = false; voice.send({ id: track.id, title: track.title }); }
    else { now = track; held = false; if (voice.song) voice.musicMuted = true; mine.src = `/api/music/stream/${track.id}`; mine.play().catch(() => toast('Press play to start.')); }
    draw();
  }
  function step(way) {
    if (way > 0 && queue.length) return start(queue.shift());
    if (!tracks.length) return;
    const at = tracks.findIndex((t) => t.id === now?.id);
    start(tracks[shuffle ? Math.floor(Math.random() * tracks.length) : (at + way + tracks.length) % tracks.length]);
  }
  mine.onended = () => (repeat ? start(now) : step(1));
  // Only the person who started a room song moves the room on to the next one.
  voice.onEnded = (id) => { if (id && id === roomId) { roomId = null; forRoom = true; if (repeat) start(now); else step(1); } };
  mine.onplay = mine.onpause = () => draw();

  /** Pauses your song while the room's music plays, and continues it afterwards. */
  function sync() {
    if (room() && !mine.paused) { mine.pause(); held = true; }
    else if (!room() && held) { held = false; mine.play().catch(() => {}); }
    draw();
  }
  function toggle() {
    if (room()) { voice.musicMuted = true; return; }
    if (!mine.src) return start(queue.shift() || tracks[0]);
    held = false;
    if (mine.paused) mine.play().catch(() => {}); else mine.pause();
  }
  const btn = (name, label, run, on) => el('button', { type: 'button', class: `button quiet square${on ? ' on' : ''}`, title: label, 'aria-label': label, onclick: run }, icon(name, 18));
  const chip = (text, on, run) => el('button', { type: 'button', class: `button quiet${on ? ' on' : ''}`, text, onclick: run });
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function tick() {
    if (!panel) return;
    const [at, length] = room() ? voice.musicTime : [mine.currentTime, mine.duration || 0];
    const bar = panel.querySelector('.mp-seek');
    bar.max = length || 1; bar.value = at;
    panel.querySelector('.mp-time').textContent = `${clock(at)} / ${clock(length || 0)}`;
  }
  function list() {
    const shown = tab === 'queue' ? queue : tracks.filter((t) => `${t.title} ${t.artist}`.toLowerCase().includes(find));
    const rows = shown.map((t, i) => el('li', { class: t.id === now?.id ? 'playing' : '' },
      el('button', { type: 'button', class: 'mp-song', title: `${t.title} - ${t.artist}`, onclick: () => { if (tab === 'queue') queue.splice(i, 1); start(t); } }, el('b', { text: t.title }), el('small', { text: t.artist || t.source })),
      tab === 'queue' ? btn('close', 'Remove from queue', () => { queue.splice(i, 1); draw(); }) : btn('plus', 'Add to queue', () => { queue.push(t); draw(); toast('Added to queue.'); })));
    panel.querySelector('ul').replaceChildren(...(rows.length ? rows : [el('li', { class: 'mp-empty', text: tab === 'queue' ? 'The queue is empty. Press + on a song.' : 'No songs found. See MUSIC_API.md.' })]));
  }
  function draw() {
    if (!panel) return;
    const playing = room();
    panel.querySelector('.mp-title').textContent = playing?.title || now?.title || 'Nothing is playing';
    panel.querySelector('.mp-who').textContent = playing ? 'Playing for the voice room' : 'Only you hear this';
    panel.querySelector('.mp-controls').replaceChildren(
      btn('shuffle', 'Shuffle', () => { shuffle = !shuffle; draw(); }, shuffle), btn('prev', 'Previous', () => step(-1)),
      btn(playing || !mine.paused ? 'pause' : 'play', playing ? 'Mute voice music' : 'Play or pause', toggle),
      btn('next', 'Next', () => step(1)), btn('repeat', 'Repeat', () => { repeat = !repeat; draw(); }, repeat));
    panel.querySelector('.mp-tabs').replaceChildren(
      chip('Songs', tab === 'songs', () => { tab = 'songs'; draw(); }), chip(`Queue (${queue.length})`, tab === 'queue', () => { tab = 'queue'; draw(); }),
      chip('Shuffle all', false, () => { queue = [...tracks].sort(() => Math.random() - 0.5); step(1); }),
      ...(voice.active ? [chip(forRoom ? 'To: voice room' : 'To: only me', forRoom, () => { forRoom = !forRoom; draw(); }),
        ...(voice.song ? [chip(voice.musicMuted ? 'Unmute room' : 'Mute room', voice.musicMuted, () => { voice.musicMuted = !voice.musicMuted; }), chip('Stop room music', false, () => { roomId = null; voice.send(null); })] : [])] : []));
    list(); tick();
  }
  function close() { clearInterval(timer); panel?.remove(); panel = null; }
  async function open() {
    if (panel) return close();
    panel = el('section', { class: 'mp', 'aria-label': 'Music player' });
    panel.innerHTML = '<header><div><div class="mp-title"></div><small class="mp-who"></small></div></header><input type="range" class="mp-seek" step="1" aria-label="Position"><small class="mp-time"></small><div class="mp-controls"></div><label class="mp-volume">Volume<input type="range" max="1" step="0.05"></label><div class="mp-tabs"></div><input type="search" placeholder="Search songs" aria-label="Search songs"><ul></ul>';
    panel.querySelector('header').append(btn('close', 'Close player', close));
    const volume = panel.querySelector('.mp-volume input');
    volume.value = mine.volume;
    volume.oninput = () => { mine.volume = voice.musicVolume = Number(volume.value); };
    panel.querySelector('.mp-seek').oninput = (e) => { if (!room()) mine.currentTime = Number(e.target.value); };
    panel.querySelector('[type=search]').oninput = (e) => { find = e.target.value.toLowerCase(); list(); };
    panel.onkeydown = (e) => { if (e.key === 'Escape') close(); };
    document.body.append(panel);
    timer = setInterval(tick, 500);
    draw();
    const reply = await fetch('/api/music/tracks').catch(() => null);
    if (reply?.ok) tracks = (await reply.json()).tracks; else toast('Could not load the songs.', 'bad');
    draw();
  }
  return { open, sync };
}
