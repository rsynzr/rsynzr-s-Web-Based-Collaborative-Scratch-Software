// Serves the built pages and the TurboWarp editor.
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { gzip } from './http.js';

const COMPRESSIBLE = new Set(['.js', '.css', '.html', '.svg', '.json', '.webmanifest', '.txt']);
const TYPES = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.cur': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav'
};
const compressed = new Map();

export async function serveFile(request, response, folder, path) {
  let name;
  try { name = decodeURIComponent(path); } catch { response.writeHead(400).end('Bad request'); return; }
  const file = resolve(folder, name === '/' ? 'index.html' : normalize(name).replace(/^[/\\]+/, ''));
  if (!file.startsWith(`${folder}/`) && file !== join(folder, 'index.html')) { response.writeHead(403).end('Forbidden'); return; }
  try {
    const info = await stat(file);
    if (!info.isFile()) throw new Error('Not a file');
    const extension = extname(file);
    const etag = `"${info.size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
    // Only names with a content hash may be kept forever.
    const permanent = /[.-][\w-]{8,}\.\w+$/.test(file) && extension !== '.html';
    const headers = { 'content-type': TYPES[extension] || 'application/octet-stream', 'cache-control': permanent ? 'public, max-age=31536000, immutable' : 'no-cache', etag, vary: 'accept-encoding' };
    if (request.headers['if-none-match'] === etag) { response.writeHead(304, headers).end(); return; }
    let body;
    if (COMPRESSIBLE.has(extension) && /\bgzip\b/.test(request.headers['accept-encoding'] || '')) {
      if (compressed.get(file)?.etag !== etag) compressed.set(file, { etag, body: await gzip(await readFile(file)) });
      body = compressed.get(file).body;
      headers['content-encoding'] = 'gzip';
    } else body = await readFile(file);
    headers['content-length'] = body.length;
    response.writeHead(200, headers);
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    if (!response.headersSent) response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
}
