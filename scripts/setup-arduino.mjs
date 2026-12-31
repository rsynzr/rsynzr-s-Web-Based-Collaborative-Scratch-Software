// Installs arduino-cli, the board packages and the libraries that the blocks use.
//   npm run arduino:setup                          Uno, Nano, Mega, Leonardo, every ESP8266 and every ESP32
//   npm run arduino:setup -- --boards=avr,rp2040   choose which; the names are in CORES in shared/boards.js
//   npm run arduino:setup -- --boards=all          every board in the list, about 17 GB
//   npm run arduino:setup -- --library="Name"      one more library from the Arduino list
// Running it again updates what is there. More boards and libraries can also be added on the website.
import 'dotenv/config';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, statfsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORES, DEFAULT_CORES, LIBRARIES } from '../shared/boards.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const home = resolve(process.env.ARDUINO_DIR || join(process.env.DATA_DIR || join(root, 'data'), 'arduino'));
const option = (name) => process.argv.filter((arg) => arg.startsWith(`--${name}=`)).map((arg) => arg.slice(name.length + 3));
const extra = option('library');
const names = Object.values(CORES).map((core) => core.short);
const wanted = (option('boards')[0] || process.env.ARDUINO_BOARDS || DEFAULT_CORES.join()).split(',').map((name) => name.trim()).filter(Boolean);
const unknown = wanted.filter((name) => name !== 'all' && !names.includes(name));
if (unknown.length) throw new Error(`Unknown boards: ${unknown.join(', ')}. Choose from: all, ${names.join(', ')}.`);
const cores = Object.entries(CORES).filter(([, core]) => wanted.includes('all') || wanted.includes(core.short));
const config = join(home, 'arduino-cli.yaml');
let cli = process.env.ARDUINO_CLI || join(home, 'bin', 'arduino-cli');
const problems = [];

const freeMegabytes = () => { const disk = statfsSync(home); return Math.floor(disk.bavail * disk.bsize / 1024 / 1024); };
function run(...args) {
  const result = spawnSync(cli, ['--config-file', config, ...args], { stdio: 'inherit', env: { ...process.env, HOME: home } });
  return result.status === 0;
}

async function download() {
  const build = { 'linux-x64': 'Linux_64bit', 'linux-arm64': 'Linux_ARM64', 'linux-arm': 'Linux_ARMv7', 'darwin-x64': 'macOS_64bit', 'darwin-arm64': 'macOS_ARM64' }[`${process.platform}-${process.arch}`];
  if (!build) throw new Error(`Install arduino-cli yourself on ${process.platform} and set ARDUINO_CLI to its path.`);
  const url = `https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_${build}.tar.gz`;
  console.log(`Downloading ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed with status ${response.status}.`);
  const archive = join(home, 'arduino-cli.tar.gz');
  writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
  mkdirSync(join(home, 'bin'), { recursive: true });
  const unpacked = spawnSync('tar', ['-xzf', archive, '-C', join(home, 'bin'), 'arduino-cli'], { stdio: 'inherit' });
  if (unpacked.status !== 0) throw new Error('Could not unpack arduino-cli.');
  chmodSync(cli, 0o755);
}

mkdirSync(home, { recursive: true });
if (!existsSync(cli)) await download();
// JSON is valid YAML, so no extra package is needed to write the settings.
writeFileSync(config, JSON.stringify({
  board_manager: { additional_urls: Object.values(CORES).map((core) => core.url).filter(Boolean) },
  directories: { data: join(home, 'packages'), downloads: join(home, 'downloads'), user: join(home, 'sketchbook') },
  updater: { enable_notification: false }, metrics: { enabled: false }, output: { no_color: true }
}, null, 2));

if (!run('core', 'update-index')) problems.push('The list of boards could not be fully updated.');
if (!extra.length) {
  for (const [id, core] of cores) {
    if (freeMegabytes() < core.megabytes + 1500) {
      problems.push(`${core.label} was skipped: it needs about ${core.megabytes} MB and only ${freeMegabytes()} MB is free.`);
      continue;
    }
    console.log(`\nInstalling ${core.label}`);
    if (!run('core', 'install', id)) problems.push(`${core.label} could not be installed.`);
  }
  if (cores.some(([, core]) => core.short.startsWith('esp')) && spawnSync('python3', ['--version']).status !== 0) {
    problems.push('ESP boards need python3 on this server. Install it, for example with: apt install python3');
  }
}
run('lib', 'update-index');
for (const library of extra.length ? extra : LIBRARIES) {
  console.log(`\nInstalling library ${library}`);
  if (!run('lib', 'install', library)) problems.push(`Library "${library}" could not be installed.`);
}
run('cache', 'clean');
console.log(problems.length ? `\nFinished with notes:\n- ${problems.join('\n- ')}` : '\nFinished. The Arduino compiler is ready.');
process.exitCode = run('core', 'list') ? 0 : 1;
