// Builds the image of the board's file system, and finds where on the flash chip it belongs.
import { execFile } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';

const bytes = (text) => {
  const match = /^(0x[0-9a-f]+|\d+)\s*([KM]?)$/i.exec((text || '').trim());
  return match ? Number(match[1]) * ({ K: 1024, M: 1024 * 1024 }[match[2].toUpperCase()] || 1) : NaN;
};

/** ESP32: the data partition in partitions.csv. */
export function readPartitions(csv) {
  for (const line of csv.split('\n')) {
    const [, type, subtype, offset, size] = line.split('#')[0].split(',').map((part) => part?.trim());
    if (type === 'data' && ['spiffs', 'littlefs', '0x82', '0x83'].includes(subtype) && bytes(offset) > 0 && bytes(size) > 0) return { address: bytes(offset), size: bytes(size), block: 4096, page: 256 };
  }
  return null;
}

/** ESP8266: the _FS_ symbols of the linker script of the chosen flash layout. */
export function readLinkerScript(text) {
  const get = (name) => Number(new RegExp(`_FS_${name}\\s*=\\s*(0x[0-9a-fA-F]+|\\d+)`).exec(text)?.[1]);
  const [start, end, page, block] = ['start', 'end', 'page', 'block'].map(get);
  return end > start ? { address: start - 0x40200000, size: end - start, page, block } : null;
}

/** "key=value" lines of `arduino-cli compile --show-properties=expanded`. */
export const readProperties = (text) => Object.fromEntries(text.split('\n').filter((line) => line.includes('=')).map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).trim()]));

/** One image for address 0: the program, empty flash, then the files. */
export function combine(firmware, image, address) {
  if (firmware.length > address) return null;
  const all = Buffer.alloc(address + image.length, 0xff);
  firmware.copy(all, 0);
  image.copy(all, address);
  return all;
}

export async function buildImage({ family, type, files, folder, properties }) {
  let place;
  if (family === 'esp32') place = readPartitions(readFileSync(join(folder, 'build', 'partitions.csv'), 'utf8'));
  else place = readLinkerScript(readFileSync(join(properties['runtime.platform.path'], 'tools', 'sdk', 'ld', properties['build.flash_ld']), 'utf8'));
  if (!place) throw new Error('This board setting leaves no room for files. Choose another Partition Scheme or Flash Size in Board settings.');
  const tool = type === 'spiffs' ? 'mkspiffs' : 'mklittlefs';
  const path = properties[`runtime.tools.${tool}.path`];
  if (!path) throw new Error(`The board package on this server has no ${tool} tool.`);
  const data = join(folder, 'data');
  rmSync(data, { recursive: true, force: true });
  mkdirSync(data, { recursive: true });
  for (const file of files) {
    mkdirSync(dirname(join(data, file.path)), { recursive: true });
    copyFileSync(file.source, join(data, file.path));
  }
  const output = join(folder, 'out', `${type}.bin`);
  await new Promise((done, reject) => {
    execFile(join(path, tool), ['-c', data, '-b', String(place.block), '-p', String(place.page), '-s', String(place.size), output], { timeout: 60_000 }, (error) => (
      error ? reject(new Error(`The files do not fit: there is room for ${Math.floor(place.size / 1024)} KB.`)) : done()));
  });
  return { name: `${type}.bin`, bytes: readFileSync(output), address: place.address, size: place.size };
}
