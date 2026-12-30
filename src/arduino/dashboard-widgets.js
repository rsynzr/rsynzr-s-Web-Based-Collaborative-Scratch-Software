// Widgets shared by the Dashboard tab and the public dashboard page.
export const KINDS = { var: 'Variable (watch and set)', number: 'Number', gauge: 'Gauge 0–100', lamp: 'Lamp', switch: 'Switch', button: 'Button', slider: 'Slider 0–255' };
export const INPUTS = ['switch', 'button', 'slider'];
export const clean = (name) => String(name).trim().replace(/[^\w-]/g, '_').slice(0, 20) || 'value';
const make = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

const HEX = /^#[0-9a-f]{6}$/i;
/** Black or white, whichever reads better on the colour. */
export const paint = (node, colour) => {
  if (!HEX.test(colour)) return;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  node.style.background = colour;
  node.style.color = r * 299 + g * 587 + b * 114 > 140000 ? '#111111' : '#ffffff';
};

export function renderWidgets(box, widgets, send, remove, edit) {
  const setters = {};
  box.replaceChildren(...widgets.map(({ kind, name, label, colour }) => {
    let control;
    if (kind === 'button') {
      let down = false;
      const press = (v) => { if (down !== v) { down = v; send(name, v ? 1 : 0, false); } };
      control = make('button', { type: 'button', textContent: 'Hold', onpointerdown: () => press(true), onpointerup: () => press(false), onpointerleave: () => press(false), onpointercancel: () => press(false), onkeydown: (e) => { if (e.key === ' ') press(true); }, onkeyup: () => press(false) });
    } else if (kind === 'switch' || kind === 'slider') {
      control = make('input', { type: kind === 'switch' ? 'checkbox' : 'range', min: 0, max: 255, value: kind === 'switch' ? 'on' : 0, ariaLabel: name });
      control.onchange = () => send(name, kind === 'switch' ? Number(control.checked) : Number(control.value), true);
    } else if (kind === 'gauge') {
      control = make('meter', { min: 0, max: 100, value: 0 });
    } else control = make('output', { textContent: '–', className: kind });
    const history = [], line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    const chart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chart.setAttribute('viewBox', '0 0 100 30');
    chart.setAttribute('preserveAspectRatio', 'none');
    chart.append(line);
    const plot = (v) => {
      if (!Number.isFinite(Number(v))) return;
      history.push(Number(v));
      if (history.length > 60) history.shift();
      const low = Math.min(...history), high = Math.max(...history);
      line.setAttribute('points', history.map((y, i) => `${(i / 59) * 100},${28 - ((y - low) / (high - low || 1)) * 26}`).join(' '));
      reading.textContent = `min ${low}, max ${high}`;
    };
    const reading = make('b', { textContent: '' });
    setters[name] = (v) => {
      if (kind === 'switch') { control.checked = Number(v) > 0; return; }
      if (kind === 'slider') { control.value = v; return; }
      if (kind === 'button') return;
      if (kind !== 'lamp') plot(v);
      if (kind === 'gauge') { control.value = Number(v) || 0; control.title = v; }
      else if (kind === 'lamp') { const on = Number(v) > 0; control.textContent = on ? 'On' : 'Off'; control.dataset.on = on; }
      else control.textContent = v;
    };
    const card = make('div', { className: 'dw' }, make('strong', { textContent: label || name }), control, reading);
    if (kind === 'number' || kind === 'var' || kind === 'gauge') card.append(chart);
    if (kind === 'var') {
      const next = make('input', { type: 'number', step: 'any', ariaLabel: `New value for ${name}` });
      card.append(next, make('button', { type: 'button', textContent: 'Set', onclick: () => { if (next.value !== '') send(name, Number(next.value), false); } }));
    }
    paint(card, colour);
    if (edit) {
      const title = make('input', { value: label || '', placeholder: 'Box title', maxLength: 40, ariaLabel: `Title of ${name}`, onchange: () => edit(name, { l: title.value }) });
      const pick = make('input', { type: 'color', value: HEX.test(colour) ? colour : '#ffffff', ariaLabel: `Colour of ${name}`, onchange: () => edit(name, { c: pick.value }) });
      card.append(make('div', { className: 'dw-look' }, title, pick));
    }
    if (remove) card.append(make('button', { type: 'button', className: 'dw-x', textContent: '×', title: `Remove ${name}`, onclick: () => remove(name) }));
    return card;
  }));
  return (name, value) => setters[name]?.(value);
}
