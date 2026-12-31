// Where projects live on disk. Every project has one folder:
//
//   projects/<id>/project.json            name, members, settings and the list of saved versions
//                 journal.jsonl           edits since the last saved version, one per line
//                 versions/<time>.json.gz the project at that moment; the newest one is current
//                 assets/<md5>.<type>     costumes and sounds, each stored once
//                 chat.json               the last messages
//                 sketch.ino              the C++ of an Arduino project
//                 files/<sha256>          files that go onto the board's file system
//
// An edit is safe as soon as it is in the journal, which is only ever added to. A version is written to a new file and
// becomes current when project.json is replaced, so a crash at any moment leaves either the old or the new state.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, truncateSync } from 'node:fs';
import { appendFile, copyFile, cp, link, mkdir, open, readdir, rename, rm, stat } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { gunzipSync, gzip as gzipCallback } from 'node:zlib';
import { promisify } from 'node:util';
import { applyOperation, keyOf } from '../shared/scratch-model.js';
import { assetsOf, isAssetName, writeOutBlocks } from '../shared/scratch-project.js';

const gzip = promisify(gzipCallback);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MAX_VERSIONS = 40;
const ID = /^[a-f0-9]{24}$/;

async function replaceFile(path, data, sync = false) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  const file = await open(temporary, 'w', 0o600);
  try {
    await file.writeFile(data);
    if (sync) await file.sync();
  } finally { await file.close(); }
  await rename(temporary, path);
}

/**
 * Chooses which older versions stay: close together for today, further apart the older they get.
 * @param {{at: number, note?: string}[]} versions newest last; the last one is current and always stays
 */
export function versionsToKeep(versions, now = Date.now()) {
  const kept = [];
  let previous = Infinity;
  for (const version of [...versions].reverse()) {
    const age = now - version.at;
    const gap = age < HOUR ? 5 * MINUTE : age < DAY ? HOUR : age < 7 * DAY ? 6 * HOUR : DAY;
    // A note marks a moment that someone may want back, such as just before another file was opened.
    if (kept.length === 0 || version.note || previous - version.at >= gap) {
      kept.push(version);
      previous = version.at;
    }
  }
  // Over the limit, unnamed ones go first.
  while (kept.length > MAX_VERSIONS) {
    const unnamed = kept.findLastIndex((version, index) => index > 0 && !version.note);
    kept.splice(unnamed < 0 ? kept.length - 1 : unnamed, 1);
  }
  return kept.reverse();
}

export function createStorage(dataDirectory, log = console) {
  const root = join(dataDirectory, 'projects');
  mkdirSync(root, { recursive: true });
  const queues = new Map(); // project -> last write, so writes of one project never overlap
  const journals = new Map(); // project -> lines waiting to be written
  const folder = (id) => { if (!ID.test(id)) throw new Error('Invalid project id.'); return join(root, id); };

  function inOrder(id, work) {
    const next = (queues.get(id) || Promise.resolve()).catch(() => {}).then(work);
    queues.set(id, next);
    next.catch(() => {}).finally(() => { if (queues.get(id) === next) queues.delete(id); });
    return next;
  }

  const storage = {
    folder,
    ids: () => readdirSync(root).filter((name) => ID.test(name) && existsSync(join(root, name, 'project.json'))),
    readMeta: (id) => JSON.parse(readFileSync(join(folder(id), 'project.json'), 'utf8')),
    /** When the project was last edited, including edits that are not part of a version yet. */
    changedAt(id) { try { const info = statSync(join(folder(id), 'journal.jsonl')); return info.size ? info.mtimeMs : 0; } catch { return 0; } },
    readChat(id) { try { return JSON.parse(readFileSync(join(folder(id), 'chat.json'), 'utf8')); } catch { return []; } },
    readVersion(id, file) {
      if (!/^\d+-[a-f0-9]{8}\.json\.gz$/.test(file)) throw new Error('Invalid version.');
      return JSON.parse(gunzipSync(readFileSync(join(folder(id), 'versions', file))).toString('utf8'));
    },
    readJournal(id) {
      let text;
      try { text = readFileSync(join(folder(id), 'journal.jsonl'), 'utf8'); } catch { return []; }
      const whole = text.slice(0, text.lastIndexOf('\n') + 1);
      // Half a line is left when the server lost power while writing. The next edit must not be glued to it.
      if (whole.length < text.length) truncateSync(join(folder(id), 'journal.jsonl'), Buffer.byteLength(whole));
      return whole.split('\n').flatMap((line) => { try { return line ? [JSON.parse(line)] : []; } catch { return []; } });
    },

    /** Makes the folders. The project exists once writeMeta() has been called. */
    async create(id) {
      await mkdir(join(folder(id), 'versions'), { recursive: true });
      await mkdir(join(folder(id), 'assets'), { recursive: true });
    },
    writeMeta: (id, meta) => { const text = JSON.stringify(meta); return inOrder(id, () => replaceFile(join(folder(id), 'project.json'), text, true)); },
    writeChat: (id, messages) => { const text = JSON.stringify(messages); return inOrder(id, () => replaceFile(join(folder(id), 'chat.json'), text)); },
    writeSketch: (id, code) => inOrder(id, () => replaceFile(join(folder(id), 'sketch.ino'), code)),
    readSketch(id) { try { return readFileSync(join(folder(id), 'sketch.ino'), 'utf8'); } catch { return ''; } },

    /** Adds an edit to the journal. Edits that arrive together are written together. Resolves when it is on disk. */
    append(id, record) {
      let waiting = journals.get(id);
      if (!waiting) {
        waiting = { lines: [] };
        waiting.done = new Promise((resolve) => { setTimeout(resolve, 30); }).then(() => inOrder(id, async () => {
          journals.delete(id);
          await appendFile(join(folder(id), 'journal.jsonl'), waiting.lines.join(''), { mode: 0o600 });
        }));
        waiting.done.catch((error) => log.error(`Could not write the journal of project ${id}:`, error));
        journals.set(id, waiting);
      }
      waiting.lines.push(`${JSON.stringify(record)}\n`);
      return waiting.done;
    },
    /** Leaves only these edits in the journal, after the others became part of a version. */
    async compact(id, records) {
      // Edits still waiting in memory are part of `records` too, so they must not be written twice.
      const waiting = journals.get(id);
      if (waiting) waiting.lines.length = 0;
      await inOrder(id, () => replaceFile(join(folder(id), 'journal.jsonl'), records.map((record) => `${JSON.stringify(record)}\n`).join('')));
    },

    /** Writes a version file. It only counts once writeMeta() has stored its entry. */
    async addVersion(id, content, { by, note, assets = [] }) {
      const bytes = await gzip(content);
      const hash = createHash('sha256').update(content).digest('hex');
      const at = Date.now();
      const file = `${at}-${hash.slice(0, 8)}.json.gz`;
      await inOrder(id, () => replaceFile(join(folder(id), 'versions', file), bytes, true));
      return { file, at, hash, by, ...(note && { note }), bytes: bytes.length, assets };
    },
    /** Deletes files that no kept version uses. New costumes and sounds get an hour to become part of one. */
    tidy(id, versions, alsoAssets = []) {
      const files = new Set(versions.map((version) => version.file));
      const assets = new Set([...versions.flatMap((version) => version.assets || []), ...alsoAssets]);
      return inOrder(id, async () => {
        for (const name of await readdir(join(folder(id), 'versions'))) if (!files.has(name)) await rm(join(folder(id), 'versions', name), { force: true });
        for (const name of await readdir(join(folder(id), 'assets'))) {
          const path = join(folder(id), 'assets', name);
          if (!assets.has(name) && Date.now() - (await stat(path)).mtimeMs > HOUR) await rm(path, { force: true });
        }
      });
    },

    hasAsset: (id, name) => existsSync(join(folder(id), 'assets', name)),
    assetPath: (id, name) => { if (!isAssetName(name)) throw new Error('Invalid file name.'); return join(folder(id), 'assets', name); },
    async writeAsset(id, name, bytes) {
      const path = storage.assetPath(id, name);
      if (!existsSync(path)) await inOrder(id, () => replaceFile(path, bytes));
    },
    /** @returns {number} bytes of all costumes and sounds */
    assetBytes: (id) => readdirSync(join(folder(id), 'assets')).reduce((sum, name) => sum + statSync(join(folder(id), 'assets', name)).size, 0),

    /** The files that go onto the board (see data-files.js). */
    async copyFiles(from, to) {
      if (existsSync(join(folder(from), 'files'))) await cp(join(folder(from), 'files'), join(folder(to), 'files'), { recursive: true });
    },

    /** Copies one version, the edits after it and the files it needs. */
    async copy(from, to, { files, assets }) {
      await storage.settle(from);
      for (const name of files) await copyFile(join(folder(from), 'versions', name), join(folder(to), 'versions', name));
      // Pictures and sounds never change, so the copy can point to the same bytes on disk.
      for (const name of assets) {
        const [source, target] = [join(folder(from), 'assets', name), join(folder(to), 'assets', name)];
        await link(source, target).catch(() => copyFile(source, target));
      }
      for (const name of ['journal.jsonl', 'sketch.ino']) if (existsSync(join(folder(from), name))) await copyFile(join(folder(from), name), join(folder(to), name));
    },
    async remove(id) {
      journals.delete(id);
      await inOrder(id, () => rm(folder(id), { recursive: true, force: true }));
    },
    settle: async (id) => { await journals.get(id)?.done; await queues.get(id); },
    async flush() { await Promise.allSettled([...journals.values()].map((entry) => entry.done)); await Promise.allSettled([...queues.values()]); }
  };
  return storage;
}

/** Moves projects saved by version 1, which kept every file in one folder. The old files stay in "old-format". */
export async function moveOldProjects(dataDirectory, storage, { unzip, log = console }) {
  const names = readdirSync(dataDirectory).filter((name) => ID.test(name.slice(0, -5)) && name.endsWith('.json'));
  if (names.length) log.log(`Moving ${names.length} project${names.length === 1 ? '' : 's'} to the new folder layout.`);
  const archive = join(dataDirectory, 'old-format');
  for (const name of names) {
    const id = name.slice(0, -5);
    const files = readdirSync(dataDirectory).filter((file) => file === name || file.startsWith(`${id}.`) || file.startsWith(`${id}-`));
    try {
      const old = JSON.parse(readFileSync(join(dataDirectory, name), 'utf8'));
      const read = (file) => { try { return readFileSync(join(dataDirectory, file), 'utf8'); } catch { return ''; } };
      const draft = JSON.parse(read(`${id}.draft.json`) || 'null');
      const revision = old.projectRevision || randomUUID();
      const meta = {
        id, kind: 'scratch', name: old.name || 'Scratch project', ownerId: old.ownerId, memberIds: old.memberIds, memberRoles: old.memberRoles || {},
        invitations: old.invitations || [], inviteHash: old.inviteHash || null, inviteExpiresAt: old.inviteExpiresAt || null,
        createdAt: old.createdAt || Date.now(), updatedAt: old.updatedAt || Date.now(), preview: [], revision, sequence: 0, versions: []
      };
      await storage.create(id);
      let project = draft?.projectRevision === old.projectRevision ? draft.project : null;
      if (old.sb3Revision && existsSync(join(dataDirectory, `${id}-${old.sb3Revision}.sb3`))) {
        const content = unzip(new Uint8Array(readFileSync(join(dataDirectory, `${id}-${old.sb3Revision}.sb3`))));
        project ||= JSON.parse(Buffer.from(content['project.json']).toString('utf8'));
        for (const [file, bytes] of Object.entries(content)) if (isAssetName(file)) await storage.writeAsset(id, file, bytes);
      }
      if (project) {
        for (const target of project.targets) writeOutBlocks(target, (blockId, input, covered) => `${blockId}.${input}${covered ? '.under' : ''}`);
        // Edits that were not part of a saved draft yet. They name sprites by position.
        for (const line of read(`${id}.draft-events.jsonl`).split('\n').filter(Boolean)) {
          try {
            const { sequence, projectRevision, kind, targetIndex, targetName, event, extensionURL } = JSON.parse(line);
            const target = project.targets.find((other) => !other.isStage && other.name === targetName) || project.targets[targetIndex];
            if (projectRevision === old.projectRevision && sequence > (draft?.sequence || 0) && kind !== 'target' && target) applyOperation(project, { key: keyOf(target), event, extensionURL });
          } catch { /* half a line, or an edit that does not fit */ }
        }
        meta.versions = [await storage.addVersion(id, JSON.stringify({ data: project }), { by: old.ownerId, assets: assetsOf(project.targets) })];
      }
      await storage.writeMeta(id, meta);
      if (old.messages?.length) await storage.writeChat(id, old.messages);
      mkdirSync(archive, { recursive: true });
      for (const file of files) renameSync(join(dataDirectory, file), join(archive, file));
    } catch (error) {
      log.error(`Project ${id} could not be moved and was left as it is:`, error);
      rmSync(join(dataDirectory, 'projects', id), { recursive: true, force: true });
    }
  }
  const submissions = readdirSync(dataDirectory).filter((name) => /^submission-.*\.(sb3|zip)$/.test(name));
  mkdirSync(join(dataDirectory, 'submissions'), { recursive: true });
  for (const name of submissions) renameSync(join(dataDirectory, name), join(dataDirectory, 'submissions', name.slice('submission-'.length)));
}
