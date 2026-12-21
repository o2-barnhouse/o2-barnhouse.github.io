// Иконки погоды: тонкая линия одним цветом (currentColor), как текст рядом.
// Анимация — в CSS по классам wx-rays, wx-star, wx-drop, wx-flake, wx-bolt, wx-fog-line.

const CLOUD = 'M6.5 17h10.25a3.75 3.75 0 0 0 .4-7.48A5.25 5.25 0 0 0 7.1 8.6 4.25 4.25 0 0 0 6.5 17z';
const MOON = 'M20 14.5A8 8 0 1 1 9.5 4 7.5 7.5 0 0 0 20 14.5z';

const rays = (cx, cy, r1, r2) => Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4;
  const p = (r) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(r1)}L${p(r2)}`;
}).join('');

const upCloud = `<path d="${CLOUD}" transform="translate(0 -3)"/>`;
const drop = (x, i) => `<path class="wx-drop" style="--i:${i}" d="M${x} 17l-1 2.6"/>`;
const flake = (x, y, i) => `<circle class="wx-flake" style="--i:${i}" cx="${x}" cy="${y}" r="1.05" fill="currentColor" stroke="none"/>`;

let seq = 0;

// Светило выглядывает из-за облака: облако вырезает его маской, поэтому линии не пересекаются.
function behindCloud(body) {
  const id = `wxm${++seq}`;
  const front = `transform="translate(-.5 3) scale(.9)"`;
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">`
    + `<rect width="24" height="24" fill="white"/><path d="${CLOUD}" ${front} fill="black" stroke="black" stroke-width="3.5"/></mask></defs>`
    + `<g mask="url(#${id})">${body}</g><path d="${CLOUD}" ${front}/>`;
}

const BODY = {
  sun: () => `<circle cx="12" cy="12" r="4"/><path class="wx-rays" style="--ox:12px;--oy:12px" d="${rays(12, 12, 6.6, 9)}"/>`,
  moon: () => `<path d="${MOON}"/><path class="wx-star" d="M19 3.2v3.2M17.4 4.8h3.2"/>`,
  'cloud-sun': () => behindCloud(`<circle cx="16" cy="7.5" r="3"/><path class="wx-rays" style="--ox:16px;--oy:7.5px" d="${rays(16, 7.5, 4.6, 6.2)}"/>`),
  'cloud-moon': () => behindCloud(`<path d="${MOON}" transform="translate(9.5 -1.6) scale(.58)"/>`),
  cloud: () => `<path class="wx-cloud" d="${CLOUD}"/>`,
  fog: () => `<path class="wx-fog-line" style="--i:0" d="M4 8.5h13"/><path class="wx-fog-line" style="--i:1" d="M7 12.5h13"/><path class="wx-fog-line" style="--i:2" d="M4 16.5h11"/>`,
  rain: () => upCloud + drop(8.5, 0) + drop(12.5, 1) + drop(16.5, 2),
  sleet: () => upCloud + drop(8.5, 0) + flake(12.5, 18.4, 1) + drop(16.5, 2),
  snow: () => upCloud + flake(8, 18, 0) + flake(12.3, 19.6, 1) + flake(16.5, 18, 2),
  thunder: () => `${upCloud}<path class="wx-bolt" d="M13 14.2l-2.3 3.8h3.2l-2.3 3.8"/>`,
};

export function iconSvg(kind) {
  const body = BODY[kind];
  if (!body) return '';
  return `<svg class="wx wx-${kind}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" `
    + `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body()}</svg>`;
}
