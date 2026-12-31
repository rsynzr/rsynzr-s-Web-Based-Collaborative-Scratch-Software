// Shows docs/GUIDE.md, our own trusted file, as a page.
import './style.css';
import { el } from './lib/ui.js';
import source from './arduino/blocks.js?raw';
import { readBlocks, colourFor, shapeFor, drawBlock } from './lib/doc-blocks.js';
const files = import.meta.glob(['../*.md', '../docs/*.md'], { query: '?raw', import: 'default', });
const names = Object.keys(files).filter((n) => !/\.(id|ja|zh|ar)\.md$/.test(n)).sort();
const languages = { en: 'English', id: 'Indonesia', ja: '日本語', zh: '中文', ar: 'العربية' };
const wanted = new URLSearchParams(location.search).get('lang');
const lang = Object.hasOwn(languages, wanted) ? wanted : 'en';
const asked = new URLSearchParams(location.search).get('doc');
const current = names.includes(asked) ? asked : '../docs/GUIDE.md';
const translated = current.replace(/\.md$/, `.${lang}.md`);
(files[translated] || files[current])().then((text) => {
const article = document.querySelector('#guide');
article.lang = files[translated] ? lang : '';
article.dir = files[translated] && lang === 'ar' ? 'rtl' : 'ltr';
const guide = text.replace(/\r/g, '').replace(/^(#+ .*)$/gm, '\n$1\n');
const known = readBlocks(source);
let colour = '#3584E4';
const inline = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b dir="auto">$1</b>').replace(/\[([^\]]+)\]\((https?:[^)\s"<>]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/\[([^\]]+)\]\(([\w./-]+\.md)\)/g, (all, label, file) => { const name = `..${new URL(file, new URL(current.slice(3), 'http://docs/')).pathname}`; return names.includes(name) ? `<a href="?lang=${lang}&doc=${encodeURIComponent(name)}">${label}</a>` : label; })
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
      const art = /^\|\s*(Blok|Block)\s*\|/i.test(block);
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
headings.forEach((heading) => { heading.id = heading.textContent.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, ''); });
document.querySelector('#guide-nav').append(el('div', { class: 'guide-files' }, ...Object.entries(languages).map(([code, label]) => el('a', { 'aria-current': code === lang ? 'page' : null, href: `?lang=${code}&doc=${encodeURIComponent(current)}`, text: label }))), el('div', { class: 'guide-files' }, ...names.map((name) => el('a', { 'aria-current': name === current ? 'page' : null, href: `?lang=${lang}&doc=${encodeURIComponent(name)}`, text: name.split('/').slice(name.includes('/docs/') ? -2 : -1).join('/') }))), ...headings.map((heading) => el('a', { href: `#${heading.id}`, text: heading.textContent })));
// Every ## section, and every ### section inside it, is a dropdown.
for (const level of [2, 3]) {
  for (const heading of [...document.querySelectorAll(`#guide h${level}`)]) {
    const section = el('details', { class: `guide-section level-${level}` });
    const summary = el('summary', {});
    const body = [];
    for (let next = heading.nextElementSibling; next; next = next.nextElementSibling) {
      // A section ends at the next heading of the same or a higher level.
      const other = next.matches('details') ? next.querySelector(':scope > summary > *') : next;
      if (/^H[1-6]$/.test(other.tagName) && Number(other.tagName[1]) <= level) break;
      body.push(next);
    }
    heading.before(section);
    summary.append(heading);
    section.append(summary, ...body);
  }
}

// Opens the dropdown that a link points to.
const reveal = () => {
  const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!target) return;
  for (let box = target.closest('details'); box; box = box.parentElement.closest('details')) box.open = true;
  target.scrollIntoView();
};
window.addEventListener('hashchange', reveal);
document.querySelector('#guide-nav').addEventListener('click', (event) => {
  // Clicking the same link again does not change the hash.
  if (event.target.hash === location.hash) reveal();
});
reveal();
});

// Visitors who are not logged in see only the Guide link.
const appLinks = [...document.querySelectorAll('.site-header nav a:not([aria-current])')];
appLinks.forEach((link) => { link.hidden = true; });
document.querySelector('.site-header nav').style.marginLeft = 'auto';
fetch('/api/auth/me').then((res) => (res.ok ? res.json() : null)).then((me) => { if (me?.user) appLinks.forEach((link) => { link.hidden = false; }); }).catch(() => {});
