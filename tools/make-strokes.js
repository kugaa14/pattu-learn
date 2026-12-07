// ONE-TIME generator for www/data/strokes.js.
//   node tools/make-strokes.js --force
// WARNING: running it again OVERWRITES www/data/strokes.js (and any corrections you pasted in
// from the stroke maker). Normally you edit strokes.js directly instead.
//
// Tamil: converted from reference/stroke_data.json (the data behind the Tamil tracing PDFs:
//        same stroke order, start points and directions as the printed pages).
// English: NOT here any more. tools/make-english.js writes A-Z, 0-9 and a-z (Lexend Bold).
//        After running this file, run  node tools/make-english.js  too.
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
    // a tiny CLOSED path (the dots of ஃ) becomes one dot to tap; short open strokes (க, ங, த) stay strokes
    const xs = s.points.map((p) => p[0]), ys = s.points.map((p) => p[1]);
    const P = s.points, closed = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 40;
    if (closed && Math.max(...xs) - Math.min(...xs) < 320 && Math.max(...ys) - Math.min(...ys) < 320) {
      return [g((Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2).map(r1)];
    }
    return rdp(s.points.map((p) => g(p[0], p[1])), 0.3).map((p) => p.map(r1));
  });
}

// English capitals, digits and small letters: see tools/make-english.js (fitted to Lexend Bold).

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
