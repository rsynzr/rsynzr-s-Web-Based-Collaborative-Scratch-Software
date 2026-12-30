const unreachable = () => { throw new Error('The server cannot be reached. Check your connection.'); };
const PACK_FROM = 50_000;

/** Large projects are about ten times smaller when they travel compressed. */
async function pack(text) {
  if (text.length < PACK_FROM || !globalThis.CompressionStream) return { body: text, headers: {} };
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
  return { body: await new Response(stream).blob(), headers: { 'content-encoding': 'gzip' } };
}

async function answer(response) {
  let result = {};
  try { result = await response.json(); } catch { if (response.ok) throw new Error('The server returned an invalid response.'); }
  if (!response.ok) throw Object.assign(new Error(result.error || 'Request failed.'), { status: response.status, result });
  return result;
}

export async function api(path, { body, method = body === undefined ? 'GET' : 'POST' } = {}) {
  const packed = body !== undefined && await pack(JSON.stringify(body));
  return answer(await fetch(path, { method, ...(packed && { body: packed.body, headers: { 'content-type': 'application/json', ...packed.headers } }) }).catch(unreachable));
}

/** Sends a file as it is. */
export const put = async (path, bytes) => answer(await fetch(path, { method: 'PUT', body: bytes, headers: { 'content-type': 'application/octet-stream' } }).catch(unreachable));

/** Does the same work for every item, a few at a time. */
export async function each(items, work, atOnce = 6) {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(atOnce, queue.length) }, async () => { while (queue.length) await work(queue.shift()); }));
}
