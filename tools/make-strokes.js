// ONE-TIME generator for www/data/strokes.js.
//   node tools/make-strokes.js --force
// WARNING: running it again OVERWRITES www/data/strokes.js (and any corrections you pasted in
// from the stroke maker). Normally you edit strokes.js directly instead.
//
// Tamil: converted from reference/stroke_data.json (the data behind the Tamil tracing PDFs:
//        same stroke order, start points and directions as the printed pages).
// English capitals and digits: standard school print order, written below and fitted to the
//        Andika Bold letter shapes (measured in Chrome).
//
// Grid: every letter uses the same grid as the font: 1 unit = 12 font units at size 1000
// (so 100 units = 1.2 em), x from the pen position, y down, baseline at y = 70.
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'www', 'data', 'strokes.js');
if (fs.existsSync(OUT) && !process.argv.includes('--force') && fs.readFileSync(OUT, 'utf8').includes('STROKES[')) {
  console.log('strokes.js already has data. Use --force to overwrite it.'); process.exit(1);
}
const U = 12, BASE = 70;
const g = (fx, fy) => [fx / U, BASE + fy / U];
const r1 = (v) => Math.round(v * 10) / 10;

// Ramer-Douglas-Peucker simplification (keeps the shape within eps grid units)
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let best = -1, bi = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9;
    const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / L;
    if (d > best) { best = d; bi = i; }
  }
  if (best <= eps) return [a, b];
  return rdp(pts.slice(0, bi + 1), eps).slice(0, -1).concat(rdp(pts.slice(bi), eps));
}

const out = {};

// ---------- Tamil (from the reference data)
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'reference', 'stroke_data.json'), 'utf8'));
for (const [ch, v] of Object.entries(ref)) {
  if (ch.startsWith('_')) continue;
  out[ch] = v.strokes.map((s) => {
    if (s.type === 'dot') return [g(...s.at).map(r1)];
    // a tiny closed path (the dots of ஃ) becomes one dot to tap
    const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
    if (Math.max(...xs) - Math.min(...xs) < 320 && Math.max(...ys) - Math.min(...ys) < 320) {
      return [g((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2).map(r1)];
    }
    return rdp(s.points.map((p) => g(p[0], p[1])), 0.3).map((p) => p.map(r1));
  });
}

// ---------- English capitals and digits
// Written in a unit box: u 0..1 left->right, v 0..1 top->bottom (centre line of the stroke).
// A repeated point = sharp corner.  arc(cx, cy, rx, ry, fromDeg, toDeg): 0 = right, 90 = down.
function arc(cx, cy, rx, ry, a0, a1) {
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 15));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}
const C = (p) => [p, p];   // corner
const EN = {
  A: [[[0.5, 0], [0, 1]], [[0.5, 0], [1, 1]], [[0.2, 0.64], [0.8, 0.64]]],
  B: [[[0, 0], [0, 1]], [[0, 0], [0.6, 0], ...arc(0.6, 0.24, 0.32, 0.24, -90, 90), ...C([0, 0.48]), [0.64, 0.48], ...arc(0.64, 0.74, 0.36, 0.26, -90, 90), [0, 1]]],
  C: [arc(0.5, 0.5, 0.5, 0.5, -40, -320)],
  D: [[[0, 0], [0, 1]], [[0, 0], [0.4, 0], ...arc(0.4, 0.5, 0.6, 0.5, -90, 90), [0, 1]]],
  E: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0.5], [0.85, 0.5]], [[0, 1], [1, 1]]],
  F: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0.5], [0.85, 0.5]]],
  G: [[...arc(0.5, 0.5, 0.5, 0.5, -40, -360), ...C([1, 0.55]), [0.55, 0.55]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]], [[0, 0], [1, 0]], [[0, 1], [1, 1]]],
  J: [[[0.8, 0], [0.8, 0.68], ...arc(0.43, 0.68, 0.37, 0.32, 0, 165)]],
  K: [[[0, 0], [0, 1]], [[1, 0], [0.02, 0.56]], [[0.3, 0.38], [1, 1]]],
  L: [[[0, 0], ...C([0, 1]), [1, 1]]],
  M: [[[0, 0], [0, 1]], [[0, 0], ...C([0.5, 0.72]), [1, 0]], [[1, 0], [1, 1]]],
  N: [[[0, 0], [0, 1]], [[0, 0], [1, 1]], [[1, 1], [1, 0]]],
  O: [arc(0.5, 0.5, 0.5, 0.5, -90, -450)],
  P: [[[0, 0], [0, 1]], [[0, 0], [0.6, 0], ...arc(0.6, 0.27, 0.4, 0.27, -90, 90), [0, 0.54]]],
  Q: [arc(0.5, 0.5, 0.5, 0.5, -90, -450), [[0.55, 0.72], [1, 1.14]]],
  R: [[[0, 0], [0, 1]], [[0, 0], [0.58, 0], ...arc(0.58, 0.26, 0.4, 0.26, -90, 90), [0, 0.52]], [[0.42, 0.52], [1, 1]]],
  S: [[...arc(0.5, 0.25, 0.45, 0.25, -25, -270), ...arc(0.5, 0.75, 0.48, 0.25, -90, 155).slice(1)]],
  T: [[[0.5, 0], [0.5, 1]], [[0, 0], [1, 0]]],
  U: [[[0, 0], [0, 0.62], ...arc(0.5, 0.62, 0.5, 0.38, 180, 0), [1, 0]]],
  V: [[[0, 0], ...C([0.5, 1]), [1, 0]]],
  W: [[[0, 0], ...C([0.25, 1]), ...C([0.5, 0.3]), ...C([0.75, 1]), [1, 0]]],
  X: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]],
  Y: [[[0, 0], [0.5, 0.5]], [[1, 0], ...C([0.5, 0.5]), [0.5, 1]]],
  Z: [[[0, 0], ...C([1, 0]), ...C([0, 1]), [1, 1]]],
  0: [arc(0.5, 0.5, 0.5, 0.5, -90, -450)],
  1: [[[0.15, 0.22], ...C([0.55, 0]), [0.55, 1]]],
  2: [[...arc(0.5, 0.28, 0.45, 0.28, -165, 25), ...C([0, 1]), [1, 1]]],
  3: [[...arc(0.48, 0.26, 0.44, 0.26, -150, 90), ...arc(0.48, 0.75, 0.5, 0.25, -90, 150).slice(1)]],
  4: [[[0.72, 0], ...C([0, 0.68]), [1, 0.68]], [[0.72, 0], [0.72, 1]]],
  5: [[[0.14, 0], ...C([0.1, 0.46]), ...arc(0.48, 0.7, 0.47, 0.3, -130, 150)], [[0.14, 0], [0.92, 0]]],
  6: [[[0.88, 0.04], [0.45, 0.12], [0.12, 0.42], ...arc(0.5, 0.7, 0.42, 0.3, 180, -180)]],
  7: [[[0, 0], ...C([1, 0]), [0.35, 1]]],
  8: [[...arc(0.5, 0.25, 0.4, 0.25, -30, -270), ...arc(0.5, 0.75, 0.48, 0.25, -90, 270).slice(1), ...arc(0.5, 0.25, 0.4, 0.25, 90, -30).slice(1)]],
  9: [[...arc(0.5, 0.3, 0.42, 0.3, 0, -360), ...C([0.92, 0.3]), [0.92, 1]]],
};
// Andika Bold ink boxes at size 1000 (left, right, top) from Chrome measureText; centre line inset by half a stem.
const BOX = { 0: [31, 563, 734], 1: [94, 531, 719], 2: [63, 547, 734], 3: [47, 563, 734], 4: [31, 578, 719], 5: [47, 547, 719],
  6: [47, 578, 734], 7: [47, 563, 719], 8: [31, 563, 734], 9: [31, 563, 734], A: [16, 688, 719], B: [63, 609, 719], C: [31, 625, 734],
  D: [63, 672, 719], E: [63, 547, 719], F: [63, 531, 719], G: [31, 656, 734], H: [63, 656, 719], I: [63, 438, 719], J: [16, 422, 719],
  K: [63, 672, 719], L: [63, 531, 719], M: [63, 828, 719], N: [63, 672, 719], O: [31, 688, 734], P: [63, 594, 719], Q: [31, 750, 734],
  R: [63, 656, 719], S: [31, 563, 734], T: [16, 594, 719], U: [63, 641, 719], V: [0, 703, 719], W: [16, 1016, 719], X: [16, 641, 719],
  Y: [0, 656, 719], Z: [31, 578, 719] };
const HALF = 66;
for (const [ch, strokes] of Object.entries(EN)) {
  const [L, R, T] = BOX[ch];
  const x0 = L + HALF, x1 = R - HALF, y0 = -T + HALF, y1 = -HALF;
  out[ch] = strokes.map((s) => s.map(([u, v]) => g(x0 + u * (x1 - x0), y0 + v * (y1 - y0)).map(r1)));
}

// ---------- write
const lines = Object.entries(out).map(([ch, strokes]) => `STROKES[${JSON.stringify(ch)}] = ${JSON.stringify(strokes)};`);
fs.writeFileSync(OUT, `// Stroke order for every letter that has guided tracing.
// STROKES['அ'] = [ stroke1, stroke2, ... ]  in writing order.
// A stroke = list of points [x, y] from its start to its end. One point = a dot (tap it).
// A point repeated twice in a row = a sharp corner; other points are joined by smooth curves.
// Grid (same for every letter): 1 unit = 1/100 of 1.2 em; x from the pen position, y down, baseline at y = 70.
// Tamil comes from reference/stroke_data.json (the tracing PDFs). Fix a letter with tools/stroke-maker.html.
window.STROKES = {};
var STROKES = window.STROKES;
${lines.join('\n')}
`);
console.log('strokes.js: ' + Object.keys(out).length + ' letters, ' + (fs.statSync(OUT).size / 1024).toFixed(0) + ' KB');
