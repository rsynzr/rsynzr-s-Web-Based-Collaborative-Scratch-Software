import './dashboard.css';
// Public dashboard: a tiny MQTT 3.1.1 client (QoS 0) over WebSocket.
import { renderWidgets, paint } from './dashboard-widgets.js';

const status = document.getElementById('status');
let data;
try { data = JSON.parse(decodeURIComponent(location.hash.slice(1))); } catch { status.textContent = 'This link is incomplete. Copy it again from the Dashboard tab.'; }
if (data) start();

function start() {
  const root = `scs-dash/${data.k}`;
  const encoder = new TextEncoder(), decoder = new TextDecoder();
  const text = (s) => { const b = encoder.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  let socket;
  const packet = (head, body) => {
    const size = []; let n = body.length;
    do { size.push((n % 128) | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n);
    if (socket.readyState === 1) socket.send(new Uint8Array([head, ...size, ...body]));
  };
  const lock = document.getElementById('lock'), grid = document.getElementById('grid');
  let pin = '', locked = false;
  lock.onsubmit = (event) => { event.preventDefault(); pin = document.getElementById('pin').value; locked = false; lock.hidden = true; connect(); };
  document.getElementById('title').textContent = data.t || 'Dashboard';
  document.title = data.t || 'Dashboard';
  paint(document.body, data.bg);
  const set = renderWidgets(document.getElementById('grid'), data.w, (name, value, keep) => {
    if (socket.readyState !== 1) { status.textContent = 'Not connected yet. Try again in a moment.'; return; }
    packet(keep ? 0x31 : 0x30, [...text(`${root}/down/${name}`), ...encoder.encode(String(value))]);
  });
  function connect() {
    let buffer = [];
    socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/mqtt`, 'mqtt');
    socket.binaryType = 'arraybuffer';
    socket.onopen = () => packet(0x10, [...text('MQTT'), 4, 0xc2, 0, 60, ...text(`web-${Math.random().toString(36).slice(2)}`), ...text(`view:${data.k}`), ...text(pin)]);
    socket.onmessage = ({ data: chunk }) => {
      for (const byte of new Uint8Array(chunk)) buffer.push(byte);
      for (;;) {
        let length = 0, at = 1, factor = 1, byte;
        do { byte = buffer[at++]; if (byte === undefined) return; length += (byte & 127) * factor; factor *= 128; } while (byte & 128);
        if (buffer.length < at + length) return;
        const head = buffer[0], body = buffer.slice(at, at + length);
        buffer = buffer.slice(at + length);
        if (head >> 4 === 2 && body[1]) {
          locked = body[1] === 5;
          lock.hidden = !locked;
          grid.hidden = true;
          status.textContent = locked ? 'This dashboard is private. Enter the PIN (after 5 wrong tries, wait a minute).' : 'The board has not connected yet. Retrying…';
        } else if (head >> 4 === 2) {
          grid.hidden = false; status.textContent = 'Waiting for the board…'; packet(0x82, [0, 1, ...text(`${root}/up/#`), 0, ...text(`${root}/down/#`), 0, ...text(`${root}/status`), 0]); }
        if (head >> 4 === 3) {
          const end = 2 + (body[0] << 8 | body[1]);
          const topic = decoder.decode(new Uint8Array(body.slice(2, end))), value = decoder.decode(new Uint8Array(body.slice(end)));
          if (topic.endsWith('/status')) status.textContent = value === '1' ? 'Board online' : 'Board offline';
          else set(topic.split('/').pop(), value);
        }
      }
    };
    socket.onclose = () => { if (locked) return; status.textContent = 'Connection lost. Reconnecting…'; setTimeout(connect, 3000); };
  }
  setInterval(() => packet(0xc0, []), 30000);
  addEventListener('hashchange', () => location.reload());
  connect();
}
