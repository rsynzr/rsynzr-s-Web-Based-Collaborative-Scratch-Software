// The Simulator tab: a drawn Uno and one small panel for every part the program uses.
import { el, icon, toast } from '../../lib/ui.js';
import { drawBoard } from './board-art.js';

const wire = (pin) => (pin === 'LED_BUILTIN' ? 'the board' : `pin ${pin}`);
const slider = (label, min, max, value, unit, change) => {
  const number = el('output', { text: `${value}${unit}` });
  return el('label', { class: 'part-slider' }, el('span', {}, label, number), el('input', { type: 'range', min, max, value, oninput: (event) => { const v = Number(event.target.value); number.textContent = `${v}${unit}`; change(v); } }));
};
const SEGMENTS = [[8, 2, 16, 4], [23, 5, 4, 16], [23, 25, 4, 16], [8, 40, 16, 4], [5, 25, 4, 16], [5, 5, 4, 16], [8, 21, 16, 4]];

/** Each builder returns { title, node, update(part, duty) }. */
const VIEWS = {
  led(spec) {
    const bulb = el('span', { class: 'bulb' });
    const text = el('output');
    return { title: `LED on ${wire(spec.pin)}`, node: el('div', { class: 'part-row' }, bulb, text), update(part, duty) {
      const on = duty[part.pins[0]];
      bulb.style.setProperty('--on', on.toFixed(2));
      text.textContent = on > 0.98 ? 'On' : on < 0.02 ? 'Off' : `${Math.round(on * 100)}%`;
    } };
  },
  rgb(spec) {
    const bulb = el('span', { class: 'bulb rgb' });
    return { title: `RGB LED on ${spec.r}, ${spec.g}, ${spec.b}`, node: bulb, update(part, duty) {
      const colour = part.pins.map((pin) => Math.round(255 * duty[pin] ** 0.6));
      bulb.style.background = Math.max(...colour) < 8 ? '#dfe3e8' : `rgb(${colour.join(' ')})`;
    } };
  },
  button(spec, part) {
    const press = (on) => (event) => { part().set(on); event.currentTarget.classList.toggle('down', on); };
    return { title: `Button on ${wire(spec.pin)}`, node: el('button', { type: 'button', class: 'push', onpointerdown: press(true), onpointerup: press(false), onpointerleave: press(false),
      onkeydown: (event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); press(true)(event); } }, onkeyup: press(false), 'aria-label': 'Press', title: 'Hold to press' }) };
  },
  switch: (spec, part) => ({ title: `${spec.label || 'Input'} on ${wire(spec.pin)}`, node: el('label', { class: 'toggle' }, el('input', { type: 'checkbox', onchange: (event) => part().set(event.target.checked) }), el('span', { text: 'HIGH' })) }),
  analog: (spec, part) => ({ title: `${spec.label[0].toUpperCase()}${spec.label.slice(1)} on ${wire(spec.pin)}`, node: slider('Level', 0, 1023, 512, '', (value) => part().set(value)) }),
  servo(spec) {
    const arm = el('i');
    const text = el('output', { text: 'Waiting' });
    return { title: `Servo on ${wire(spec.pin)}`, node: el('div', { class: 'part-row' }, el('span', { class: 'servo' }, arm), text), update(part) {
      if (part.angle === null) return;
      arm.style.transform = `rotate(${part.angle - 90}deg)`;
      text.textContent = `${part.angle}°`;
    } };
  },
  ultrasonic: (spec, part) => ({ title: `Distance on ${spec.trig}, ${spec.echo}`, node: slider('Object at', 2, 400, 50, ' cm', (value) => part().set(value)) }),
  dht: (spec, part) => ({ title: `${spec.model} on ${wire(spec.pin)}`, node: el('div', {}, slider('Temperature', 0, 50, 28, ' °C', (temperature) => part().set({ temperature })), slider('Humidity', 20, 90, 60, ' %', (humidity) => part().set({ humidity }))) }),
  buzzer(spec, part, context) {
    const text = el('output', { text: 'Quiet' });
    const sound = el('button', { type: 'button', class: 'button quiet', 'aria-pressed': 'false', onclick: () => { context.sound = !context.sound; sound.setAttribute('aria-pressed', String(context.sound)); sound.replaceChildren(icon(context.sound ? 'sound' : 'mute', 16), context.sound ? 'Sound on' : 'Sound off'); } }, icon('mute', 16), 'Sound off');
    return { title: `Buzzer on ${wire(spec.pin)}`, node: el('div', { class: 'part-row' }, text, sound), update(p) {
      const hertz = p.tone();
      text.textContent = hertz ? `${hertz} Hz` : 'Quiet';
      context.play(hertz);
    }, stop: () => context.play(0) };
  },
  motor(spec) {
    const text = el('output', { text: 'Stopped' });
    const wheel = el('span', { class: 'wheel' });
    let turn = 0;
    return { title: `${spec.name} wheel`, node: el('div', { class: 'part-row' }, wheel, text), update(part, duty) {
      const [speed, a, b] = part.pins.map((pin) => duty[pin]);
      const direction = Number(a > 0.5) - Number(b > 0.5);
      turn += direction * speed * 24;
      wheel.style.transform = `rotate(${turn}deg)`;
      text.textContent = !direction || speed < 0.02 ? 'Stopped' : `${direction > 0 ? 'Forward' : 'Backward'} ${Math.round(speed * 100)}%`;
    } };
  },
  neopixel(spec) {
    const lights = Array.from({ length: Math.min(spec.count, 64) }, () => el('i'));
    return { title: `NeoPixel strip on ${wire(spec.pin)}`, wide: true, node: el('div', { class: 'pixels' }, lights), update(part) {
      lights.forEach((light, i) => { const colour = part.colours[i]; light.style.background = colour === '#000000' ? '' : colour; light.style.boxShadow = colour === '#000000' ? '' : `0 0 10px ${colour}`; });
    } };
  },
  lcd(spec) {
    const rows = Array.from({ length: spec.rows }, () => el('span'));
    const screen = el('div', { class: 'lcd' }, rows);
    return { title: `LCD ${spec.columns}×${spec.rows}`, wide: true, node: screen, update(part) {
      screen.classList.toggle('lit', part.light);
      rows.forEach((row, i) => { row.textContent = part.rows[i].join('').replace(/\u00df/g, '°'); });
    } };
  },
  oled() {
    const canvas = el('canvas', { width: 128, height: 64, class: 'oled' });
    let version = -1;
    return { title: 'OLED 128×64', wide: true, node: canvas, update(part) {
      if (part.version === version) return;
      version = part.version;
      const pen = canvas.getContext('2d');
      const image = pen.createImageData(128, 64);
      for (let i = 0; i < 8192; i += 1) {
        const on = part.on && (part.pixels[(i >> 10) * 128 + (i & 127)] >> ((i >> 7) & 7)) & 1;
        image.data.set(on ? [190, 235, 255, 255] : [8, 16, 24, 255], i * 4);
      }
      pen.putImageData(image, 0, 0);
    } };
  },
  matrix() {
    const dots = Array.from({ length: 64 }, () => el('i'));
    return { title: '8×8 matrix', node: el('div', { class: 'matrix' }, dots), update(part) { dots.forEach((dot, i) => dot.classList.toggle('on', part.on && Boolean((part.rows[i >> 3] >> (7 - (i & 7))) & 1))); } };
  },
  digits(spec) {
    const node = el('span', { class: 'digits' });
    let shown = '';
    return { title: `4-digit display on ${spec.clk}, ${spec.dio}`, node, update(part) {
      const key = `${part.on}${part.segments}`;
      if (key === shown) return;
      shown = key;
      node.innerHTML = `<svg viewBox="0 0 140 46" width="140" height="46" aria-hidden="true">${part.segments.map((value, digit) => SEGMENTS.map(([x, y, w, h], bit) =>
        `<rect x="${x + digit * 34 + (digit > 1 ? 4 : 0)}" y="${y}" width="${w}" height="${h}" rx="2" fill="${part.on && value >> bit & 1 ? '#ff4d3d' : '#3a1512'}"/>`).join('')).join('')}` +
        `${part.on && part.segments[1] & 128 ? '<circle cx="69" cy="15" r="3" fill="#ff4d3d"/><circle cx="69" cy="31" r="3" fill="#ff4d3d"/>' : ''}</svg>`;
    } };
  }
};

/** @param {{compile: () => Promise<{hex: string, parts: object[]} | null>, serialText: Function, started: Function, stopped: Function}} hooks */
export function createSimulatorView({ compile, serialText, started, stopped }) {
  let machine = null;
  let running = false;
  let frame = null;
  let views = [];
  let audio = null;
  const context = {
    sound: false,
    play(hertz) {
      const wanted = context.sound ? hertz : 0;
      if (!wanted) { if (audio) audio.volume.gain.value = 0; return; }
      if (!audio) {
        const machineAudio = new AudioContext();
        const tone = machineAudio.createOscillator();
        const volume = machineAudio.createGain();
        tone.type = 'square';
        tone.connect(volume).connect(machineAudio.destination);
        tone.start();
        audio = { machineAudio, tone, volume };
      }
      audio.tone.frequency.value = wanted;
      audio.volume.gain.value = 0.05;
    }
  };

  const board = drawBoard();
  const button = el('button', { type: 'button', class: 'button primary', onclick: () => (running ? stop() : void start()) });
  const speed = el('output', { class: 'panel-note' });
  const parts = el('div', { class: 'parts' });
  const hint = el('p', { class: 'panel-hint', text: 'Try your program without a board. LEDs, buttons, sensors and displays from your blocks appear here by themselves.' });
  const node = el('div', { class: 'simulator' }, el('div', { class: 'panel-bar' }, button, speed), board.node, hint, parts);

  function showButton(busy = false) {
    button.disabled = busy;
    button.replaceChildren(icon(running ? 'stop' : 'play', 16), busy ? 'Getting ready…' : running ? 'Stop' : 'Start');
  }

  async function start() {
    showButton(true);
    try {
      const program = await compile();
      if (!program) return;
      const { Machine } = await import('./machine.js');
      machine = new Machine(program.hex, program.parts);
      views = program.parts.filter((spec) => VIEWS[spec.type]).map((spec) => {
        const find = () => machine.parts.find((part) => part.spec === spec);
        const view = VIEWS[spec.type](spec, find, context);
        parts.append(el('section', { class: `part${view.wide ? ' wide' : ''}` }, el('h4', { text: view.title }), view.node));
        return { ...view, find };
      });
      hint.hidden = views.length > 0;
      if (!views.length) hint.textContent = 'Running. This program uses no parts that can be shown here; look at the Serial tab.';
      running = true;
      started();
      loop();
    } catch (error) {
      console.error('The simulator could not start:', error);
      toast(error.message || 'The simulator could not start.', 'bad');
    } finally { showButton(); }
  }

  let clock = 0;
  let measured = 0;
  let measuredAt = 0;
  function loop() {
    clock = performance.now();
    measuredAt = clock;
    measured = machine.seconds;
    const tick = (now) => {
      if (!running) return;
      frame = requestAnimationFrame(tick);
      const elapsed = Math.min(50, now - clock); // after the tab was hidden, do not try to catch up
      clock = now;
      try { machine.run(elapsed, performance.now() + 14); } catch (error) { console.error(error); toast('The simulated program crashed.', 'bad'); stop(); return; }
      const duty = machine.duty();
      board.update(duty);
      for (const view of views) view.update?.(view.find(), duty);
      const text = machine.takeOutput();
      if (text) serialText(text);
      if (now - measuredAt > 1000) {
        const percent = Math.round((machine.seconds - measured) * 100_000 / (now - measuredAt));
        speed.textContent = percent < 90 ? `Running at ${percent}% speed` : `Running for ${Math.floor(machine.seconds)} s`;
        measured = machine.seconds;
        measuredAt = now;
      }
    };
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frame);
    for (const view of views) view.stop?.();
    views = [];
    parts.replaceChildren();
    board.update(null);
    speed.textContent = '';
    hint.hidden = false;
    hint.textContent = 'Stopped. Start again to run your latest blocks.';
    showButton();
    stopped();
  }

  showButton();
  return { node, stop, start, send: (text) => machine?.sendSerial(text), get running() { return running; } };
}
