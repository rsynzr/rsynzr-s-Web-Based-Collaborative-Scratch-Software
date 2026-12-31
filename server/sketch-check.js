// Anyone with an account can send C++ to the compiler, so refuse the few features that can pull other files
// from this server into the compiled program or into an error message. The compiled program itself never runs here.
const DIRECTIVES = new Set(['include', 'define', 'undef', 'if', 'ifdef', 'ifndef', 'elif', 'else', 'endif', 'error', 'warning']);
export const MAX_SKETCH_BYTES = 200_000;

/** Replaces comments by a space without touching strings, and joins lines ended by a backslash. */
export function withoutComments(source) {
  const text = source.replace(/\\[ \t\v\f\r]*\n/g, '');
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
      out += '\n';
    } else if (char === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end < 0) return null;
      out += ' ';
      i = end + 1;
    } else if (char === '"' || char === "'") {
      let end = i + 1;
      while (end < text.length && text[end] !== char && text[end] !== '\n') end += text[end] === '\\' ? 2 : 1;
      out += text.slice(i, end + 1);
      i = end;
    } else out += char;
  }
  return out;
}

/** @returns {string} an explanation, or an empty string when the sketch may be compiled */
export function sketchProblem(source) {
  if (typeof source !== 'string' || !source.trim()) return 'There is no code to compile.';
  if (Buffer.byteLength(source) > MAX_SKETCH_BYTES) return 'The sketch is too large.';
  if (source.includes('\0')) return 'The sketch contains an invalid character.';
  if (/\bR"/.test(source)) return 'Raw strings (R"…") are not allowed here.';
  const code = withoutComments(source);
  if (code === null) return 'A /* comment is never closed.';
  if (/\?\?[=/'()!<>-]/.test(code) || /<:|%:/.test(code)) return 'Trigraphs and digraphs are not allowed here.';
  if (/\[\s*\[/.test(code)) return 'C++ attributes ([[…]]) are not allowed here.';
  const word = /\b(__?asm(?:__)?|asm|__attribute(?:__)?|_Pragma|__pragma|__has_include(?:_next)?|__has_embed|__FILE__|\w*SECTION_ATTR\w*)\b/.exec(code);
  if (word) return `“${word[1]}” is not allowed here.`;
  if (/\.\s*(incbin|include)\b/i.test(code)) return 'Embedding files is not allowed here.';
  for (const line of code.split('\n')) {
    const directive = /^\s*#\s*(\w*)(.*)$/.exec(line);
    if (!directive) continue;
    const [, name, rest] = directive;
    if (!name && !rest.trim()) continue;
    if (!DIRECTIVES.has(name)) return `“#${name}” is not allowed here.`;
    if (name === 'define' && rest.includes('##')) return '“##” is not allowed here.';
    if (name === 'include') {
      const header = /^\s*(?:<([^<>"]+)>|"([^<>"]+)")\s*$/.exec(rest);
      const path = header?.[1] || header?.[2] || '';
      if (!/^\w[\w./+-]*$/.test(path) || path.includes('..')) return 'Only library names are allowed after #include, for example #include <Servo.h>.';
    }
  }
  return '';
}

/** The same idea for an uploaded library, which needs more of the language: only reading other files is refused. */
export function libraryFileProblem(source) {
  if (/\.\s*incbin\b/i.test(source) || /^[ \t]*#[ \t]*embed\b/m.test(source)) return 'It embeds other files, which is not allowed here.';
  for (const [, path] of source.matchAll(/^[ \t]*#[ \t]*include[ \t]*[<"]([^>"\n]*)[>"]/gm)) {
    if (/^[\\/~]|^[A-Za-z]:/.test(path)) return `It includes “${path}”, a file outside the library.`;
    if (path.split(/[\\/]/).filter((part) => part === '..').length > 3) return `It includes “${path}”, a file outside the library.`;
  }
  return '';
}
