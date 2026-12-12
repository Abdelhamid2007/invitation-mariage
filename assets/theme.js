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
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t.door;
}
