// Shows docs/GUIDE.md, our own trusted file, as a page.
import './style.css';
import { el } from './lib/ui.js';
import source from './arduino/blocks.js?raw';
import { readBlocks, colourFor, shapeFor, drawBlock } from './lib/doc-blocks.js';
const files = import.meta.glob(['../*.md', '../docs/*.md'], { query: '?raw', import: 'default', });
const names = Object.keys(files).sort();
const asked = new URLSearchParams(location.search).get('doc');
const current = names.includes(asked) ? asked : '../docs/GUIDE.md';
files[current]().then((text) => {
const guide = text.replace(/\r/g, '').replace(/^(#+ .*)$/gm, '\n$1\n');
const known = readBlocks(source);
let colour = '#3584E4';
const inline = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:[^)\s"<>]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/\[([^\]]+)\]\(([\w-]+\.md)\)/g, (all, label, file) => { const name = names.find((n) => n.endsWith(`/${file}`)); return name ? `<a href="?doc=${encodeURIComponent(name)}">${label}</a>` : label; })
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const cells = (line) => line.split('|').slice(1, -1).map((cell) => cell.trim());

document.querySelector('#guide').innerHTML = guide.split(/```/).map((part, index) => {
  if (index % 2) return `<pre>${part.replace(/^\w*\n/, '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
  return part.trim().split(/\n\n+/).map((block) => {
    const lines = block.split('\n');
    const heading = /^(#+) (.*)/.exec(block);
    if (heading) colour = colourFor(known, heading[2]) || colour;
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (block.startsWith('|')) {
      const art = /^\|\s*Blok\s*\|/i.test(block);
      const [first, ...rest] = lines.filter((line) => !/^\|[-| :]+\|$/.test(line));
      return `<div class="table"><table><thead><tr>${cells(first).map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rest.map((line) => `<tr>${cells(line).map((cell, i) => `<td>${art && !i ? drawBlock(cell, shapeFor(known, cell), colour) : inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    }
    const list = /^(-|\d+\.) /.exec(block);
    if (list) {
      const tag = list[1] === '-' ? 'ul' : 'ol';
      return `<${tag}>${lines.map((line) => `<li>${inline(line.replace(/^(-|\d+\.) /, ''))}</li>`).join('')}</${tag}>`;
    }
    return `<p>${inline(block)}</p>`;
  }).join('');
}).join('');

const headings = [...document.querySelectorAll('#guide h2')];
headings.forEach((heading) => { heading.id = heading.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); });
document.querySelector('#guide-nav').append(el('div', { class: 'guide-files' }, ...names.map((name) => el('a', { 'aria-current': name === current ? 'page' : null, href: `?doc=${encodeURIComponent(name)}`, text: name.split('/').slice(name.includes('/docs/') ? -2 : -1).join('/') }))), ...headings.map((heading) => el('a', { href: `#${heading.id}`, text: heading.textContent })));
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
});

// Visitors who are not logged in see only the Guide link.
const appLinks = [...document.querySelectorAll('.site-header nav a:not([aria-current])')];
appLinks.forEach((link) => { link.hidden = true; });
document.querySelector('.site-header nav').style.marginLeft = 'auto';
fetch('/api/auth/me').then((res) => (res.ok ? res.json() : null)).then((me) => { if (me?.user) appLinks.forEach((link) => { link.hidden = false; }); }).catch(() => {});
