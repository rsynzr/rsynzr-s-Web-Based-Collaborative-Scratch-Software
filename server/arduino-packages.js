// Libraries and board packages: search the official Arduino list, install on this server, or add a .zip or GitHub library to one project.
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statfsSync, statSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { unzipSync } from 'fflate';
import { BOARD_LIST, CORES, LIBRARIES } from '../shared/boards.js';
import { fail, MB } from './http.js';
import { describeLibrary, readProperties } from './library-reader.js';
import { libraryFileProblem } from './sketch-check.js';

const DAY = 24 * 60 * 60_000;
const MAX_ZIP = 25 * MB;
const MAX_UNPACKED = 80 * MB;
const MAX_LIBRARIES = 600;
const KEEP = /\.(h|hh|hpp|hxx|inl|ipp|tpp|c|cc|cpp|cxx|ino|s|txt|md|json|properties)$/i;
const SOURCE = /\.(h|hh|hpp|hxx|inl|ipp|tpp|c|cc|cpp|cxx|ino|s)$/i;
const plain = (text) => String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const cut = (text, length) => String(text || '').slice(0, length);

export function createPackages({ compiler, storage, env = process.env, log = console }) {
  let list = null; // every library in the official list
  let loading = null;
  let loadedAt = 0;
  const jobs = new Map();
  const descriptions = new Map();
  let last = Promise.resolve();
  const freeMb = () => { const disk = statfsSync(compiler.home); return Math.floor((disk.bavail * disk.bsize) / MB); };

  async function loadList(refresh) {
    if (refresh) await compiler.command(['lib', 'update-index'], { minutes: 10 });
    const { libraries = [] } = await compiler.ask('lib', 'search', '--omit-releases-details');
    if (!libraries.length) return;
    list = libraries.map(({ name, latest = {} }) => ({
      name, version: latest.version, author: cut(latest.author?.replace(/<[^>]*>/g, '').trim(), 80), about: cut(latest.sentence, 240), category: latest.category, website: /^https?:\/\//.test(latest.website || '') ? cut(latest.website, 200) : '',
      size: Number(latest.resources?.size) || 0, headers: (latest.provides_includes || []).slice(0, 6), needs: (latest.dependencies || []).map((item) => item.name).slice(0, 12),
      official: (latest.types || []).some((type) => ['Arduino', 'Partner', 'Recommended'].includes(type)),
      key: plain(name), text: plain(`${name} ${latest.author} ${latest.sentence} ${latest.paragraph} ${(latest.provides_includes || []).join(' ')}`)
    }));
    loadedAt = Date.now();
  }
  /** The list is read once and refreshed daily, without making anyone wait for the refresh. */
  async function ready() {
    if (list && Date.now() - loadedAt < DAY) return;
    loading ||= loadList(Boolean(list)).then(() => (list ? null : loadList(true))).finally(() => { loading = null; });
    if (!list) await loading;
    if (!list) fail(503, 'The list of Arduino libraries could not be downloaded. Check the internet connection of the server.');
  }
  const installed = (name) => compiler.toolchain?.libraries.find((library) => library.name === name);

  /** Runs one installation after another. The browser asks for the state of a job until it is done. */
  function start(title, work) {
    const job = { id: randomUUID(), title, state: 'waiting', step: '', error: '' };
    jobs.set(job.id, job);
    last = last.catch(() => {}).then(async () => {
      job.state = 'running';
      try { await work(job); job.state = 'done'; } catch (error) {
        if (!error.status) log.error(`Arduino: “${title}” failed:`, error);
        Object.assign(job, { state: 'failed', error: error.status ? error.message : 'Something went wrong on the server. Look in its log.' });
      }
      setTimeout(() => jobs.delete(job.id), 10 * 60_000).unref();
    });
    return job;
  }
  /** The useful last line of what arduino-cli said. */
  const reason = (output) => output.split('\n').map((line) => line.replace(/^Error[^:]*:\s*/, '').trim()).filter(Boolean).at(-1)?.slice(0, 240) || 'Unknown reason.';

  async function putLibrary(target, files) {
    const names = Object.keys(files).filter((name) => !name.endsWith('/') && !/(^|\/)(\.|__MACOSX)/.test(name));
    // Most archives have one folder around the library.
    const root = names.map((name) => name.split('/')[0]).every((part, _, all) => part === all[0]) && names.every((name) => name.includes('/')) ? `${names[0].split('/')[0]}/` : '';
    const kept = names.map((name) => [name.slice(root.length), files[name]]).filter(([name]) => KEEP.test(name) && !/^(extras|docs?|tests?)\//i.test(name));
    if (!kept.some(([name]) => /^(src\/)?[^/]+\.(h|hpp)$/i.test(name))) fail(400, 'This does not look like an Arduino library: there is no header (.h) in its main folder.');
    if (kept.length > 3000) fail(413, 'This library has too many files.');
    for (const [name, bytes] of kept) {
      if (name.split('/').some((part) => part === '..' || !/^[\w .()+@~-]{1,120}$/.test(part))) fail(400, `“${name.slice(0, 60)}” is not a usable file name.`);
      const problem = SOURCE.test(name) && libraryFileProblem(Buffer.from(bytes).toString('latin1'));
      if (problem) fail(400, `This library cannot be used. ${problem}`);
    }
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      for (const [name, bytes] of kept) {
        await mkdir(dirname(join(temporary, name)), { recursive: true });
        await writeFile(join(temporary, name), bytes);
      }
      const properties = readProperties(temporary);
      if (Object.keys(properties).length) {
        // These two settings hand options and ready-made machine code to the linker.
        delete properties.ldflags;
        delete properties.precompiled;
        const complete = { name: 'Library', version: '0.0.0', author: '-', maintainer: '-', sentence: '-', paragraph: '-', category: 'Other', url: '-', architectures: '*', ...Object.fromEntries(Object.entries(properties).filter(([, value]) => value)) };
        await writeFile(join(temporary, 'library.properties'), `${Object.entries(complete).map(([key, value]) => `${key}=${value}`).join('\n')}\n`);
      }
      await rm(target, { recursive: true, force: true });
      await rename(temporary, target);
    } finally { await rm(temporary, { recursive: true, force: true }); }
  }

  const ownFolder = (room, id) => join(storage.folder(room.id), 'libraries', id);
  const packages = {
    status: () => ({ canAdd: env.ARDUINO_LIBRARY_INSTALL !== 'admin' }),

    async search(text) {
      await ready();
      const wanted = plain(text);
      const words = wanted.split(' ').filter(Boolean);
      const joined = words.join('');
      const found = [];
      for (const library of list) {
        if (!words.every((word) => library.text.includes(word)) && !library.key.replaceAll(' ', '').includes(joined)) continue;
        const name = library.key;
        const score = (name === wanted ? 100 : 0) + (name.startsWith(wanted) ? 30 : 0) + (name.includes(wanted) ? 20 : 0) + words.filter((word) => name.includes(word)).length * 8 +
          (library.headers.some((header) => plain(header).startsWith(joined)) ? 12 : 0) + (library.official ? 6 : 0) + (installed(library.name) ? 10 : 0) - Math.min(8, name.length / 12);
        found.push([score, library]);
      }
      return {
        total: found.length, listed: list.length,
        libraries: found.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, { key, text: _, official, ...library }]) => ({ ...library, installed: installed(library.name)?.version || '' }))
      };
    },

    /** Installs a library from the official list. Returns null when it is already there. */
    async installLibrary(name) {
      await ready();
      const library = list.find((item) => item.name === name) || fail(404, 'That library is not in the Arduino list.');
      if (installed(name)) return null;
      const known = [...jobs.values()].find((job) => job.library === name && ['waiting', 'running'].includes(job.state));
      if (known) return known;
      if (compiler.toolchain.libraries.length >= MAX_LIBRARIES) fail(409, `This server already has ${MAX_LIBRARIES} libraries. Ask its owner to remove some.`);
      if (library.size > 150 * MB) fail(413, 'This library is larger than 150 MB.');
      if (freeMb() < 500 + (library.size / MB) * 6) fail(507, 'The server has too little free disk space for this library.');
      const job = start(`Installing ${name}`, async (state) => {
        state.step = 'Downloading';
        const result = await compiler.command(['lib', 'install', name], { minutes: 10, onLine: (line) => { if (/^Installing/i.test(line)) state.step = line.slice(0, 80); } });
        if (!result.ok) fail(502, `The library could not be installed. ${reason(result.output)}`);
        await compiler.inspect();
        if (!installed(name)) fail(502, 'The library was downloaded, but the compiler does not see it.');
      });
      job.library = name;
      return job;
    },
    /** For the owner of the server. */
    removeLibrary: (name) => start(`Removing ${name}`, async () => {
      if (!installed(name)) fail(404, 'That library is not installed.');
      if (LIBRARIES.includes(name)) fail(409, 'The blocks need this library.');
      const result = await compiler.command(['lib', 'uninstall', name]);
      if (!result.ok) fail(502, reason(result.output));
      await compiler.inspect();
    }),
    installCore(core) {
      const url = CORES[core]?.url;
      if (!CORES[core] && !BOARD_LIST.some((board) => board.core === core)) fail(404, 'That board package is not known.');
      if (freeMb() < (CORES[core]?.megabytes || 500) + 1500) fail(507, `This needs about ${CORES[core]?.megabytes || 500} MB, and the server has ${freeMb()} MB free.`);
      const urls = url ? ['--additional-urls', url] : [];
      return start(`Installing ${CORES[core]?.label || core}`, async (state) => {
        state.step = 'Reading the list of boards';
        await compiler.command(['core', 'update-index', ...urls], { minutes: 10 });
        state.step = 'Downloading';
        const result = await compiler.command(['core', 'install', core, ...urls], { minutes: 90, onLine: (line) => { if (/^(Downloading|Installing|Configuring)/i.test(line)) state.step = line.slice(0, 80); } });
        if (!result.ok) fail(502, `The boards could not be installed. ${reason(result.output)}`);
        await compiler.inspect();
      });
    },
    job: (id) => { const job = jobs.get(id); return job && { id, title: job.title, state: job.state, step: job.step, error: job.error }; },

    // ---- libraries that belong to one project ----
    async addZip(room, bytes, fallback) {
      if (!compiler.toolchain?.sandbox && env.ARDUINO_LIBRARY_ZIP !== 'true') fail(403, 'Own libraries need the compiler sandbox. The owner of this server can turn it on by installing bubblewrap.');
      let size = 0;
      let files;
      try { files = unzipSync(bytes, { filter: (entry) => { size += entry.originalSize; if (size > MAX_UNPACKED) throw new Error('large'); return entry.originalSize < 8 * MB; } }); } catch (error) {
        fail(400, error.message === 'large' ? 'This library is too large.' : 'This is not a .zip file.');
      }
      if ((room.libraries || []).filter((library) => library.own).length >= 20) fail(409, 'A project can have at most 20 libraries of its own.');
      const id = randomUUID().slice(0, 8);
      // The folder name shows up in compiler messages, so it says which library it is.
      const properties = Object.entries(files).find(([name]) => /^([^/]+\/)?library\.properties$/.test(name));
      const name = cut(/^\s*name\s*=\s*(.+?)\s*$/m.exec(properties ? Buffer.from(properties[1]).toString('utf8') : '')?.[1] || fallback, 60).replace(/[^\w .+-]/g, '').trim() || 'Library';
      const folder = `${name.replace(/\W+/g, '_')}-${id}`;
      await putLibrary(ownFolder(room, folder), files);
      return { name, own: folder, version: readProperties(ownFolder(room, folder)).version || '' };
    },
    async addFromGitHub(room, address) {
      const [, owner, repository] = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]{1,60})\/([\w.-]{1,100}?)(?:\.git)?(?:[/?#].*)?$/.exec(address) || fail(400, 'That is not a link to a GitHub project.');
      const response = await fetch(`https://github.com/${owner}/${repository}/archive/HEAD.zip`, { signal: AbortSignal.timeout(60_000) }).catch(() => fail(502, 'GitHub could not be reached from the server.'));
      if (!response.ok) fail(response.status === 404 ? 404 : 502, response.status === 404 ? 'That GitHub project does not exist or is private.' : `GitHub answered with an error (${response.status}).`);
      const chunks = [];
      let size = 0;
      for await (const chunk of response.body) { size += chunk.length; if (size > MAX_ZIP) fail(413, 'This library is larger than 25 MB.'); chunks.push(chunk); }
      return packages.addZip(room, Buffer.concat(chunks), repository);
    },
    removeOwn: (room, folder) => rm(ownFolder(room, folder), { recursive: true, force: true }),
    async copyOwn(from, to) {
      const { cp } = await import('node:fs/promises');
      if (existsSync(join(storage.folder(from.id), 'libraries'))) await cp(join(storage.folder(from.id), 'libraries'), join(storage.folder(to.id), 'libraries'), { recursive: true });
    },
    /** What the compiler needs to know about this project's own libraries. */
    forCompile(room) {
      const own = (room.libraries || []).filter((library) => library.own && existsSync(ownFolder(room, library.own)));
      return { ownLibraries: own.map((library) => ownFolder(room, library.own)), stamp: own.map((library) => library.own).join() };
    },

    /** Classes and functions of a library, from which the editor makes blocks. */
    describe(name, room) {
      const own = room?.libraries?.find((library) => library.own && library.name === name)?.own;
      const library = installed(name);
      const folder = own ? ownFolder(room, own) : library?.folder;
      if (!folder || !existsSync(folder)) fail(404, 'That library is not on the server.');
      const key = `${folder}@${own ? '' : library.version}`;
      if (!descriptions.has(key)) {
        if (descriptions.size > 200) descriptions.clear();
        descriptions.set(key, { ...describeLibrary(folder), name });
      }
      return descriptions.get(key);
    },
    /** The code of one example that comes with a library. */
    example(name, room, wanted) {
      const { examples } = packages.describe(name, room);
      if (!examples.includes(wanted)) fail(404, 'That example does not exist.');
      const own = room?.libraries?.find((library) => library.own && library.name === name)?.own;
      const folder = join(own ? ownFolder(room, own) : installed(name).folder, 'examples');
      const file = readdirSync(folder, { recursive: true }).find((path) => path.split(/[\\/]/).at(-1) === `${wanted}.ino`);
      const path = join(folder, file);
      return statSync(path).size > 200_000 ? fail(413, 'This example is too long to show.') : readFileSync(path, 'utf8');
    }
  };
  return packages;
}
