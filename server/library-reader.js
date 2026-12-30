// Reads the headers of an Arduino library and lists what a program can do with it, so that the editor can make blocks from it.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { withoutComments } from './sketch-check.js';

const MAX_HEADER = 400_000;
const MAX_METHODS = 40;
const MAX_CLASSES = 200;
const NUMBERS = /^(?:(?:unsigned|signed)(?: (?:char|short|int|long|long long))?|char|short|int|long|long long|float|double|byte|word|size_t|pin_size_t|(?:u?int|uint)(?:_fast|_least)?\d+_t|gpio_num_t)$/;
const WORDS = /^(?:String|char \*|char\[\])$/;
const IGNORED_METHODS = new Set(['operator', 'if', 'while', 'for', 'switch', 'return', 'sizeof']);

export function readProperties(folder) {
  try {
    return Object.fromEntries(readFileSync(join(folder, 'library.properties'), 'utf8').split(/\r?\n/).map((line) => /^\s*([\w.]+)\s*=\s*(.*?)\s*$/.exec(line)).filter(Boolean).map(([, key, value]) => [key, value]));
  } catch { return {}; }
}

/** The declarations alone. Runs of spaces are shortened, because people can upload anything as a library. */
const clean = (source) => (withoutComments(source.replace(/\r/g, '')) || '').split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter((line) => line && line[0] !== '#').join('\n');

/** Position just after the bracket that closes the one at `start`. */
function closing(text, start) {
  const pairs = { '{': '}', '(': ')', '<': '>' };
  const [open, close] = [text[start], pairs[text[start]]];
  for (let i = start, depth = 0; i < text.length; i += 1) {
    if (text[i] === open) depth += 1;
    else if (text[i] === close && (depth -= 1) === 0) return i + 1;
  }
  return -1;
}

function splitArguments(text) {
  const parts = [];
  let depth = 0;
  let part = '';
  for (const char of text) {
    if ('(<{['.includes(char)) depth += 1;
    if (')>}]'.includes(char)) depth -= 1;
    if (char === ',' && depth === 0) { parts.push(part); part = ''; } else part += char;
  }
  return [...parts, part].map((item) => item.trim()).filter((item) => item && item !== 'void');
}

/** What kind of input fits a C++ type. */
function kindOf(type, enums) {
  const plain = type.replace(/\b(?:const|volatile|static|virtual|inline|constexpr|explicit|extern|struct|enum)\b/g, ' ').replace(/&/g, ' ').replace(/\s*\*/g, ' *').replace(/\s+/g, ' ').trim();
  if (/^bool(?:ean)?$/.test(plain)) return 'bool';
  if (NUMBERS.test(plain)) return 'number';
  if (WORDS.test(plain)) return 'text';
  if (enums.has(plain)) return 'choice';
  return null;
}

function readArguments(text, enums) {
  const args = [];
  for (const item of splitArguments(text)) {
    const [, declaration, , initial] = /^([^=]*)(=\s*(.*))?$/s.exec(item) || [];
    if (!declaration || item === '...') return null;
    const [, type, name, array] = /^(.*?[\s*&])\s*(\w+)\s*(\[\s*\d*\s*\])?$/s.exec(declaration.trim()) || [null, declaration.trim(), '', ''];
    const wanted = type.replace(/\bconst\b/g, ' ').trim();
    const bus = { TwoWire: 'Wire', SPIClass: 'SPI' }[/^(\w+)\s*[&*]$/.exec(wanted)?.[1]];
    const pointer = wanted.endsWith('*');
    if (!array && initial === undefined && /^[A-Z]\w*\s*[&*]$/.test(wanted) && !kindOf(type, enums)) {
      // Something that is passed along, such as the I2C bus or another object in the program.
      const own = /^\w+/.exec(wanted)[0];
      args.push({ name: name.replace(/^_+/, '') || own, kind: bus ? 'fixed' : 'object', value: `${pointer ? '&' : ''}${bus || own[0].toLowerCase() + own.slice(1)}` });
      continue;
    }
    const reference = /&/.test(type) && !/\bconst\b/.test(type);
    const letters = /\*/.test(type) && !/\bconst\b/.test(type); // a buffer that the library fills
    const kind = array || reference || letters ? null : kindOf(type, enums);
    if (!kind) return initial === undefined ? null : args; // it can be left out, together with everything after it
    args.push({ name: name.replace(/^_+/, '') || `value${args.length + 1}`, kind, ...(kind === 'text' && /char/.test(type) && { chars: true }), ...(kind === 'choice' && { options: enums.get(type.replace(/\bconst\b|&/g, '').trim())?.slice(0, 40) || [] }), ...(initial !== undefined && initial.length < 40 && { value: initial.trim() }) });
  }
  return args;
}

/** Walks through the public part of a class. */
function readClass(name, text, enums) {
  const found = { constructors: [], methods: [] };
  let visible = false;
  let statement = '';
  const finish = () => {
    const line = statement.replace(/\s+/g, ' ').trim();
    statement = '';
    if (!visible || !line || /^(?:friend|using|typedef|enum|struct|class|template|union)\b|\boperator\b|=\s*delete/.test(line)) return;
    const open = line.indexOf('(');
    if (open < 0) return;
    const end = closing(line, open);
    const head = /^(.*?)([~\w]+)$/.exec(line.slice(0, open).trim());
    if (end < 0 || !head) return;
    const [, before, method] = head;
    if (method.startsWith('~') || method.startsWith('_')) return;
    const args = readArguments(line.slice(open + 1, end - 1), enums);
    if (!args || args.length > 8) return;
    if (method === name) found.constructors.push({ args });
    else if (before.trim() && !IGNORED_METHODS.has(method)) {
      const nothing = /\bvoid\b(?!\s*\*)/.test(before);
      const returns = nothing ? null : kindOf(before, enums);
      // The result is of a kind that blocks cannot hold, so calling it would do nothing.
      if (!nothing && !returns && !args.length) return;
      found.methods.push({ name: method, args, returns: returns === 'choice' ? 'number' : returns, ...(returns === 'text' && /char/.test(before) && { chars: true }) });
    }
  };
  for (let i = 0; i < text.length; i += 1) {
    const label = /^(public|private|protected)\s*:(?!:)/.exec(text.slice(i, i + 24));
    if (label && !/\w/.test(text[i - 1] || ' ')) { statement = ''; visible = label[1] === 'public'; i += label[0].length - 1; continue; }
    if (text[i] === '{') {
      const end = closing(text, i);
      if (end < 0) break;
      // "Name(int a) : pin(a) { … }" has its body right here.
      statement = statement.replace(/\)\s*:\s*\w.*$/s, ')');
      finish();
      i = end - 1;
    } else if (text[i] === ';') finish();
    else statement += text[i];
  }
  return found;
}

function headersOf(folder) {
  const source = existsSync(join(folder, 'src')) ? join(folder, 'src') : folder;
  let total = 0;
  return readdirSync(source).filter((name) => /\.(h|hpp)$/i.test(name)).map((name) => ({ name, path: join(source, name) }))
    .filter(({ path }) => { const { size } = statSync(path); return size < MAX_HEADER && (total += size) < 4 * MAX_HEADER; });
}

/** The functions that the library's own keywords.txt mentions, in that order. */
function keywords(folder) {
  let text = '';
  try { text = readFileSync(join(folder, 'keywords.txt'), 'utf8'); } catch { /* not every library has one */ }
  const rows = text.split(/\r?\n/).map((line) => line.split(/\t+|\s{2,}|\s+(?=KEYWORD)/)).filter((row) => row.length >= 2);
  return { classes: rows.filter((row) => row[1].trim() === 'KEYWORD1').map((row) => row[0].trim()), methods: rows.filter((row) => row[1].trim() === 'KEYWORD2').map((row) => row[0].trim()) };
}

/** The inputs worth showing: all that are needed, and optional ones while the block stays short. */
const shown = (args) => args.filter((arg, i) => arg.value === undefined || ['fixed', 'object'].includes(arg.kind) || i < 2);

/** Of several versions of a function, the one with the most inputs that still fits on a block. */
function best(list) {
  const small = list.filter(({ args }) => args.length <= 4);
  return (small.length ? small : list).reduce((a, b) => ((small.length ? b.args.length > a.args.length : b.args.length < a.args.length) ? b : a));
}

/** @returns {{name: string, version: string, about: string, website: string, headers: string[], classes: object[], examples: string[]}} */
export function describeLibrary(folder) {
  const properties = readProperties(folder);
  const files = headersOf(folder);
  const texts = files.map((file) => ({ ...file, text: clean(readFileSync(file.path, 'utf8')) }));
  const all = texts.map(({ text }) => text).join('\n');
  const listed = (properties.includes || '').split(',').map((name) => name.trim()).filter((name) => files.some((file) => file.name === name));
  const main = files.find(({ name }) => name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]/g, '') === (properties.name || folder.split('/').at(-1)).toLowerCase().replace(/[^a-z0-9]/g, ''));
  const headers = listed.length ? listed : main ? [main.name] : files.slice(0, 1).map(({ name }) => name);

  const enums = new Map();
  for (const [, before, inside, after] of all.matchAll(/\benum\s*(?:class\s+)?(\w*)(?:\s*:\s*\w+)?\s*\{([^{}]*)\}\s*(\w*)/g)) {
    const names = inside.split(',').map((item) => item.split('=')[0].trim()).filter((item) => /^\w+$/.test(item));
    for (const name of [before, after]) if (name && names.length) enums.set(name, names);
  }

  const raw = new Map();
  let tried = 0;
  for (const { name: file, text } of texts) {
    for (const match of text.matchAll(/\bclass\s+(?:[A-Z_]{3,}\s+)?(\w+)\s*(?:final\s*)?(?::\s*([^{;]{1,400}))?\{/g)) {
      if ((tried += 1) > MAX_CLASSES) break;
      const start = match.index + match[0].length - 1;
      const end = closing(text, start);
      if (end < 0 || raw.has(match[1]) || /\btemplate\s*<[^;{}]*$/.test(text.slice(Math.max(0, match.index - 200), match.index))) continue;
      raw.set(match[1], { name: match[1], file, parents: [...(match[2] || '').matchAll(/\bpublic\s+(\w+)/g)].map(([, name]) => name), ...readClass(match[1], text.slice(start + 1, end - 1), enums) });
    }
  }
  const known = keywords(folder);
  const classes = [];
  for (const entry of raw.values()) {
    const methods = [...entry.methods];
    const seen = new Set([entry.name]);
    const inherit = (names) => {
      for (const name of names) {
        if (seen.has(name)) continue;
        seen.add(name);
        if (name === 'Print' || name === 'Stream') methods.push({ name: 'print', args: [{ name: 'text', kind: 'text' }], returns: null }, { name: 'println', args: [{ name: 'text', kind: 'text' }], returns: null });
        const parent = raw.get(name);
        if (parent) { methods.push(...parent.methods.filter((method) => !entry.methods.some((own) => own.name === method.name))); inherit(parent.parents); }
      }
    };
    inherit(entry.parents);
    const byName = Map.groupBy(methods, (method) => method.name);
    let names = [...byName.keys()];
    const documented = known.methods.filter((name) => byName.has(name));
    if (documented.length >= 3) names = documented;
    const objects = [...all.matchAll(new RegExp(`\\bextern\\s+${entry.name}\\s+(\\w+)\\s*;`, 'g'))].map(([, name]) => name);
    if (!names.length) continue;
    classes.push({
      name: entry.name, objects,
      constructors: entry.constructors.length ? [...new Map(entry.constructors.map(({ args }) => shown(args)).filter((args) => args.length <= 6).sort((a, b) => a.length - b.length).map((args) => [args.length, args])).values()].slice(0, 3) : [[]],
      // Without a usable constructor and without a ready-made object there is no way to use it from a block.
      usable: objects.length > 0 || entry.constructors.length > 0 || !new RegExp(`\\b${entry.name}\\s*\\(`).test(texts.find(({ name }) => name === entry.file).text),
      methods: [...new Set(names)].slice(0, MAX_METHODS).map((name) => ({ name, ...((method) => ({ args: shown(method.args), returns: method.returns, chars: method.chars }))(best(byName.get(name))) }))
    });
  }
  const rank = (entry) => (known.classes.includes(entry.name) ? 0 : 1) + (entry.objects.length ? -0.5 : 0) + (headers.includes(raw.get(entry.name).file) ? 0 : 0.5);
  let examples = [];
  try { examples = readdirSync(join(folder, 'examples'), { recursive: true }).filter((name) => /\.ino$/.test(name)).map((name) => name.split(/[\\/]/).at(-1).slice(0, -4)).slice(0, 40); } catch { /* none */ }
  return {
    name: properties.name || folder.split('/').at(-1), version: properties.version === '0.0.0' ? '' : properties.version || '', about: properties.sentence === '-' ? '' : properties.sentence || '', website: /^https?:\/\//.test(properties.url || '') ? properties.url : '',
    headers, examples, classes: classes.filter(({ usable }) => usable).sort((a, b) => rank(a) - rank(b)).slice(0, 6).map(({ usable, ...entry }) => entry)
  };
}
