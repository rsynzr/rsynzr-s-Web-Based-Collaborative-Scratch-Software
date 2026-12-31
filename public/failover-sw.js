// Opens the server that leads when the one in the address bar cannot be reached. Only page loads are touched.
const STORE = 'failover';
const DOWN = [502, 503, 504, 521, 522, 523, 530]; // what proxies and tunnels answer for a dead server

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('message', (event) => {
  if (!Array.isArray(event.data?.servers)) return;
  event.waitUntil(caches.open(STORE).then((cache) => cache.put('/failover-servers', new Response(JSON.stringify(event.data.servers)))));
});

async function elsewhere(url) {
  const stored = await (await caches.open(STORE)).match('/failover-servers');
  const servers = stored ? await stored.json() : [];
  for (const server of servers.sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))) {
    try {
      const answer = await fetch(`${server.url}/api/cluster/ping`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
      if (!(await answer.json()).leading) continue;
      const room = url.searchParams.get('room');
      return Response.redirect(`${server.url}/#failover=${server.pass}${room ? `&room=${encodeURIComponent(room)}` : ''}`);
    } catch { /* the next one */ }
  }
  return null;
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode !== 'navigate' || event.request.destination !== 'document' || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).then(
    async (answer) => (DOWN.includes(answer.status) && await elsewhere(url)) || answer,
    async (error) => (await elsewhere(url)) || Promise.reject(error)
  ));
});
