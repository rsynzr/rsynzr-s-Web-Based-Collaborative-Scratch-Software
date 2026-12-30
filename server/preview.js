// The little stack of blocks on each project card, taken from the longest script in a Scratch project.
const COLOURS = {
  motion: '#4C97FF', looks: '#9966FF', sound: '#CF63CF', event: '#FFBF00', control: '#FFAB19', sensing: '#5CB1D6',
  operator: '#59C059', data: '#FF8C1A', procedures: '#FF6680', argument: '#FF6680', pen: '#0FBD8C'
};

export function scratchPreview(project) {
  let best = [];
  for (const target of project?.targets || []) {
    const blocks = target?.blocks || {};
    for (const block of Object.values(blocks)) {
      if (!block?.topLevel || typeof block.opcode !== 'string') continue;
      const rows = [];
      const walk = (id, depth) => {
        for (let current = blocks[id], guard = 0; current && rows.length < 7 && guard < 50; current = blocks[current.next], guard += 1) {
          if (typeof current.opcode !== 'string') return;
          const name = current.opcode.split('_')[0];
          rows.push({ c: COLOURS[name] || '#0FBD8C', w: 2 + (current.opcode.length % 4), d: Math.min(3, depth) });
          for (const input of ['SUBSTACK', 'SUBSTACK2']) if (typeof current.inputs?.[input]?.[1] === 'string') walk(current.inputs[input][1], depth + 1);
        }
      };
      rows.push({ c: COLOURS[block.opcode.split('_')[0]] || '#0FBD8C', w: 4, d: 0 });
      for (const input of ['SUBSTACK', 'SUBSTACK2']) if (typeof block.inputs?.[input]?.[1] === 'string') walk(block.inputs[input][1], 1);
      if (block.next) walk(block.next, 0);
      if (rows.length > best.length) best = rows;
    }
  }
  return best.slice(0, 7);
}
