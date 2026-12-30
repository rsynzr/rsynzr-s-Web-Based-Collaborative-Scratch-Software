// The front page: the headline is a program, and its menu decides what the stage next to it shows.
const PINS = Array.from({ length: 13 }, (_, i) => `<rect x="${58 + i * 15}" y="26" width="9" height="9" rx="1.5" fill="#1d3a3b"/><rect x="${58 + i * 15}" y="190" width="9" height="9" rx="1.5" fill="#1d3a3b"/>`).join('');

const GAME = `<svg viewBox="0 0 300 225" role="img" aria-label="A Scratch stage with a round creature that follows the pointer">
  <rect width="300" height="225" fill="#fff"/><path d="M0 170h300v55H0z" fill="#59c059"/><path d="M0 170h300v7H0z" fill="#389438"/>
  <circle cx="246" cy="42" r="18" fill="#ffbf00"/>
  <g class="creature" transform="translate(150 140)"><ellipse cx="0" cy="34" rx="26" ry="5" fill="#0002"/><circle r="32" fill="#cf63cf"/><path d="M-13 13q13 10 26 0" fill="none" stroke="#5c1f5c" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="-11" cy="-7" r="8.5" fill="#fff"/><circle cx="11" cy="-7" r="8.5" fill="#fff"/><g class="pupils"><circle cx="-11" cy="-7" r="4" fill="#1b2430"/><circle cx="11" cy="-7" r="4" fill="#1b2430"/></g></g></svg>`;
const GADGET = `<svg viewBox="0 0 300 225" role="img" aria-label="An Arduino board with a button and a light">
  <rect width="300" height="225" fill="#fff"/><path d="M34 14h232v182l-10 15H34z" fill="#00797c"/>${PINS}
  <rect x="18" y="52" width="44" height="34" fill="#c3cad1"/><rect x="24" y="142" width="38" height="32" fill="#1b2430"/>
  <rect x="96" y="146" width="140" height="26" fill="#1b2430"/>
  <circle class="glow" cx="206" cy="86" r="40" fill="#ffbf00"/><path class="lamp" d="M186 92V80a20 20 0 0 1 40 0v12zM182 92h48v9h-48z"/>
  <g class="press" role="button" tabindex="0" aria-label="Press the button"><rect x="96" y="62" width="50" height="50" rx="4" fill="#1b2430"/><circle cx="121" cy="87" r="17" fill="#d9372c"/></g></svg>`;
const TEXT = {
  game: ['Move your pointer over the stage.', 'The full Scratch editor, with sprites, costumes and sounds. Your friends or your class work in the same project at the same time.'],
  gadget: ['Hold the red button.', 'Your blocks become C++. The server compiles it, and your browser sends it to the board. Without a board you use the simulator.']
};

export function drawDemo({ program, stage, text }) {
  const menu = program.querySelector('select');
  function show() {
    const kind = menu.value;
    stage.innerHTML = kind === 'game' ? GAME : GADGET;
    const [hint, about] = TEXT[kind];
    stage.append(Object.assign(document.createElement('p'), { className: 'hint', textContent: hint }));
    text.textContent = about;
    const svg = stage.firstElementChild;
    if (kind === 'game') {
      const creature = svg.querySelector('.creature');
      const pupils = svg.querySelector('.pupils');
      svg.addEventListener('pointermove', (event) => {
        const area = svg.getBoundingClientRect();
        const [x, y] = [(event.clientX - area.left) / area.width * 300, (event.clientY - area.top) / area.height * 225];
        const at = Math.max(34, Math.min(266, x));
        creature.setAttribute('transform', `translate(${at} 140)`);
        pupils.setAttribute('transform', `translate(${Math.max(-4, Math.min(4, (x - at) / 6))} ${Math.max(-4, Math.min(4, (y - 133) / 14))})`);
      });
    } else {
      const button = svg.querySelector('.press');
      const light = (on) => () => svg.classList.toggle('on', on);
      button.addEventListener('pointerdown', light(true));
      for (const event of ['pointerup', 'pointerleave', 'keyup', 'blur']) button.addEventListener(event, light(false));
      button.addEventListener('keydown', (event) => { if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); light(true)(); } });
    }
  }
  menu.addEventListener('change', show);
  show();
}
