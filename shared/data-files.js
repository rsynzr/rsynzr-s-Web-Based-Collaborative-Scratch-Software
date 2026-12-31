// The files of a project that go onto the board's own file system (LittleFS or SPIFFS), for server and browser.
export const DATA_LIMITS = { files: 100, fileBytes: 4 * 1024 * 1024, totalBytes: 12 * 1024 * 1024, path: 100 };
export const FILE_SYSTEMS = ['littlefs', 'spiffs', 'none'];
const PART = /^(?!\.)[\w .()+-]*[\w)+-]$/;

/** "www/index.html". Returns '' when the name cannot be used. */
export function cleanPath(value) {
  if (typeof value !== 'string') return '';
  const path = value.replaceAll('\\', '/').replace(/^\/+/, '');
  return path.length <= DATA_LIMITS.path && path.split('/').every((part) => PART.test(part)) ? path : '';
}

/** @returns {string} why this list of files cannot go into this file system, or an empty string */
export function dataProblem(files, type) {
  if (files.length > DATA_LIMITS.files) return `A project can have at most ${DATA_LIMITS.files} files.`;
  if (files.reduce((sum, file) => sum + file.size, 0) > DATA_LIMITS.totalBytes) return 'Together the files are too large (12 MB at most).';
  const names = files.map((file) => file.path.toLowerCase());
  if (names.some((name, i) => names.indexOf(name) !== i || names.some((other) => other.startsWith(`${name}/`)))) return 'Two files would have the same name.';
  // SPIFFS stores "/" plus the path in 32 bytes, with a closing zero.
  const long = type === 'spiffs' && files.find((file) => file.path.length > 30);
  return long ? `“${long.path}” is too long for SPIFFS (30 characters at most). Rename it or use LittleFS.` : '';
}
