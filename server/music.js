// Songs come from any service that follows MUSIC_API.md. The keys stay on this server.
import { Readable } from 'node:stream';

function providers() {
  const list = (process.env.MUSIC_PROVIDERS || '').split(',').filter(Boolean).map((entry) => entry.trim().split('|'));
  if (process.env.RESONANCE_URL) list.push(['resonance', `${process.env.RESONANCE_URL.replace(/\/$/, '')}/api/ext`, process.env.RESONANCE_KEY]);
  return new Map(list.filter(([name, url]) => /^[\w-]{1,20}$/.test(name) && url).map(([name, url, key = '']) => [name, { url: url.replace(/\/$/, ''), key }]));
}

export async function music(request, response, path) {
  const all = providers();
  if (path === '/api/music/tracks') {
    const lists = await Promise.all([...all].map(async ([name, { url, key }]) => {
      try {
        const reply = await fetch(`${url}/tracks`, { headers: { 'x-api-key': key }, signal: AbortSignal.timeout(5000) });
        if (!reply.ok) throw new Error(`status ${reply.status}`);
        return (await reply.json()).tracks.filter((track) => /^[\w-]{1,64}$/.test(track.id)).map(({ id, title, artist }) => ({ id: `${name}~${id}`, title: String(title || id), artist: String(artist || ''), source: name }));
      } catch (error) { console.warn(`Music provider ${name}: ${error.message}`); return []; }
    }));
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ tracks: lists.flat() }));
    return;
  }
  const [, name, id] = path.match(/^\/api\/music\/stream\/([\w-]{1,20})~([\w-]{1,64})$/) || [];
  const provider = all.get(name);
  if (!provider) { response.writeHead(404).end(); return; }
  const headers = { 'x-api-key': provider.key };
  if (request.headers.range) headers.range = request.headers.range;
  const stop = new AbortController();
  response.on('close', () => stop.abort());
  const reply = await fetch(`${provider.url}/tracks/${id}/stream`, { headers, signal: stop.signal }).catch(() => null);
  if (!reply) { if (!response.destroyed) response.writeHead(502).end(); return; }
  const out = {};
  for (const header of ['content-type', 'content-length', 'content-range', 'accept-ranges']) if (reply.headers.has(header)) out[header] = reply.headers.get(header);
  response.writeHead(reply.status, out);
  if (reply.body) Readable.fromWeb(reply.body).on('error', () => response.destroy()).pipe(response); else response.end();
}
