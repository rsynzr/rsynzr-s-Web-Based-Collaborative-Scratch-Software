// A simplified board seen from above. Every pin has a light that follows the running program.
const NS = 'http://www.w3.org/2000/svg';

export function drawBoard() {
  const node = document.createElementNS(NS, 'svg');
  node.setAttribute('viewBox', '0 0 340 176');
  node.setAttribute('class', 'board-art');
  node.setAttribute('role', 'img');
  node.setAttribute('aria-label', 'Simulated board with a light for every pin');
  const top = ['13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0'];
  const bottom = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  const pin = (name, x, y, labelY) => `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2" fill="#12343a"/><circle data-pin="${name}" cx="${x}" cy="${y}" r="3.4" fill="#5b6f71"/>` +
    `<text x="${x}" y="${labelY}" text-anchor="middle">${name}</text>`;
  node.innerHTML = `
    <path d="M22 6H318a8 8 0 0 1 8 8v126l-10 10v12a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8V14a8 8 0 0 1 8-8z" fill="#00797c"/>
    <rect x="2" y="30" width="46" height="36" rx="3" fill="#c5ced0"/><rect x="2" y="37" width="38" height="22" rx="2" fill="#e8edee"/>
    <rect x="6" y="112" width="42" height="34" rx="4" fill="#1c2b2d"/>
    <rect x="150" y="92" width="136" height="30" rx="3" fill="#1c2b2d"/>
    ${Array.from({ length: 14 }, (_, i) => `<rect x="${155 + i * 9.4}" y="86" width="4" height="6" fill="#c5ced0"/><rect x="${155 + i * 9.4}" y="122" width="4" height="6" fill="#c5ced0"/>`).join('')}
    <circle cx="160" cy="107" r="3" fill="#3a4b4d"/>
    <rect x="68" y="60" width="18" height="18" rx="3" fill="#dfe6e7"/><circle cx="77" cy="69" r="5" fill="#d9483b"/>
    <g><circle data-led="13" cx="112" cy="66" r="5" fill="#00494b"/><text x="112" y="82" text-anchor="middle">LED</text></g>
    <g><circle data-power="" cx="298" cy="66" r="4" fill="#00494b"/><text x="298" y="82" text-anchor="middle">ON</text></g>
    ${top.map((name, i) => pin(name, 62 + i * 19 + (i > 5 ? 8 : 0), 20, 38)).join('')}
    ${bottom.map((name, i) => pin(name, 210 + i * 19, 156, 144)).join('')}`;
  const pins = new Map([...node.querySelectorAll('[data-pin]')].map((dot) => [dot.dataset.pin, dot]));
  const led = node.querySelector('[data-led]');
  const power = node.querySelector('[data-power]');
  const mix = (amount, from, to) => `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * amount)).join(' ')})`;
  return {
    node,
    update(duty) {
      power.setAttribute('fill', duty ? '#7CF29A' : '#00494b');
      led.setAttribute('fill', duty ? mix(duty[13] ** 0.6, [0, 73, 75], [255, 209, 71]) : '#00494b');
      led.style.filter = duty && duty[13] > 0.05 ? `drop-shadow(0 0 ${2 + 6 * duty[13]}px #ffd147)` : '';
      for (const [name, dot] of pins) {
        const index = name.startsWith('A') ? 14 + Number(name.slice(1)) : Number(name);
        dot.setAttribute('fill', duty ? mix(duty[index] ** 0.6, [91, 111, 113], [255, 209, 71]) : '#5b6f71');
      }
    }
  };
}
