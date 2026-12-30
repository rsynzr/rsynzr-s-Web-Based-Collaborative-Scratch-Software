// Small helpers for reading requests and writing answers.
import { promisify } from 'node:util';
import { gunzip as gunzipCallback, gzip as gzipCallback } from 'node:zlib';

const gunzip = promisify(gunzipCallback);
export const gzip = promisify(gzipCallback);
export const MB = 1024 * 1024;

/** Stops the request; the browser receives this status and message. */
export const fail = (status, message, extra) => { throw Object.assign(new Error(message), { status, extra }); };

export function sendJson(response, status, data, headers = {}) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  response.end(JSON.stringify(data));
}

/** For large answers: compressed when the browser can read it. */
export async function sendLargeJson(request, response, data) {
  const body = Buffer.from(JSON.stringify(data));
  const packed = body.length > 2000 && /\bgzip\b/.test(request.headers['accept-encoding'] || '');
  response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...(packed && { 'content-encoding': 'gzip' }) });
  response.end(packed ? await gzip(body) : body);
}

export async function readBytes(request, limit) {
  const chunks = [];
  let size = 0;
  await new Promise((done, stop) => {
    request.on('data', (chunk) => {
      size += chunk.length;
      // The rest is read and ignored, so that the browser still receives the answer.
      if (size <= limit) chunks.push(chunk); else { chunks.length = 0; stop(Object.assign(new Error('This is too large to send.'), { status: 413 })); }
    });
    request.on('end', done);
    request.on('error', stop);
    request.on('aborted', () => stop(Object.assign(new Error('The upload was interrupted.'), { status: 400 })));
  });
  const bytes = Buffer.concat(chunks);
  if (request.headers['content-encoding'] !== 'gzip') return bytes;
  try { return await gunzip(bytes, { maxOutputLength: limit * 4 }); } catch { return fail(400, 'The compressed data could not be read.'); }
}

export async function readJson(request, limit = MB) {
  const text = (await readBytes(request, limit)).toString('utf8');
  let value;
  try { value = text ? JSON.parse(text) : {}; } catch { fail(400, 'Invalid JSON request body.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(400, 'Request body must be a JSON object.');
  return value;
}
