// The editor code is written for the browser bundler. Tests that need Blockly are bundled the same way before Node runs them.
import { build } from 'esbuild';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const files = process.argv.slice(2);
const outdir = '.test-build'; // inside the project, so external packages resolve
await build({
  entryPoints: files, outdir, entryNames: '[name]', bundle: true, platform: 'neutral', external: ['node:*', 'ws', 'avr8js', 'jsdom'], format: 'esm', outExtension: { '.js': '.mjs' },
  conditions: ['import'], mainFields: ['module', 'main'], logLevel: 'error'
});
const outputs = files.map((file) => join(outdir, basename(file).replace(/\.m?js$/, '.mjs')));
const testing = files.every((file) => file.includes('.test.'));
process.exit(spawnSync(process.execPath, [...(testing ? ['--test'] : []), ...outputs], { stdio: 'inherit', env: process.env }).status ?? 1);
