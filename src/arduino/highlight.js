// Colours C++ for reading. Returns one element per line, so lines can be marked.
import { el } from '../lib/ui.js';

const TOKENS = /(\/\/.*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|<[\w./]+\.h(?:pp)?>)|(#\w+)|\b(void|int|float|double|bool|byte|char|long|unsigned|const|static|struct|String|return|if|else|for|while|true|false|HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|uint32_t|uint8_t)\b|\b(\d[\w.]*)\b|\b([A-Za-z_]\w*)(?=\()/g;
const NAMES = ['comment', 'string', 'directive', 'keyword', 'number', 'call'];

export function codeLines(code) {
  return code.replace(/\n$/, '').split('\n').map((text, i) => {
    const line = el('span', { class: 'code-line', dataset: { line: i + 1 } });
    let from = 0;
    for (const match of text.matchAll(TOKENS)) {
      if (match.index > from) line.append(text.slice(from, match.index));
      line.append(el('span', { class: `tok-${NAMES[match.slice(1).findIndex((group) => group !== undefined)]}`, text: match[0] }));
      from = match.index + match[0].length;
    }
    line.append(text.slice(from) || (from ? '' : '\u200b'));
    return line;
  });
}
