// Lets an account on one server work on another, without sharing data folders.
// .env: SERVER_NAME=a  and  PEERS=b|http://192.168.1.11:4173|a-long-shared-secret|mode;c|...
// Modes: collab (default, only visiting each other), migrate (visiting and moving workspaces), mirror (see cluster.js).
import { createHmac, randomUUID } from 'node:crypto';
import { sameText } from './accounts.js';
import { fail, sendJson } from './http.js';

const NAME = /^[a-z0-9]{1,10}$/;
export const MODES = ['collab', 'migrate', 'mirror'];

export const sign = (text, secret) => createHmac('sha256', secret).update(text).digest('base64url');

export function peersFrom(env) {
  const own = String(env.SERVER_NAME || '').trim();
  const peers = new Map();
  for (const entry of String(env.PEERS || '').split(';')) {
    const [name, url, secret, mode = ''] = entry.split('|').map((part) => part?.trim());
    const kind = mode.toLowerCase() || 'collab';
    if (NAME.test(own) && NAME.test(name || '') && name !== own && url && secret?.length >= 24 && MODES.includes(kind)) peers.set(name, { url: url.replace(/\/+$/, ''), secret, mode: kind });
    else if (entry.trim()) console.error(`PEERS entry for “${name}” ignored: check SERVER_NAME, the address, a secret of 24 or more characters and the mode (${MODES.join(', ')}).`);
  }
  return peers;
}

export function createFederation(accounts, env = process.env) {
  const own = String(env.SERVER_NAME || '').trim();
  // Mirror servers are one server with a standby, not another place to visit.
  const peers = new Map([...peersFrom(env)].filter(([, peer]) => peer.mode !== 'mirror'));
  const used = new Map(); // ticket id -> expiry

  return {
    /** Returns true when the request was one of ours. */
    handle(request, response, url) {
      const path = url.pathname;
      if (request.method !== 'GET' || !path.startsWith('/api/federation/')) return false;
      if (path === '/api/federation/enter') {
        const [body = '', signature = ''] = (url.searchParams.get('token') || '').split('.');
        let ticket = {};
        try { ticket = JSON.parse(Buffer.from(body, 'base64url').toString()) || {}; } catch { /* refused below */ }
        const peer = peers.get(ticket.from);
        const now = Date.now();
        for (const [id, expires] of used) if (expires < now) used.delete(id);
        if (!peer || !sameText(signature, sign(body, peer.secret)) || ticket.to !== own || !(ticket.exp > now && ticket.exp < now + 120000) || used.has(ticket.id)) {
          fail(403, 'This link from the other server is not valid or has expired. Check both clocks and try again.');
        }
        used.set(ticket.id, ticket.exp);
        const cookie = accounts.guest(ticket.u, ticket.n, ticket.from, request);
        // A page instead of a redirect, so the SameSite=Strict cookie is sent on the next request.
        response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'set-cookie': cookie, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
        response.end('<!doctype html><meta http-equiv="refresh" content="0;url=/"><a href="/">Continue</a>');
        return true;
      }
      const user = accounts.session(request)?.user || fail(401, 'Please log in to your account first.');
      if (path === '/api/federation/peers') { sendJson(response, 200, { peers: user.from ? [] : [...peers.keys()] }); return true; }
      const to = url.searchParams.get('to');
      const peer = peers.get(to);
      if (path !== '/api/federation/go' || !peer || user.from) fail(404, 'That server is not connected.');
      const body = Buffer.from(JSON.stringify({ u: user.username, n: user.displayName, from: own, to, exp: Date.now() + 60000, id: randomUUID() })).toString('base64url');
      response.writeHead(302, { location: `${peer.url}/api/federation/enter?token=${body}.${sign(body, peer.secret)}`, 'cache-control': 'no-store' });
      response.end();
      return true;
    }
  };
}
