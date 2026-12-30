// Draws small stacks of blocks. Project cards use it to show the first blocks of the real project.
const NS = 'http://www.w3.org/2000/svg';
const make = (tag, attributes) => {
  const node = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
};

/** The outline of one block: a notch on top, a bump below, rounded corners. `inner` moves the bump into a block that wraps others. */
export function blockPath(x, y, w, h, { hat = false, flat: plain = false, inner = 0, notch = h * 0.28, r = h * 0.16 } = {}) {
  const from = x + h * 0.4;
  const slope = notch * 0.8;
  const flat = h * 0.42;
  const top = hat ? `M${x} ${y + h * 0.15}q${h * 0.9} ${-h * 0.42} ${h * 1.8} 0H${x + w - r}`
    : plain ? `M${x + r} ${y}H${x + w - r}` : `M${x + r} ${y}H${from}l${slope} ${notch}h${flat}l${slope} ${-notch}H${x + w - r}`;
  const lift = hat ? h * 0.15 : 0;
  return `${top}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${from + inner + slope * 2 + flat}l${-slope} ${notch}h${-flat}l${-slope} ${-notch}H${x + r}` +
    `a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r + lift}${hat ? '' : `a${r} ${r} 0 0 1 ${r} ${-r}`}z`;
}

/** @param {{c: string, w: number, d: number}[]} rows colour, width 1–6 and depth of each block */
export function drawStack(rows, height = 15) {
  const indent = height * 0.55;
  const gap = height;
  const lines = [];
  const arms = [];
  const open = [];
  let y = height * 0.4;
  const closeTo = (depth) => {
    while (open.length > depth) {
      const parent = open.pop();
      arms.push([parent.x, parent.bottom, indent, y - parent.bottom, parent.c], [parent.x, y, parent.w * 0.8, height * 0.45, parent.c, true]);
      y += height * 0.45;
    }
  };
  rows.forEach((row, index) => {
    const next = rows[index + 1];
    const depth = Math.min(row.d, open.length);
    closeTo(depth);
    const item = { x: 2 + depth * indent, y, w: height * (2.2 + row.w * 0.75), c: row.c, hat: index === 0 };
    lines.push(item);
    y += gap;
    if (next && next.d > row.d) {
      item.inner = indent;
      open.push({ ...item, bottom: y });
    }
  });
  closeTo(0);
  const width = Math.max(...lines.map((line) => line.x + line.w), 10) + 2;
  const svg = make('svg', { viewBox: `0 0 ${width} ${y + height * 0.35}`, width, height: y + height * 0.35, 'aria-hidden': 'true', class: 'stack-art' });
  for (const [x, top, w, h, fill, foot] of arms) {
    svg.append(foot ? make('path', { d: blockPath(x, top, w, h, { flat: true, notch: height * 0.28, r: height * 0.16 }), fill }) : make('rect', { x, y: top - height * 0.3, width: w, height: h + height * 0.5, fill }));
  }
  for (const line of [...lines].reverse()) svg.append(make('path', { d: blockPath(line.x, line.y, line.w, height, { hat: line.hat, inner: line.inner }), fill: line.c, stroke: '#0000001f', 'stroke-width': 0.6 }));
  return svg;
}
