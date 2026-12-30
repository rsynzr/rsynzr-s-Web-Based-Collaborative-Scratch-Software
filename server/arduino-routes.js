// Everything under /api/arduino: compiling, libraries and board packages. Also the libraries of one project.
import { fail, MB, readBytes, readJson, sendJson } from './http.js';
import { canEdit, roleOf } from './projects.js';

export function createArduinoRoutes({ accounts, projects, compiler, packages, broadcast }) {
  function roomFor(id, user, toEdit = false) {
    const room = /^[a-f0-9]{24}$/.test(id || '') && projects.load(id);
    if (!room || room.kind !== 'arduino' || !roleOf(room, user.id)) fail(404, 'Project not found.');
    if (toEdit && !canEdit(room, user.id)) fail(403, 'You can look at this workspace, but not change it.');
    return room;
  }
  const mayAdd = (user) => { if (!packages.status().canAdd && !accounts.isAdmin(user)) fail(403, 'On this server only the owner installs libraries.'); };
  const admin = (user) => { if (!accounts.isAdmin(user)) fail(403, 'Only the owner of this server can do this.'); };

  async function setLibraries(room, libraries, user, text) {
    room.libraries = libraries;
    await projects.save(room);
    broadcast(room.id, { type: 'arduino:libraries', libraries, username: user.username, text });
  }
  async function addOwn(room, user, library) {
    // A newer .zip of the same library takes the place of the old one.
    const old = (room.libraries || []).filter((item) => item.own && item.name === library.name);
    await setLibraries(room, [...(room.libraries || []).filter((item) => item.name !== library.name), library], user, `added ${library.name}`);
    for (const item of old) await packages.removeOwn(room, item.own);
  }

  const routes = {
    'GET status': ({ response, user }) => sendJson(response, 200, { ...compiler.status(), canInstallLibraries: packages.status().canAdd || accounts.isAdmin(user), admin: accounts.isAdmin(user) }),
    async 'POST compile'({ request, response, user }) {
      accounts.limit(request, `compile:${user.id}`, 20, 'You are compiling very often. Wait a minute and try again.');
      const body = await readJson(request);
      const room = roomFor(body.projectId, user);
      const result = compiler.submit({ userId: user.id, projectId: room.id, board: body.board, code: body.code, ...packages.forCompile(room) });
      if (result.error) fail(result.status, result.error);
      sendJson(response, 202, result.job);
    },
    'GET jobs': ({ response, user, item }) => sendJson(response, 200, compiler.job(item, user.id) || fail(404, 'This compile job no longer exists. Compile again.')),
    async 'POST setup'({ response, user }) { admin(user); compiler.install(); sendJson(response, 202, { ok: true }); },

    // ---- libraries ----
    async 'GET libraries'({ request, response, url, user }) {
      accounts.limit(request, `search:${user.id}`, 120, 'You are searching very often. Wait a minute and try again.');
      const text = (url.searchParams.get('q') || '').slice(0, 80);
      if (!text.trim()) fail(400, 'Enter something to search for.');
      if (!compiler.toolchain) fail(503, 'The Arduino compiler is not installed on this server yet.');
      sendJson(response, 200, await packages.search(text));
    },
    'GET library': ({ response, url, user }) => {
      const room = url.searchParams.get('project') ? roomFor(url.searchParams.get('project'), user) : null;
      const [name, example] = [url.searchParams.get('name') || '', url.searchParams.get('example')];
      sendJson(response, 200, example ? { code: packages.example(name, room, example) } : packages.describe(name, room));
    },
    /** Puts a library in a project, and first installs it on the server when that is needed. */
    async 'POST libraries'({ request, response, user }) {
      mayAdd(user);
      const body = await readJson(request);
      const room = roomFor(body.projectId, user, true);
      if (!compiler.toolchain) fail(503, 'The Arduino compiler is not installed on this server yet.');
      if (typeof body.github === 'string') {
        accounts.limit(request, `library:${user.id}`, 10, 'You are adding many libraries. Wait a minute and try again.');
        const library = await packages.addFromGitHub(room, body.github.slice(0, 300));
        await addOwn(room, user, library);
        sendJson(response, 200, { library });
        return;
      }
      const name = String(body.name || '').slice(0, 120);
      if (!compiler.toolchain.libraries.some((library) => library.name === name)) {
        accounts.limit(request, `library:${user.id}`, 10, 'You are adding many libraries. Wait a minute and try again.');
        const job = await packages.installLibrary(name);
        if (job) { sendJson(response, 202, { job: packages.job(job.id) }); return; }
      }
      if ((room.libraries || []).length >= 60) fail(409, 'A project can have at most 60 libraries.');
      if (!(room.libraries || []).some((library) => library.name === name)) await setLibraries(room, [...(room.libraries || []), { name }], user, `added ${name}`);
      sendJson(response, 200, { library: { name } });
    },
    async 'PUT libraries'({ request, response, url, user }) {
      mayAdd(user);
      accounts.limit(request, `library:${user.id}`, 10, 'You are adding many libraries. Wait a minute and try again.');
      const room = roomFor(url.searchParams.get('project'), user, true);
      const library = await packages.addZip(room, await readBytes(request, 25 * MB), (url.searchParams.get('name') || 'Library').replace(/\.zip$/i, ''));
      await addOwn(room, user, library);
      sendJson(response, 200, { library });
    },
    async 'DELETE libraries'({ response, url, user }) {
      const room = roomFor(url.searchParams.get('project'), user, true);
      const name = url.searchParams.get('name');
      const library = (room.libraries || []).find((item) => item.name === name) || fail(404, 'That library is not in this project.');
      await setLibraries(room, room.libraries.filter((item) => item !== library), user, `removed ${name}`);
      if (library.own) await packages.removeOwn(room, library.own);
      sendJson(response, 200, { ok: true });
    },
    'GET installs': ({ response, item }) => sendJson(response, 200, packages.job(item) || fail(404, 'That installation is not known any more.')),
    async 'POST uninstall'({ request, response, user }) { admin(user); sendJson(response, 202, { job: packages.job(packages.removeLibrary(String((await readJson(request)).name)).id) }); },
    async 'POST cores'({ request, response, user }) {
      admin(user);
      if (!compiler.toolchain) fail(503, 'Install the Arduino compiler first.');
      sendJson(response, 202, { job: packages.job(packages.installCore(String((await readJson(request)).core)).id) });
    }
  };

  return async (request, response, url, user) => {
    const [, name, item] = /^\/api\/arduino\/([a-z]+)(?:\/([\w-]{1,64}))?$/.exec(url.pathname) || [];
    const route = Object.hasOwn(routes, `${request.method} ${name}`) && routes[`${request.method} ${name}`];
    if (!route) return false;
    await route({ request, response, url, user, item });
    return true;
  };
}
