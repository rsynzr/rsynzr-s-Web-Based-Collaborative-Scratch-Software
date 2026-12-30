// A small MQTT 3.1.1 broker (QoS 0) for the dashboards: boards use TCP, browsers use WebSocket on /mqtt.
import { createHash } from 'node:crypto';
import { createServer } from 'node:net';
import { WebSocketServer } from 'ws';

// The public dashboard id is a hash of the board's secret, so only that board can speak for it.
export const boardKey = (secret) => createHash('sha256').update(secret).digest('hex').slice(0, 24);
const TOPIC = /^(status|(up|down)\/(#|[\w-]{1,32}))$/;
const LIMIT = 2048, CLIENTS = 500, KEPT = 5000;

const encode = (head, body) => {
  const size = [];
  let n = body.length;
  do { size.push((n % 128) | (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n);
  return Buffer.concat([Buffer.from([head, ...size]), body]);
};
const message = (topic, payload, retain) => {
  const name = Buffer.from(topic);
  return encode(0x30 | (retain ? 1 : 0), Buffer.concat([Buffer.from([name.length >> 8, name.length & 255]), name, payload]));
};
const matches = (filter, topic) => (filter.endsWith('/#') ? topic.startsWith(filter.slice(0, -1)) : filter === topic);

export function createMqttBroker() {
  const clients = new Set(), retained = new Map(), locks = new Map(), fails = new Map();
  const allowed = (client, topic, ways) => {
    const root = `scs-dash/${client.key}/`;
    const rest = topic.startsWith(root) && topic.slice(root.length).match(TOPIC)?.[0];
    return Boolean(rest) && ways.includes(rest.split('/')[0]);
  };

  function publish(topic, payload, keep) {
    const root = topic.slice(0, 34);
    if (keep && (retained.has(topic) || (retained.size < KEPT && [...retained.keys()].filter((t) => t.startsWith(root)).length < 64))) retained.set(topic, payload);
    for (const client of clients) if ([...client.filters].some((f) => matches(f, topic))) client.send(message(topic, payload, false));
  }

  function accept(send, close, ip) {
    if (clients.size >= CLIENTS || [...clients].filter((c) => c.ip === ip).length >= 40) { close(); return null; }
    const client = { send, close, ip, filters: new Set(), will: null, ready: false };
    let buffer = Buffer.alloc(0), timer, wait = 10000;
    const alive = () => { clearTimeout(timer); timer = setTimeout(close, wait); };
    clients.add(client);
    alive();

    function handle(head, body) {
      const type = head >> 4;
      let at = 0;
      const field = () => {
        const n = body.readUInt16BE(at);
        const value = body.subarray(at + 2, at + 2 + n);
        at += 2 + n;
        return value;
      };
      if (type === 1 && !client.ready) {
        field(); at++;
        const flags = body[at++];
        wait = (body.readUInt16BE(at) || 60) * 1500;
        at += 2;
        const id = field().toString();
        const will = flags & 4 ? { topic: field().toString(), payload: Buffer.from(field()), keep: Boolean(flags & 32) } : null;
        const user = flags & 128 ? field().toString() : '';
        const pass = flags & 64 ? field().toString() : '';
        const refuse = (code) => { send(Buffer.from([0x20, 2, 0, code])); setTimeout(close, 100); };
        if (user.startsWith('board:') && pass.length >= 24) {
          const key = boardKey(pass), pin = user.slice(6);
          const other = [...clients].find((c) => c.board && c.key === key);
          if (other && other.id !== id) return refuse(2); // a second board with the same secret
          Object.assign(client, { key, id, board: true, will: will && will.topic === `scs-dash/${key}/status` ? will : null });
          if (locks.size < KEPT || locks.has(key)) locks.set(key, pin);
          other?.close();
          for (const c of clients) if (!c.board && c.key === key && c.pin !== pin) c.close();
        } else if (user.startsWith('view:')) {
          const key = user.slice(5), tag = `${ip} ${key}`;
          const fail = fails.get(tag);
          if (!locks.has(key)) return refuse(3);
          if (fail?.n >= 5 && Date.now() < fail.until) return refuse(5);
          if (locks.get(key) && locks.get(key) !== pass) {
            if (fails.size > KEPT) fails.clear();
            fails.set(tag, { n: (fail && Date.now() < fail.until ? fail.n : 0) + 1, until: Date.now() + 60000 });
            return refuse(5);
          }
          Object.assign(client, { key, pin: locks.get(key) });
        } else return refuse(5);
        client.ready = true;
        alive();
        send(Buffer.from([0x20, 2, 0, 0]));
      } else if (!client.ready || type === 1) close();
      else if (type === 3) {
        const topic = field().toString();
        if (head & 6) close();
        else if (!topic.includes('#') && allowed(client, topic, client.board ? ['up', 'status'] : ['down'])) publish(topic, Buffer.from(body.subarray(at)), head & 1);
      } else if (type === 8) {
        at = 2;
        const granted = [], added = [];
        while (at < body.length) {
          const filter = field().toString();
          at++;
          const ok = allowed(client, filter, client.board ? ['down'] : ['up', 'down', 'status']) && client.filters.size < 20;
          granted.push(ok ? 0 : 0x80);
          if (ok) { client.filters.add(filter); added.push(filter); }
        }
        send(encode(0x90, Buffer.from([body[0], body[1], ...granted])));
        for (const [topic, payload] of retained) if (added.some((f) => matches(f, topic))) send(message(topic, payload, true));
      } else if (type === 12) send(Buffer.from([0xd0, 0]));
      else if (type === 14) { client.will = null; close(); }
    }

    return {
      feed(chunk) {
        buffer = Buffer.concat([buffer, chunk]);
        try {
          for (;;) {
            let length = 0, at = 1, factor = 1, byte;
            do {
              byte = buffer[at++];
              if (byte === undefined) return;
              length += (byte & 127) * factor;
              factor *= 128;
              if (length > LIMIT || at > 5) { close(); return; }
            } while (byte & 128);
            if (buffer.length < at + length) return;
            const head = buffer[0], body = buffer.subarray(at, at + length);
            buffer = buffer.subarray(at + length);
            if (client.ready) alive();
            handle(head, body);
          }
        } catch { close(); }
      },
      end() {
        clearTimeout(timer);
        if (!clients.delete(client) || !client.will) return;
        // A board that already reconnected must not be reported offline by its old connection.
        const { topic, payload, keep } = client.will;
        if (![...clients].some((other) => other.will?.topic === topic)) publish(topic, payload, keep);
      }
    };
  }

  const web = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const tcp = createServer((socket) => {
    socket.on('error', () => {});
    const client = accept((data) => { if (socket.writableLength > 1e6) socket.destroy(); else socket.write(data); }, () => socket.destroy(), socket.remoteAddress);
    if (!client) return;
    socket.on('data', client.feed);
    socket.on('close', client.end);
  });
  return {
    tcp,
    upgrade(request, socket, head) {
      web.handleUpgrade(request, socket, head, (ws) => {
        ws.on('error', () => {});
        const client = accept((data) => { if (ws.bufferedAmount > 1e6) ws.terminate(); else ws.send(data); }, () => ws.terminate(), socket.remoteAddress);
        if (!client) return;
        ws.on('message', (data) => client.feed(data));
        ws.on('close', client.end);
      });
    }
  };
}
