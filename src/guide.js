// Renders docs/GUIDE.md (our own trusted file) as the in-app guide.
import guide from '../docs/GUIDE.md?raw';
import './style.css';

document.documentElement.style.overflow = document.body.style.overflow = 'auto';
const inline = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const cells = (line) => line.split('|').slice(1, -1).map((cell) => cell.trim());

const html = guide.split(/```/).map((part, index) => {
  if (index % 2) return `<pre>${inline(part.replace(/^\w*\n/, ''))}</pre>`;
  return part.trim().split(/\n\n+/).map((block) => {
    const lines = block.split('\n');
    const heading = /^(#+) (.*)/.exec(block);
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (block.startsWith('|')) return `<div class="table"><table>${lines.filter((l) => !/^\|[-| ]+\|$/.test(l))
      .map((l, row) => `<tr>${cells(l).map((c) => (row ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`)).join('')}</tr>`).join('')}</table></div>`;
    const list = /^(-|\d+\.) /.exec(block);
    if (list) {
      const tag = list[1] === '-' ? 'ul' : 'ol';
      return `<${tag}>${lines.map((l) => `<li>${inline(l.replace(/^(-|\d+\.) /, ''))}</li>`).join('')}</${tag}>`;
    }
    return `<p>${inline(block)}</p>`;
  }).join('');
}).join('');
document.querySelector('#guide').innerHTML = `<a href="/">Back</a>${html}`;
