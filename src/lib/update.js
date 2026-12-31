// Reloads the page when the server has a newer build.
import { carry } from './failover.js';

const script = (html) => html.match(/assets\/[\w.-]+\.js/)?.[0];
const mine = script(document.documentElement.innerHTML);
async function check() {
  const html = await fetch('/', { cache: 'no-store' }).then((reply) => (reply.ok ? reply.text() : ''), () => '');
  const theirs = script(html);
  if (!mine || !theirs || theirs === mine) return;
  try { if (carry.state()) sessionStorage.setItem('scs-voice', carry.state()); } catch { /* join by hand then */ }
  location.reload();
}
setInterval(check, 30_000);
addEventListener('focus', check);
