// Everything under /api/projects and /api/invitations.
import { randomBytes, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { strToU8, zip as zipCallback } from 'fflate';
import { promisify } from 'node:util';
import { isBoard } from '../shared/boards.js';
import { assetsOf, isAssetName } from '../shared/scratch-project.js';
import { sameText, sha256 } from './accounts.js';
import { cleanPreview, cleanState, documentFor } from './arduino-rooms.js';
import { fail, MB, readBytes, readJson, sendJson, sendLargeJson } from './http.js';
import { canEdit, cleanName, roleOf } from './projects.js';
import { checkProject, readTargetChange } from './scratch-rooms.js';
import { todoRoutes } from './todos.js';
import { keyOf, STAGE } from '../shared/scratch-model.js';

const zip = promisify(zipCallback);
const INVITE = 7 * 24 * 60 * 60 * 1000;
const MAX_PROJECT = 16 * MB;
const MAX_ASSET = 12 * MB;
const MAX_ASSETS = 150 * MB;
const TYPES = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.bmp': 'image/bmp', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

export function createProjectApi({ projects, storage, accounts, saving, locks, broadcast, closeSessions, notify, packages }) {
  const { users } = accounts.data;
  const view = (room, user) => ({ project: projects.card(room, user.id) });
  const usernameOf = (id) => users[id]?.username || 'unknown';

  /** The project as one file, for downloads and submissions. */
  async function archive(room, version) {
    if (version && !room.versions.some(({ file }) => file === version)) fail(404, 'That version no longer exists.');
    const content = version ? storage.readVersion(room.id, version) : { data: room.project };
    if (room.kind === 'arduino') {
      const data = {};
      for (const file of room.dataFiles || []) data[`data/${file.path}`] = new Uint8Array(await readFile(join(storage.folder(room.id), 'files', file.hash)));
      return { type: 'zip', bytes: await zip({ ...data, 'blocks.json': strToU8(JSON.stringify({ app: 'rsynzr-arduino', version: 1, name: room.name, board: room.board, options: room.boardOptions?.[room.board], libraries: room.libraries, state: content.data })), 'sketch.ino': strToU8(room.code || '') }) };
    }
    const files = { 'project.json': strToU8(JSON.stringify(content.data)) };
    for (const name of assetsOf(content.data.targets)) files[name] = [new Uint8Array(await readFile(storage.assetPath(room.id, name)).catch(() => Buffer.alloc(0))), { level: extname(name) === '.svg' ? 6 : 0 }];
    return { type: 'sb3', bytes: await zip(files) };
  }

  async function copyOf(room, user) {
    const copy = await projects.duplicate(room, user);
    if (room.libraries?.some((library) => library.own)) await packages.copyOwn(room, copy);
    return copy;
  }

  function replaced(room, user, clientKey) {
    locks.releaseAll(room.id);
    saving.saved(room.id);
    broadcast(room.id, room.kind === 'arduino'
      ? { type: 'arduino:state', document: documentFor(room), replacedBy: user.username, name: room.name }
      : { type: 'project:replaced', clientKey: String(clientKey || '').slice(0, 64), username: user.username, name: room.name, projectRevision: room.revision });
  }

  const routes = {
    ...todoRoutes({ projects, broadcast }),
    // ---- the workspace itself ----
    'GET ': ({ response, room, user }) => sendJson(response, 200, view(room, user)),
    async 'PATCH '({ request, response, room, user, editor }) {
      editor('You cannot rename this workspace.');
      room.name = cleanName((await readJson(request)).name) || fail(400, 'Enter a name.');
      await projects.save(room);
      broadcast(room.id, { type: 'project:renamed', name: room.name });
      sendJson(response, 200, view(room, user));
    },
    async 'DELETE '({ response, room, owner }) {
      owner('Only the owner can delete this workspace.');
      closeSessions((client) => client.roomId === room.id, 'Project deleted', 4004);
      saving.saved(room.id);
      await projects.remove(room.id);
      sendJson(response, 200, { ok: true });
    },
    async 'POST duplicate'({ request, response, room, user }) {
      accounts.limit(request, `create:${user.id}`, 20, 'Too many new workspaces. Try again in one minute.');
      sendJson(response, 201, view(await copyOf(room, user), user));
    },
    async 'GET file'({ response, room, url }) {
      if (!room.project) fail(404, 'This project is still empty.');
      const { type, bytes } = await archive(room, url.searchParams.get('version'));
      response.writeHead(200, { 'content-type': type === 'sb3' ? 'application/x.scratch.sb3' : 'application/zip', 'content-length': bytes.length, 'cache-control': 'no-store', 'content-disposition': `attachment; filename="project.${type}"` });
      response.end(bytes);
    },

    // ---- versions ----
    'GET versions': ({ response, room }) => sendJson(response, 200, {
      versions: room.versions.map(({ file, at, by, note }, i) => ({ id: file, at, by: users[by]?.displayName || 'Someone', note, current: i === room.versions.length - 1 && !room.edits.length })).reverse()
    }),
    async 'POST versions'({ request, response, room, user, editor }) {
      editor();
      const body = await readJson(request, MAX_PROJECT);
      const note = cleanName(body.note) || undefined;
      if (room.kind === 'scratch') await projects.saveVersion(room, { by: user.id, note });
      else {
        await projects.saveVersion(room, {
          revision: body.revision, sequence: body.sequence, data: cleanState(body.project) || fail(413, 'This project is too large to save. Remove some blocks.'), by: user.id, note,
          preview: cleanPreview(body.preview), code: typeof body.code === 'string' ? body.code.slice(0, 200_000) : undefined
        });
        broadcast(room.id, { type: 'project:saved', sequence: room.savedSequence, revision: room.revision, digest: String(body.digest || '').slice(0, 64) });
      }
      saving.saved(room.id, room.edits.length > 0);
      sendJson(response, 200, { sequence: room.savedSequence });
    },
    async 'POST restore'({ request, response, room, user, editor }) {
      editor();
      await projects.restore(room, String((await readJson(request)).version), user);
      replaced(room, user);
      sendJson(response, 200, { ok: true });
    },
    async 'POST replace'({ request, response, room, user, editor }) {
      editor();
      const body = await readJson(request, MAX_PROJECT);
      if (room.kind === 'scratch' && body.revision !== room.revision) fail(409, 'Someone else opened another project at the same moment.');
      const data = room.kind === 'arduino' ? cleanState(body.project) || fail(400, 'This file does not contain Arduino blocks.') : checkProject(body.project);
      await projects.replace(room, { data, by: user, name: cleanName(body.name), board: body.board, options: body.options, note: 'Before another file was opened' });
      replaced(room, user, body.clientKey);
      sendJson(response, 200, { revision: room.revision, sequence: room.sequence, name: room.name });
    },

    // ---- Scratch content ----
    'GET project': ({ request, response, room, url, scratch }) => {
      scratch();
      const { project, revision, sequence, edits } = room;
      const since = Number(url.searchParams.get('since') ?? NaN);
      // Back after a short interruption: only what was missed.
      if (url.searchParams.get('revision') === revision && since <= sequence && (since === sequence || room.recent?.[0]?.sequence <= since + 1)) {
        return sendLargeJson(request, response, { revision, sequence, edits: room.recent.filter((edit) => edit.sequence > since) });
      }
      return sendLargeJson(request, response, { project, revision, sequence });
    },
    async 'POST assets'({ request, response, room, editor }) {
      editor();
      const { names } = await readJson(request);
      if (!Array.isArray(names) || names.length > 3000) fail(400, 'That is not a list of files.');
      sendJson(response, 200, { missing: names.filter((name) => isAssetName(name) && !storage.hasAsset(room.id, name)) });
    },
    async 'PUT assets'({ request, response, room, editor, item }) {
      editor();
      if (!isAssetName(item)) fail(400, 'That file name is not valid.');
      const bytes = await readBytes(request, MAX_ASSET);
      if (!bytes.length) fail(400, 'That file is empty.');
      if (storage.assetBytes(room.id) + bytes.length > MAX_ASSETS) fail(413, 'The costumes and sounds of this project are larger than 150 MB together.');
      await storage.writeAsset(room.id, item, bytes);
      sendJson(response, 200, { ok: true });
    },
    'GET assets': ({ response, room, item }) => {
      if (!isAssetName(item) || !storage.hasAsset(room.id, item)) fail(404, 'File not found.');
      // The name is a fingerprint of the content, so a browser can keep it forever.
      response.writeHead(200, { 'content-type': TYPES[extname(item)], 'cache-control': 'private, max-age=31536000, immutable', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" });
      createReadStream(storage.assetPath(room.id, item)).on('error', () => response.destroy()).pipe(response);
    },
    async 'POST target'({ request, response, room, user, editor, scratch }) {
      editor();
      scratch();
      const body = await readJson(request, 6 * MB);
      if (body.revision !== room.revision || !room.project) fail(409, 'The project was replaced.');
      const missing = body.action === 'upsert' && body.target?.costumes && body.target.sounds ? assetsOf([body.target]).filter((name) => !storage.hasAsset(room.id, name)) : [];
      if (missing.length) fail(422, 'Some costumes or sounds have not arrived yet.', { missing });
      const operation = readTargetChange(room, body, user);
      if (operation.action === 'delete') for (const lock of locks.list(room.id)) if (lock.targetId === `sprite:${operation.key}`) locks.release(room.id, lock.lockId);
      const written = projects.record(room, operation, Buffer.byteLength(JSON.stringify(operation)));
      const name = !operation.isNew && operation.target?.name;
      if (name && name !== operation.key && operation.key !== STAGE) (room.renamed ||= new Map()).set(operation.key, name);
      saving.changed(room.id, null);
      broadcast(room.id, { type: 'project:edit', ...operation });
      await written;
      sendJson(response, 200, { sequence: operation.sequence });
    },

    /** What no edit describes: variables after a run, and which of them are shown on the stage. */
    async 'POST extras'({ request, response, room, editor, scratch }) {
      editor();
      scratch();
      const { values = {}, monitors = {}, storage: kept, revision } = await readJson(request, 6 * MB);
      if (revision !== room.revision || !room.project) fail(409, 'The project was replaced.');
      for (const target of room.project.targets) {
        const own = values[keyOf(target)];
        for (const kind of ['variables', 'lists']) for (const [id, entry] of Object.entries(target[kind] || {})) {
          if (!own || !Object.hasOwn(own, id)) continue;
          const value = own[id];
          if (kind === 'lists' ? Array.isArray(value) && value.length <= 200_000 && value.every((item) => ['string', 'number', 'boolean'].includes(typeof item)) : ['string', 'number', 'boolean'].includes(typeof value)) entry[1] = value;
        }
      }
      const shown = new Map((room.project.monitors || []).map((monitor) => [monitor.id, monitor]));
      for (const [id, monitor] of Object.entries(monitors).slice(0, 2000)) if (monitor && typeof monitor === 'object') shown.set(id, { ...monitor, id }); else shown.delete(id);
      room.project.monitors = [...shown.values()];
      if (kept && typeof kept === 'object') for (const name of ['extensionStorage', 'customFonts']) if (kept[name] !== undefined) room.project[name] = kept[name];
      saving.changed(room.id, null);
      sendJson(response, 200, { ok: true });
    },

    // ---- people ----
    async 'POST join'({ request, response, room, user }) {
      if (!roleOf(room, user.id)) {
        const { invite } = await readJson(request);
        if (!room.inviteHash || room.inviteExpiresAt < Date.now() || !sameText(sha256(String(invite || '')), room.inviteHash)) fail(403, 'The invitation is invalid or has expired.');
        room.memberIds.push(user.id);
        room.memberRoles[user.id] = 'editor';
        room.invitations = room.invitations.filter((item) => item.userId !== user.id);
        await projects.save(room);
      }
      sendJson(response, 200, view(room, user));
    },
    async 'POST invite'({ response, room, owner }) {
      owner('Only the project owner can create invitations.');
      const invite = randomBytes(32).toString('base64url');
      Object.assign(room, { inviteHash: sha256(invite), inviteExpiresAt: Date.now() + INVITE });
      await projects.save(room);
      sendJson(response, 200, { invite, expiresAt: room.inviteExpiresAt });
    },
    async 'POST invitations'({ request, response, room, user, owner }) {
      owner('Only the project owner can invite collaborators.');
      const body = await readJson(request);
      const username = accounts.nameOf(body.username);
      if (!/^[a-z0-9_]{3,24}(\.[a-z0-9]{1,10})?$/.test(username) || !['editor', 'viewer'].includes(body.role)) fail(400, 'Enter a valid username and choose editor or viewer access.');
      const invited = accounts.byName(username) || fail(404, 'No account exists with that username.');
      if (roleOf(room, invited.id)) fail(409, 'That user is already a project member.');
      if (room.invitations.some((item) => item.userId === invited.id)) fail(409, 'That user already has a pending invitation.');
      const invitation = { id: randomUUID(), userId: invited.id, invitedBy: user.id, role: body.role, createdAt: Date.now() };
      room.invitations.push(invitation);
      await projects.save(room);
      notify(invited.id, { type: 'inbox:invitation' });
      sendJson(response, 201, { invitation: { id: invitation.id, username, role: invitation.role } });
    },
    async 'DELETE invitations'({ response, room, owner, item }) {
      owner();
      room.invitations = room.invitations.filter((invitation) => invitation.id !== item);
      await projects.save(room);
      sendJson(response, 200, { ok: true });
    },
    'GET members': ({ response, room, user }) => sendJson(response, 200, {
      members: room.memberIds.map((id) => ({ id, username: usernameOf(id), displayName: users[id]?.displayName || 'Unknown user', role: roleOf(room, id) })),
      invitations: room.ownerId === user.id ? room.invitations.map((item) => ({ id: item.id, username: usernameOf(item.userId), role: item.role })) : []
    }),
    async 'PATCH members'({ request, response, room, owner, item }) {
      owner('Only the project owner can manage permissions.');
      const { role } = await readJson(request);
      if (!['editor', 'viewer'].includes(role)) fail(400, 'Role must be editor or viewer.');
      if (item === room.ownerId || !roleOf(room, item)) fail(404, 'Project member not found.');
      room.memberRoles[item] = role;
      await projects.save(room);
      if (role === 'viewer') for (const lock of locks.list(room.id)) if (lock.userId === item) locks.release(room.id, lock.lockId);
      broadcast(room.id, { type: 'project:permissions-updated', userId: item, role });
      sendJson(response, 200, { ok: true, role });
    },
    async 'DELETE members'({ response, room, user, owner, item }) {
      if (item !== user.id || room.ownerId === user.id) owner('Only the project owner can manage permissions.');
      if (item === room.ownerId || !roleOf(room, item)) fail(404, 'Project member not found.');
      await projects.leave(room, item);
      closeSessions((client) => client.roomId === room.id && client.user.id === item, 'Project access revoked', 4003);
      sendJson(response, 200, { ok: true });
    }
  };

  return {
    archive,
    /** Returns false when the address is not one of these. */
    async handle(request, response, url, user) {
      const { method } = request;
      if (url.pathname === '/api/projects') {
        if (method === 'GET') { sendJson(response, 200, { projects: projects.listFor(user.id) }); return true; }
        if (method !== 'POST') return false;
        accounts.limit(request, `create:${user.id}`, 20, 'Too many new workspaces. Try again in one minute.');
        const body = await readJson(request);
        const kind = body.kind === 'arduino' ? 'arduino' : 'scratch';
        const data = kind === 'arduino' ? cleanState(body.state || {}) || fail(400, 'The starting blocks are not valid.') : null;
        if (kind === 'arduino' && body.board !== undefined && !isBoard(body.board)) fail(400, 'Choose a board first.');
        const room = await projects.create(user, kind, cleanName(body.name) || (kind === 'arduino' ? 'Arduino project' : 'Scratch project'), { data, board: body.board, fresh: kind === 'arduino' });
        sendJson(response, 201, view(room, user));
        return true;
      }
      if (url.pathname === '/api/invitations' && method === 'GET') {
        sendJson(response, 200, {
          invitations: [...projects.index.values()].flatMap((room) => room.invitations.filter((item) => item.userId === user.id)
            .map((item) => ({ id: item.id, projectId: room.id, projectName: room.name, kind: room.kind, role: item.role, invitedBy: usernameOf(item.invitedBy), createdAt: item.createdAt })))
            .sort((a, b) => b.createdAt - a.createdAt)
        });
        return true;
      }
      const answer = /^\/api\/invitations\/([a-f0-9-]{36})\/(accept|decline)$/.exec(url.pathname);
      if (answer && method === 'POST') {
        const found = [...projects.index.values()].find((room) => room.invitations.some((item) => item.id === answer[1] && item.userId === user.id)) || fail(404, 'Invitation not found.');
        const room = projects.load(found.id);
        const invitation = room.invitations.find((item) => item.id === answer[1]);
        room.invitations = room.invitations.filter((item) => item !== invitation);
        if (answer[2] === 'accept' && !roleOf(room, user.id)) { room.memberIds.push(user.id); room.memberRoles[user.id] = invitation.role; }
        await projects.save(room);
        sendJson(response, 200, answer[2] === 'accept' ? view(room, user) : { ok: true });
        return true;
      }
      const match = /^\/api\/projects\/([a-f0-9]{24})(?:\/([a-z]+)(?:\/([\w.-]{1,64}))?)?$/.exec(url.pathname);
      const route = match && routes[`${method} ${match[2] || ''}`];
      if (!route) return false;
      const room = projects.load(match[1]);
      if (!room || (match[2] !== 'join' && !roleOf(room, user.id))) fail(404, 'That workspace does not exist, or you are not a member.');
      const must = (allowed, text) => (message) => { if (!allowed) fail(403, message || text); };
      await route({
        request, response, url, user, room, item: match[3],
        owner: must(room.ownerId === user.id, 'Only the owner can do this.'),
        editor: must(canEdit(room, user.id), 'You can look at this workspace, but not change it.'),
        scratch: () => { if (room.kind !== 'scratch') fail(404, 'This is not a Scratch project.'); }
      });
      return true;
    }
  };
}
