// Your own player, which works without voice. Music played for the voice room takes over unless it is muted.
import { toast } from './ui.js';

export function createMusic(voice) {
  const mine = new Audio();
  let title = '', held = false, dialog = null;
  const play = () => mine.play().catch(() => toast('Tap play again to start the music.'));
  /** Pauses your song while the room's music plays, and continues it afterwards. */
  function sync() {
    const room = voice.song && !voice.musicMuted;
    if (room && !mine.paused) { mine.pause(); held = true; }
    else if (!room && held) { held = false; void play(); }
    draw();
  }
  const button = (text, run) => Object.assign(document.createElement('button'), { type: 'button', className: 'button quiet', textContent: text, onclick: run });
  function draw() {
    if (!dialog) return;
    const now = dialog.querySelector('[data-now]');
    now.textContent = voice.song && !voice.musicMuted ? `Voice room: ${voice.song.title}` : title ? `Only you: ${title}` : 'Nothing is playing';
    dialog.querySelector('[data-controls]').replaceChildren(
      ...(title ? [button(mine.paused ? 'Play my song' : 'Pause my song', () => {
        held = false;
        if (mine.paused) { voice.musicMuted = true; void play(); } else mine.pause();
        draw();
      })] : []),
      ...(voice.active ? [button(voice.musicMuted ? 'Hear voice music' : 'Mute voice music', () => { voice.musicMuted = !voice.musicMuted; }), button('Stop for everyone', () => voice.send(null))] : []));
  }
  mine.onplay = mine.onpause = mine.onended = () => draw();
  async function open() {
    const reply = await fetch('/api/music/tracks').catch(() => null);
    const tracks = reply?.ok ? (await reply.json()).tracks : [];
    dialog = document.createElement('dialog');
    dialog.className = 'dialog create';
    dialog.innerHTML = '<form method="dialog" class="dialog-body"><h2>Music</h2><p data-now></p><div class="dialog-actions" data-controls></div><label class="setting">Volume<input type="range" max="1" step="0.05"></label><div class="settings" data-list></div><div class="dialog-actions"><button class="button">Close</button></div></form>';
    const volume = dialog.querySelector('input');
    volume.value = mine.volume;
    volume.oninput = () => { mine.volume = voice.musicVolume = Number(volume.value); };
    const list = dialog.querySelector('[data-list]');
    if (!tracks.length) list.textContent = 'No songs. Ask the server owner to set up a music provider (see MUSIC_API.md).';
    for (const track of tracks) {
      const row = document.createElement('div');
      row.append(`${track.title} ${track.artist} (${track.source}) `, button('Play for me', () => {
        title = track.title; held = false;
        if (voice.song) voice.musicMuted = true;
        mine.src = `/api/music/stream/${track.id}`;
        void play();
      }));
      if (voice.active) row.append(button('Play for voice', () => { voice.musicMuted = false; voice.send({ id: track.id, title: track.title }); }));
      list.append(row);
    }
    dialog.onclose = () => { dialog.remove(); dialog = null; };
    document.body.append(dialog);
    dialog.showModal();
    draw();
  }
  return { open, sync };
}
