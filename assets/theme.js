import { THEMES } from './defaults.js';

// Motif zellige (étoile à 8 branches) en SVG, couleur du thème.
export function zellige(fill, line) {
  const star = (cx, cy, R, r) => {
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI / 8) * i - Math.PI / 2;
      const rad = i % 2 ? r : R;
      pts.push((cx + rad * Math.cos(a)).toFixed(2) + ',' + (cy + rad * Math.sin(a)).toFixed(2));
    }
    return `<polygon points="${pts.join(' ')}"/>`;
  };
  const s = 80;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
<rect width="${s}" height="${s}" fill="${fill}"/>
<g fill="none" stroke="${line}" stroke-width="1.6" stroke-linejoin="round" opacity=".55">
${star(40, 40, 26, 17)}${star(40, 40, 12, 8)}
${star(0, 0, 26, 17)}${star(80, 0, 26, 17)}${star(0, 80, 26, 17)}${star(80, 80, 26, 17)}
<path d="M40 0v14M40 66v14M0 40h14M66 40h14"/>
</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// Zellige de Fès : étoiles à 8 branches et croix, couleurs traditionnelles
// (bleu de Fès, vert, ocre miel, terre cuite, noir, blanc cassé) avec joints crème.
export const FES = { blue: '#1f4f8f', green: '#17694a', ochre: '#d39a2c', terra: '#a6452c', black: '#1d1b19', white: '#f3ecdf', grout: '#e9dcc3' };
export function zelligeFes(C = FES) {
  const P = 50, M = 2 * P, s = P / Math.SQRT2;
  const star = (cx, cy, size) => {
    const R = size / Math.SQRT2, r = (size / 2) / Math.cos(Math.PI / 8), o = [];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI / 8) * i, rr = i % 2 === 0 ? R : r;
      o.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2));
    }
    return o.join(' ');
  };
  const g = `stroke="${C.grout}" stroke-width="1.8" stroke-linejoin="round"`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${M}" height="${M}" viewBox="0 0 ${M} ${M}"><rect width="${M}" height="${M}" fill="${C.white}"/>`;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = P / 2 + i * P, y = P / 2 + j * P, d = P * 0.13;
    svg += `<polygon points="${x},${y - d} ${x + d},${y} ${x},${y + d} ${x - d},${y}" fill="${(i + j) % 2 ? C.terra : C.ochre}" ${g}/>`;
  }
  const cols = [[C.blue, C.green], [C.green, C.blue]];
  const inner = [[C.ochre, C.white], [C.white, C.black]];
  for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) {
    svg += `<polygon points="${star(i * P, j * P, s)}" fill="${cols[i % 2][j % 2]}" ${g}/>`;
    svg += `<polygon points="${star(i * P, j * P, s * 0.42)}" fill="${inner[i % 2][j % 2]}" ${g}/>`;
  }
  return `url("data:image/svg+xml,${encodeURIComponent(svg + '</svg>')}")`;
}

export function applyTheme(name) {
  const t = THEMES[name] || THEMES.emeraude;
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--ink', t.ink);
  r.setProperty('--accent', t.accent);
  r.setProperty('--gold', t.gold);
  r.setProperty('--door', t.door);
  r.setProperty('--zellige', zellige(t.door, t.gold));
  r.setProperty('--zellige-soft', zellige(t.bg, t.door));
  r.setProperty('--fes', zelligeFes());
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t.door;
}
