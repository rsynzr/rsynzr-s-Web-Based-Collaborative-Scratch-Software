// Draws one block for the guide, in the shape and colour the editor gives it. Read from the editor's own source.
const N = 'c2 0 3 1 4 2l4 4c1 1 2 2 4 2h12c2 0 3-1 4-2l4-4c1-1 2-2 4-2';
const R = 'c-2 0-3 1-4 2l-4 4c-1 1-2 2-4 2h-12c-2 0-3-1-4-2l-4-4c-1-1-2-2-4-2';
const key = (text) => text.replace(/\\n|%\w+|\([^)]*\)|\[[^\]]*\]|…|\.\.\./g, ' ').toLowerCase().replace(/[^a-z0-9]/g, '');
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function readBlocks(source) {
  const colours = [];
  const shapes = new Map();
  for (const line of source.split('\n')) {
    const category = /^category\('\w+', '([^']+)', '(#\w{6})'/.exec(line);
    if (category) colours.push([category[1].toLowerCase(), category[2]]);
    const found = /block\('\w+', '((?:[^'\\]|\\.)*)', \{.*?\}, '(\w+)'/.exec(line);
    if (found) shapes.set(key(found[1]), found[1].includes('%DO') ? (found[2] === 'end' ? 'cend' : 'c') : found[2]);
  }
  return { colours, shapes };
}

export const colourFor = ({ colours }, heading) => colours.find(([name]) => heading.toLowerCase().startsWith(name.replace(/s$/, '')))?.[1];

export function shapeFor({ shapes }, text) {
  const known = shapes.get(key(text));
  if (known) return { do: 'stack', hat: 'hat', end: 'end', c: 'c', cend: 'cend', Boolean: 'boolean' }[known] || 'round';
  // Blocks built by a helper or a library are not in the list: go by how they read.
  if (/^when /i.test(text)) return 'hat';
  return /\?$/.test(text) ? 'boolean' : 'stack';
}

export function drawBlock(text, shape, colour) {
  const label = escape(text.replace(/["`*\\]/g, ''));
  const w = Math.max(96, Math.round(text.length * 7) + 36);
  const top = `M1 5a4 4 0 0 1 4-4h8${N}H${w - 3}a4 4 0 0 1 4 4`;
  const foot = (y, bump) => `a4 4 0 0 1-4 4${bump ? `H49${R}` : ''}H5a4 4 0 0 1-4-4z`;
  let d, h = 50, y = 26;
  if (shape === 'round') { d = `M17 1H${w - 15}a16 16 0 0 1 0 32H17a16 16 0 0 1 0-32z`; h = 34; y = 21; }
  else if (shape === 'boolean') { d = `M17 1H${w - 15}l16 16-16 16H17L1 17z`; h = 34; y = 21; }
  else if (shape === 'hat') { d = `M1 21c25-22 71-22 96 0H${w - 3}a4 4 0 0 1 4 4v28${foot(0, true)}`; h = 66; y = 42; }
  else if (shape === 'c' || shape === 'cend') { d = `${top}v24a4 4 0 0 1-4 4H65${R}H21a4 4 0 0 0-4 4v16a4 4 0 0 0 4 4H${w - 3}a4 4 0 0 1 4 4v12${foot(0, shape === 'c')}`; h = 82; }
  else d = `${top}v32${foot(0, shape !== 'end')}`;
  return `<svg class="doc-block" width="${w + 4}" height="${h}" viewBox="0 0 ${w + 4} ${h}" role="img" aria-label="${label}"><path d="${d}" fill="${colour}" stroke="#0004"/><text x="18" y="${y}" fill="#fff">${label}</text></svg>`;
}
