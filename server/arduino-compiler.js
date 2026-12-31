// Runs arduino-cli for one sketch at a time and keeps the results of recent builds.
import { execFile, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { accessSync, constants, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { delimiter, join, resolve } from 'node:path';
import { cleanOptions, ENCRYPTION, readOptions, withOptions } from '../shared/board-options.js';
import { BOARD_LIST, getBoard } from '../shared/boards.js';
import { buildImage, combine, readProperties } from './fs-image.js';
import { sketchProblem } from './sketch-check.js';

const LOG_LIMIT = 60_000;
const CACHE_BYTES = 64 * 1024 * 1024;
const BUILD_FOLDERS = 12;
// The file that goes onto the board, by board family. Tried in this order.
const OUTPUTS = {
  esp32: [/\.merged\.bin$/], esp8266: [/\.ino\.bin$/], rp2040: [/\.uf2$/], samd: [/\.bin$/], sam: [/\.bin$/], stm32: [/\.bin$/], renesas: [/\.bin$/, /\.hex$/],
  mbed: [/\.uf2$/, /\.bin$/, /\.hex$/], default: [/^(?!.*bootloader).*\.hex$/, /\.bin$/, /\.uf2$/]
};

/** An ESP32 image is filled up to the size of the flash chip with 0xFF. Those bytes do not need to travel. */
function withoutPadding(bytes) {
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0xff) end -= 1;
  return bytes.subarray(0, Math.min(bytes.length, Math.ceil(end / 4096) * 4096));
}

const HINTS = [
  [/Invalid (FQBN|option|value)/i, 'A board setting is not available on this server. Open Board settings and reset them.'],
  [/No such file or directory/, 'A library is missing on the server.'],
  [/text section exceeds|sketch too big|will not fit in region|region .* overflowed|not enough memory|data section exceeds/i, 'The program is too big for this board. Remove some blocks or choose a bigger board.'],
  [/was not declared in this scope/, 'Check the spelling, or whether something is missing above it.'],
  [/expected .?;.? before|expected primary-expression/, 'A C++ code block may be missing a ; or a bracket.']
];

/** Pulls "line 12: message" out of the compiler output. */
export function readErrors(log) {
  const errors = [];
  for (const line of log.split('\n')) {
    const match = /(?:^|[\\/])sketch\.ino(?:\.cpp)?:(\d+)(?::(\d+))?:\s*(?:fatal )?error:\s*(.*)$/.exec(line);
    if (match && errors.length < 20) errors.push({ line: Number(match[1]), message: match[3].trim(), hint: HINTS.find(([test]) => test.test(match[3]))?.[1] });
  }
  if (!errors.length) {
    const general = [HINTS[0], HINTS[2]].find(([test]) => test.test(log));
    if (general) errors.push({ message: general[1] });
  }
  return errors;
}

export function readSizes(log) {
  const flash = /uses (\d+) bytes \((\d+)%\).*?[Mm]aximum is (\d+)/.exec(log);
  const ram = /[Gg]lobal variables use (\d+) bytes \((\d+)%\)/.exec(log);
  return {
    ...(flash && { flash: Number(flash[1]), flashPercent: Number(flash[2]), flashMax: Number(flash[3]) }),
    ...(ram && { ram: Number(ram[1]), ramPercent: Number(ram[2]) })
  };
}

const coreOf = (fqbn) => fqbn.split(':').slice(0, 2).join(':');
const CATALOG_CORES = new Set(BOARD_LIST.map((board) => board.core));

export function createCompiler({ dataDirectory, env = process.env, log = console }) {
  const home = resolve(env.ARDUINO_DIR || join(dataDirectory, 'arduino'));
  const bundled = join(home, 'bin', 'arduino-cli');
  const config = join(home, 'arduino-cli.yaml');
  const builds = join(home, 'builds');
  const parallel = Math.max(1, Math.min(8, Number(env.ARDUINO_COMPILE_JOBS) || 1));
  const memoryMb = Math.max(512, Number(env.ARDUINO_COMPILE_MEMORY_MB) || 4096);
  const jobs = new Map();
  const queue = [];
  const cache = new Map();
  const settings = new Map();
  const running = new Set();
  let cacheBytes = 0;
  let toolchain = null;
  let setup = null;

  function findCli() {
    const candidates = [env.ARDUINO_CLI, bundled, ...(env.PATH || '').split(delimiter).map((folder) => join(folder, 'arduino-cli'))];
    return candidates.find((file) => {
      try { accessSync(file, constants.X_OK); return Boolean(file); } catch { return false; }
    }) || null;
  }
  const baseArgs = () => (existsSync(config) ? ['--config-file', config] : []);
  // The compiler gets none of this server's own settings, such as sign-up codes.
  const childEnv = () => ({ PATH: env.PATH, HOME: home, TMPDIR: join(home, 'tmp'), LANG: 'C.UTF-8' });

  /** Runs arduino-cli outside the sandbox, for installing things. Only fixed commands and names from the index get here. */
  function command(args, { onLine = () => {}, minutes = 2 } = {}) {
    return new Promise((done) => {
      const cli = toolchain?.cli || findCli();
      if (!cli) { done({ ok: false, output: 'arduino-cli is not installed.' }); return; }
      const network = Object.fromEntries(['HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'http_proxy', 'https_proxy', 'no_proxy', 'SSL_CERT_FILE'].filter((name) => env[name]).map((name) => [name, env[name]]));
      const child = spawn(cli, [...baseArgs(), ...args], { env: { ...childEnv(), ...network }, stdio: ['ignore', 'pipe', 'pipe'] });
      const timer = setTimeout(() => child.kill('SIGKILL'), minutes * 60_000);
      const parts = [];
      let problems = '';
      child.stdout.on('data', (chunk) => { parts.push(chunk); onLine(chunk.toString('utf8').trim().split(/[\r\n]+/).at(-1)); });
      child.stderr.on('data', (chunk) => { if (problems.length < 20_000) problems += chunk.toString('utf8'); });
      child.on('error', (error) => { clearTimeout(timer); done({ ok: false, output: error.message, text: '' }); });
      child.on('close', (code) => { clearTimeout(timer); done({ ok: code === 0, output: problems.trim(), text: Buffer.concat(parts).toString('utf8') }); });
    });
  }
  const ask = async (...args) => { try { return JSON.parse((await command([...args, '--json'])).text) || {}; } catch { return {}; } };

  async function sandboxFor(cli) {
    if (process.platform !== 'linux' || env.ARDUINO_SANDBOX === 'false') return null;
    const dirs = [home, resolve(cli, '..')];
    // Everything is read-only, the account data is hidden and there is no network.
    const secrets = join(import.meta.dirname, '..', '.env');
    const args = ['--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc',
      ...['/root', '/home', dataDirectory].filter(existsSync).flatMap((dir) => ['--tmpfs', dir]),
      ...(existsSync(secrets) && !/^\/(root|home)\//.test(secrets) ? ['--ro-bind', '/dev/null', secrets] : []),
      ...dirs.flatMap((dir) => ['--ro-bind', dir, dir]), '--bind', builds, builds, '--bind', join(home, 'tmp'), join(home, 'tmp'),
      '--unshare-net', '--unshare-pid', '--die-with-parent', '--new-session'];
    return new Promise((done) => { execFile('bwrap', [...args, 'true'], { timeout: 10_000 }, (error) => done(error ? null : args)); });
  }

  async function inspect() {
    const cli = findCli();
    if (!cli) { toolchain = null; return; }
    mkdirSync(join(home, 'tmp'), { recursive: true });
    mkdirSync(builds, { recursive: true });
    const [platforms, installed, boards, sandbox] = await Promise.all([ask('core', 'list'), ask('lib', 'list'), ask('board', 'listall'), toolchain?.cli === cli ? toolchain.sandbox : sandboxFor(cli)]);
    const libraries = (installed.installed_libraries || []).map(({ library }) => ({ name: library?.name, version: library?.version, folder: library?.install_dir }))
      .filter((library) => library.name).sort((a, b) => a.name.localeCompare(b.name));
    // Boards from packages that the owner added and that are not in the catalog.
    const extra = (boards.boards || []).filter(({ name, fqbn }) => name && getBoard(fqbn)?.custom)
      .filter(({ fqbn }) => !CATALOG_CORES.has(coreOf(fqbn))).map(({ name, fqbn }) => ({ id: fqbn, name: String(name).slice(0, 80) }));
    if (!sandbox && !toolchain) log.warn('Arduino: compiling without a sandbox. Install bubblewrap on the server to isolate the compiler.');
    settings.clear();
    toolchain = {
      cli, cores: (platforms.platforms || []).map((platform) => platform.id).filter(Boolean), extra, libraries, sandbox,
      // Another set of libraries can give another program, so old results are not reused after a change.
      stamp: createHash('sha256').update(JSON.stringify([platforms, libraries])).digest('hex')
    };
  }

  function status() {
    const cores = toolchain?.cores || [];
    return {
      ready: cores.length > 0,
      installing: Boolean(setup),
      cores,
      extra: toolchain?.extra || [],
      libraries: (toolchain?.libraries || []).map(({ name, version }) => ({ name, version })),
      waiting: queue.length
    };
  }

  function remember(key, result) {
    const bytes = result.files?.reduce((sum, file) => sum + file.data.length, 1000) || 1000;
    cache.set(key, { result, bytes });
    cacheBytes += bytes;
    for (const [old, entry] of cache) {
      if (cacheBytes <= CACHE_BYTES) break;
      cache.delete(old);
      cacheBytes -= entry.bytes;
    }
  }

  function trimBuilds() {
    const folders = readdirSync(builds).map((name) => join(builds, name)).map((path) => ({ path, used: statSync(path).mtimeMs })).sort((a, b) => b.used - a.used);
    for (const { path } of folders.slice(BUILD_FOLDERS)) if (![...running].some((job) => job.folder === path)) rmSync(path, { recursive: true, force: true });
  }

  /** Adds the image of the project's files, and one image that holds the program and the files. */
  async function addImage(job, board, files) {
    const shown = await command(['compile', '--fqbn', job.fqbn, '--show-properties=expanded', join(job.folder, 'sketch')]);
    const image = await buildImage({ family: board.family, type: job.data.type, files: job.data.files, folder: job.folder, properties: readProperties(shown.text || '') });
    const all = combine(Buffer.from(files[0].data, 'base64'), image.bytes, image.address);
    if (!all) throw new Error('The program reaches into the space for files. Choose another Partition Scheme.');
    files.push({ name: image.name, data: image.bytes.toString('base64'), address: image.address }, { name: 'flash-all.bin', data: all.toString('base64'), combined: true });
  }

  function pump() {
    for (let i = 0; i < queue.length && running.size < parallel; i += 1) {
      // Builds of the same project share a folder, so they must not overlap.
      if ([...running].some((job) => job.folder === queue[i].folder)) continue;
      const [job] = queue.splice(i, 1);
      i -= 1;
      running.add(job);
      job.state = 'running';
      job.startedAt = Date.now();
      run(job).catch((error) => {
        log.error('Arduino compile failed to start:', error);
        finish(job, { ok: false, log: '', errors: [{ message: 'The compiler could not be started. Check the server log.' }] });
      });
    }
  }

  function finish(job, result) {
    if (job.state === 'done') return;
    job.state = 'done';
    job.result = result;
    job.finishedAt = Date.now();
    running.delete(job);
    setTimeout(() => jobs.delete(job.id), 5 * 60_000).unref();
    pump();
  }

  async function run(job) {
    const board = getBoard(job.board);
    const sketch = join(job.folder, 'sketch');
    const output = join(job.folder, 'out');
    rmSync(output, { recursive: true, force: true });
    mkdirSync(sketch, { recursive: true });
    mkdirSync(output, { recursive: true });
    writeFileSync(join(sketch, 'sketch.ino'), job.code);
    utimesSync(job.folder, new Date(), new Date());
    const compile = [toolchain.cli, ...baseArgs(), 'compile', '--fqbn', job.fqbn, '--build-path', join(job.folder, 'build'), '--output-dir', output, ...job.ownLibraries.flatMap((folder) => ['--library', folder]), sketch];
    const sandboxed = toolchain.sandbox ? ['bwrap', ...toolchain.sandbox, ...job.ownLibraries.flatMap((folder) => ['--ro-bind', folder, folder]), '--', ...compile] : compile;
    const limited = process.platform === 'win32' ? sandboxed
      : ['sh', '-c', `ulimit -v ${memoryMb * 1024} 2>/dev/null; ulimit -c 0; exec nice -n 10 "$@"`, 'sh', ...sandboxed];
    const child = spawn(limited[0], limited.slice(1), { cwd: job.folder, env: childEnv(), detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    job.stop = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* already gone */ } };
    const minutes = board.family === 'avr' ? 3 : 15;
    const timer = setTimeout(() => { job.timedOut = true; job.stop(); }, minutes * 60_000);
    const collect = (chunk) => { if (job.log.length < LOG_LIMIT) job.log += chunk.toString('utf8'); };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    const code = await new Promise((done, reject) => { child.on('error', reject); child.on('close', done); });
    clearTimeout(timer);
    if (job.cancelled) return finish(job, { ok: false, cancelled: true, log: '', errors: [] });
    const text = job.log.slice(0, LOG_LIMIT).replaceAll(job.folder, '').replaceAll(home, '…').replaceAll(dataDirectory, '…');
    if (job.timedOut) return finish(job, { ok: false, log: text, errors: [{ message: `Compiling took longer than ${minutes} minutes and was stopped.` }] });
    const files = [];
    if (code === 0) {
      const names = readdirSync(output);
      const name = (OUTPUTS[board.family] || OUTPUTS.default).map((test) => names.find((file) => test.test(file))).find(Boolean);
      if (name) {
        const bytes = readFileSync(join(output, name));
        files.push({ name, data: (board.family === 'esp32' ? withoutPadding(bytes) : bytes).toString('base64') });
      }
    }
    let problem = '';
    if (job.data && files.length && ['esp32', 'esp8266'].includes(board.family)) {
      try { await addImage(job, board, files); } catch (error) {
        log.warn('Arduino: the file system image could not be made:', error.message);
        problem = error.message.replaceAll(job.folder, '').replaceAll(home, '…');
      }
      if (job.cancelled) return finish(job, { ok: false, cancelled: true, log: '', errors: [] });
    }
    const ok = code === 0 && files.length > 0 && !problem;
    const errors = ok ? [] : problem ? [{ message: problem }] : readErrors(text);
    if (!ok && !errors.length) errors.push({ message: code === 0 ? 'The compiler produced no program file.' : 'The compiler stopped with an error. Open the full output for details.' });
    const result = { ok, log: text, errors, sizes: readSizes(text), files, seconds: Math.round((Date.now() - job.startedAt) / 100) / 10 };
    if (ok) remember(job.key, result);
    trimBuilds();
    return finish(job, result);
  }

  return {
    status, inspect, command, ask,
    /** The settings one board offers, as arduino-cli lists them. */
    async boardOptions(board) {
      const target = getBoard(board);
      if (!target) return { status: 400, error: 'Choose a board first.' };
      if (!toolchain?.cores.includes(target.core)) return { status: 503, error: `${target.name} support is not installed on this server.` };
      if (!settings.has(target.fqbn)) {
        const details = await ask('board', 'details', '--fqbn', target.fqbn);
        if (!details.fqbn && !details.config_options) return { status: 503, error: 'The settings of this board could not be read. Try again.' };
        settings.set(target.fqbn, readOptions(details, target.fqbn));
      }
      const listed = settings.get(target.fqbn);
      return { options: target.chip === 'ESP32' ? [...listed, ENCRYPTION] : listed };
    },
    get home() { return home; },
    get toolchain() { return toolchain; },
    /** Installs or updates the toolchain in the background. */
    install() {
      if (setup) return;
      log.log('Arduino: installing the compiler in the background. This can take a while.');
      setup = spawn(process.execPath, [join(import.meta.dirname, '..', 'scripts', 'setup-arduino.mjs')], { env: { ...env, DATA_DIR: dataDirectory }, stdio: 'inherit' });
      setup.on('close', (code) => {
        setup = null;
        if (code) log.error('Arduino: installation stopped with an error. Run "npm run arduino:setup" to try again.');
        void inspect();
      });
      setup.on('error', (error) => { setup = null; log.error('Arduino: installation could not start:', error); });
    },
    /** @param {{ownLibraries: string[], stamp: string}} request folders of libraries that belong to this project, and a text that changes with them */
    submit({ userId, projectId, board, options, code, ownLibraries = [], stamp = '', data = null }) {
      const target = getBoard(board);
      if (!target) return { status: 400, error: 'Choose a board first.' };
      if (!toolchain) return { status: 503, error: setup ? 'The compiler is still being installed on the server. Try again in a few minutes.' : 'The Arduino compiler is not installed on this server yet.' };
      if (!toolchain.cores.includes(target.core) || (target.custom && !toolchain.extra.some(({ id }) => id === board))) {
        return { status: 503, error: `${target.name} support is not installed on this server.` };
      }
      const problem = sketchProblem(code);
      if (problem) return { status: 400, error: problem };
      for (const job of jobs.values()) {
        // A newer request replaces the one this person is still waiting for.
        if (job.userId !== userId || job.state === 'done') continue;
        job.cancelled = true;
        const index = queue.indexOf(job);
        if (index >= 0) { queue.splice(index, 1); finish(job, { ok: false, cancelled: true, log: '', errors: [] }); } else job.stop?.();
      }
      const fqbn = withOptions(target.fqbn, cleanOptions(options));
      const key = createHash('sha256').update(`${fqbn}\n${toolchain.stamp}\n${stamp}\n${data?.stamp || ''}\n${code}`).digest('hex');
      const job = { id: randomUUID(), userId, board, fqbn, code, key, ownLibraries, data, state: 'waiting', log: '', folder: join(builds, `${projectId}-${createHash('sha256').update(fqbn).digest('hex').slice(0, 12)}`), createdAt: Date.now() };
      jobs.set(job.id, job);
      const known = cache.get(key);
      if (known) {
        cache.delete(key);
        cache.set(key, known);
        job.state = 'done';
        job.result = { ...known.result, cached: true };
        setTimeout(() => jobs.delete(job.id), 5 * 60_000).unref();
      } else {
        queue.push(job);
        pump();
      }
      return { status: 202, job: this.job(job.id, userId) };
    },
    job(id, userId) {
      const job = jobs.get(id);
      if (!job || job.userId !== userId) return null;
      return { id: job.id, state: job.state, position: queue.indexOf(job) + 1, ...(job.state === 'done' && { result: job.result }) };
    },
    stop() { for (const job of running) job.stop?.(); setup?.kill(); }
  };
}
