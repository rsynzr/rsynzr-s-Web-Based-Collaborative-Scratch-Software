// Shows docs/GUIDE.md, our own trusted file, as a page.
import guide from '../docs/GUIDE.md?raw';
import './style.css';
import { el } from './lib/ui.js';

const inline = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const cells = (line) => line.split('|').slice(1, -1).map((cell) => cell.trim());

document.querySelector('#guide').innerHTML = guide.split(/```/).map((part, index) => {
  if (index % 2) return `<pre>${part.replace(/^\w*\n/, '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`;
  return part.trim().split(/\n\n+/).map((block) => {
    const lines = block.split('\n');
    const heading = /^(#+) (.*)/.exec(block);
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (block.startsWith('|')) {
      const [first, ...rest] = lines.filter((line) => !/^\|[-| :]+\|$/.test(line));
      return `<div class="table"><table><thead><tr>${cells(first).map((cell) => `<th>${inline(cell)}</th>`).join('')}</tr></thead><tbody>${rest.map((line) => `<tr>${cells(line).map((cell) => `<td>${inline(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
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
document.querySelector('#guide-nav').append(...headings.map((heading) => el('a', { href: `#${heading.id}`, text: heading.textContent })));
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
