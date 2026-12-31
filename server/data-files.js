// Keeps the files of an Arduino project. The list is part of project.json; the contents are in files/<sha256>,
// so they travel to other servers with the project and never change once written.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cleanPath, DATA_LIMITS, dataProblem, FILE_SYSTEMS } from '../shared/data-files.js';
import { fail } from './http.js';

export function createDataFiles({ storage }) {
  const folder = (room) => join(storage.folder(room.id), 'files');
  const list = (room) => room.dataFiles || [];
  const typeOf = (room) => room.filesystem || 'littlefs';
  const find = (room, path) => list(room).find((file) => file.path === path) || fail(404, 'That file is not in this project.');
  const source = (room, file) => join(folder(room), file.hash);

  function change(room, files) {
    const problem = dataProblem(files, typeOf(room));
    if (problem) fail(409, problem);
    room.dataFiles = files.sort((a, b) => a.path.localeCompare(b.path));
    room.updatedAt = Date.now();
  }

  return {
    show: (room) => ({ files: list(room).map(({ path, size }) => ({ path, size })), filesystem: typeOf(room) }),
    async write(room, name, bytes) {
      const path = cleanPath(name) || fail(400, 'Use letters, digits, spaces, . - _ and / in file names.');
      if (bytes.length > DATA_LIMITS.fileBytes) fail(413, 'A file can be 4 MB at most.');
      const hash = createHash('sha256').update(bytes).digest('hex');
      const entry = { path, size: bytes.length, hash };
      const next = () => [...list(room).filter((file) => file.path !== path), entry];
      const problem = dataProblem(next(), typeOf(room));
      if (problem) fail(409, problem);
      await mkdir(folder(room), { recursive: true });
      if (!existsSync(source(room, entry))) {
        const temporary = `${source(room, entry)}.${randomUUID()}.tmp`;
        await writeFile(temporary, bytes, { mode: 0o600 });
        await rename(temporary, source(room, entry));
      }
      // Built again after the wait, so that files saved at the same moment are all kept.
      change(room, next());
    },
    rename(room, from, to) {
      const file = find(room, from);
      const path = cleanPath(to) || fail(400, 'Use letters, digits, spaces, . - _ and / in file names.');
      if (path !== from && list(room).some((other) => other.path === path)) fail(409, 'A file with that name exists already.');
      change(room, list(room).map((other) => (other === file ? { ...file, path } : other)));
    },
    remove(room, path) {
      const file = find(room, path);
      change(room, list(room).filter((other) => other !== file));
    },
    setType(room, type) {
      if (!FILE_SYSTEMS.includes(type)) fail(400, 'Choose LittleFS, SPIFFS or none.');
      const problem = dataProblem(list(room), type);
      if (problem) fail(409, problem);
      room.filesystem = type;
    },
    path: (room, name) => source(room, find(room, name)),
    /** What the compiler needs, or null when nothing goes onto the board's file system. */
    forCompile(room) {
      if (typeOf(room) === 'none' || !list(room).length) return null;
      return { type: typeOf(room), files: list(room).map((file) => ({ path: file.path, source: source(room, file) })), stamp: JSON.stringify([typeOf(room), list(room)]) };
    }
  };
}
