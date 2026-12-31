// Mirror servers: notices when the server this page came from stops leading, and moves to the one that does.
import { api } from './api.js';
import { ask, toast } from './ui.js';

const KEY = 'scs-failover';
/** What the open page wants to take along to the other server. */
export const carry = { state: () => null };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (servers) => { try { localStorage.setItem(KEY, JSON.stringify(servers)); } catch { /* only this tab then */ } };

async function ping(base) {
  try {
    const answer = await fetch(`${base}/api/cluster/ping`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    return answer.ok ? await answer.json() : null;
  } catch { return null; }
}

/** The service worker covers pages that are opened while the server is already down. Needs https or localhost. */
async function tellWorker(servers) {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  if (servers.length) await navigator.serviceWorker.register('/failover-sw.js');
  else if (!(await navigator.serviceWorker.getRegistration('/'))) return;
  (await navigator.serviceWorker.ready).active?.postMessage({ servers });
}

export async function forgetFailover() {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  await tellWorker([]).catch(() => {});
}

/** After a switch the address carries a signed note from the other server, which logs this browser in. */
export async function arrive() {
  const note = new URLSearchParams(location.hash.slice(1));
  const pass = note.get('failover');
  if (!pass) return;
  const room = note.get('room');
  try { if (note.has('voice')) sessionStorage.setItem('scs-voice', note.get('voice')); } catch { /* join by hand then */ }
  history.replaceState(null, '', /^[a-f0-9]{24}$/.test(room || '') ? `/?room=${room}` : '/');
  await api('/api/cluster/enter', { body: { pass } }).then(() => toast('Moved to the server that is running now.'), () => {});
}

export async function watchServers({ unsaved }) {
  let servers = read();
  let misses = 0;
  let asked = false;
  const refresh = async () => {
    const result = await api('/api/cluster/pass').catch(() => null);
    if (!result) return;
    servers = result.servers;
    if (servers.length) write(servers);
    await tellWorker(servers).catch((error) => console.warn('No offline failover:', error.message));
  };
  await refresh();
  if (!servers.length) return;

  async function check() {
    const here = await ping('');
    if (here?.leading) { misses = 0; return; }
    // One missed answer can be a hiccup; "I am a standby" is certain.
    if (!here && ++misses < 2) return;
    for (const server of [...servers].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))) {
      if (!(await ping(server.url))?.leading) continue;
      if (unsaved()) {
        if (asked) return;
        asked = true;
        if (!(await ask({ title: `Move to server ${server.name}?`, text: 'This server stopped answering. The last changes on this screen are not saved yet and will be lost if you move.', action: 'Move now', cancel: 'Stay' }))) return;
      }
      window.onbeforeunload = null;
      const room = new URLSearchParams(location.search).get('room');
      location.assign(`${server.url}/#failover=${server.pass}${room ? `&room=${room}` : ''}${carry.state() ? `&voice=${encodeURIComponent(carry.state())}` : ''}`);
      return;
    }
  }
  const loop = async () => { await check().catch(() => {}); setTimeout(loop, 3000); };
  setTimeout(loop, 3000);
  setInterval(() => { if (misses === 0) void refresh(); }, 60_000);
}
