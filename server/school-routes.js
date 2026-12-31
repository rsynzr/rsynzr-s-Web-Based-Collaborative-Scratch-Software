// Classes and assignments. The rules are in school-api.js; this part reads requests and stores the handed-in projects.
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { handleSchool, submissionKey } from '../school-api.js';
import { fail, readJson, sendJson } from './http.js';
import { canEdit } from './projects.js';

export function createSchoolRoutes({ dataDirectory, accounts, projects, archive }) {
  const folder = join(dataDirectory, 'submissions');
  mkdirSync(folder, { recursive: true });
  const pathOf = (key, type) => join(folder, `${key}.${type}`);

  return async function handle(request, response, url, user) {
    const { method } = request;
    const path = url.pathname;
    if (['/api/school/join', '/api/school/submit', '/api/school/users'].includes(path)) accounts.limit(request, `${path}:${user.id}`, 10);
    if (method === 'GET' && path === '/api/school/submission') {
      const key = submissionKey(accounts.data, user, url.searchParams.get('assignment'), url.searchParams.get('student')) || fail(404, 'Submission not found.');
      const type = ['zip', 'sb3'].find((type) => existsSync(pathOf(key, type))) || fail(404, 'Submission not found.');
      const bytes = await readFile(pathOf(key, type));
      const student = accounts.data.users[url.searchParams.get('student')]?.username || 'submission';
      response.writeHead(200, { 'content-type': type === 'zip' ? 'application/zip' : 'application/x.scratch.sb3', 'content-length': bytes.length, 'cache-control': 'no-store', 'content-disposition': `attachment; filename="${student}.${type}"` });
      response.end(bytes);
      return;
    }
    const body = method === 'POST' ? await readJson(request) : {};
    const work = []; // things that take longer, done before the answer
    const store = {
      setPassword: (account, password) => work.push(() => accounts.setPassword(account, password)),
      signOut: (userId) => accounts.signOutUser(userId, 'Session ended'),
      remove: (key) => work.push(async () => { for (const type of ['sb3', 'zip']) await rm(pathOf(key, type), { force: true }); }),
      submit(projectId, key) {
        const room = /^[a-f0-9]{24}$/.test(projectId) && projects.load(projectId);
        if (!room || !canEdit(room, user.id)) return { error: 'Workspace not found.' };
        if (!room.project) return { error: 'This workspace is still empty. Build something in it first.' };
        if (room.edits.length) return { error: 'The last changes are still being saved. Open the workspace, wait a few seconds, and submit again.' };
        work.push(async () => {
          const { type, bytes } = await archive(room);
          await writeFile(`${pathOf(key, type)}.tmp`, bytes, { mode: 0o600 });
          await rename(`${pathOf(key, type)}.tmp`, pathOf(key, type));
          await rm(pathOf(key, type === 'sb3' ? 'zip' : 'sb3'), { force: true });
        });
        return { name: room.name, kind: room.kind };
      }
    };
    const code = user.code;
    const result = handleSchool({ accounts: accounts.data, user, method, path, body, store });
    // Four at a time, so live editing keeps running while a whole class of passwords is made.
    for (let i = 0; i < work.length; i += 4) await Promise.all(work.slice(i, i + 4).map((step) => step()));
    if (method !== 'GET' || user.code !== code) accounts.save();
    sendJson(response, result.status, result.data);
  };
}
