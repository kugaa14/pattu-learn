// ONE-TIME generator: writes the English stroke data (capitals A-Z, digits 0-9, small letters a-z)
// into www/data/strokes.js, fitted to the Lexend Bold letter shapes. Tamil letters are kept as they are.
//   node tools/make-english.js          (all English letters and digits)
//   node tools/make-english.js 4 6 9    (only these; the others in strokes.js are kept as they are)
// Run it again only if the English font changes (then measure the new font first, see BOX and the numbers
// below). Fix one letter by hand with tools/stroke-maker.html instead.
//
// Order: as in the English tracing workbook (English writing.pdf). Letters with a stem and an arch (b, h, m, n, p, r)
// are "down the stem, then the arch"; a, d, g, q are "a c first, then the stem"; i and j get their dot last.
// One stroke per straight line: B, G, K/k, L, M (4), V/v (down, up), W/w (4), Y (3), Z/z (3).
// Lexend's capital I has bars (stem, then top bar, then bottom bar); J has a top bar and 1 a base (drawn last).
// The points only need to be roughly on the centre of the letter: the app fits them onto the font shape.
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'www', 'data', 'strokes.js');

const U = 12, BASE = 70;          // stroke grid: 1 unit = 12 font units, baseline at y = 70
const H = 80;                      // half the stem width of Lexend Bold (stems are about 160 units)
const r1 = (v) => Math.round(v * 10) / 10;

// ---------- capitals and digits: written in a unit box (u 0..1 left->right, v 0..1 top->bottom)
// arcU: angles in degrees, 0 = right, 90 = DOWN (screen direction)
function arcU(cx, cy, rx, ry, a0, a1) {
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 15));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}
const CU = (p) => [p, p];   // corner
// n points on the straight line from a (not included) to b
const lineU = (a, b, n) => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]);
const CAPS = {
  A: [[[0.5, 0], [0, 1]], [[0.5, 0], [1, 1]], [[0.2, 0.64], [0.8, 0.64]]],
  B: [[[0, 0], [0, 1]], [[0, 0], [0.6, 0], ...arcU(0.6, 0.24, 0.32, 0.24, -90, 90), [0, 0.48]], [[0, 0.48], [0.64, 0.48], ...arcU(0.64, 0.74, 0.36, 0.26, -90, 90), [0, 1]]],
  C: [arcU(0.5, 0.5, 0.5, 0.5, -40, -320)],
  D: [[[0, 0], [0, 1]], [[0, 0], [0.4, 0], ...arcU(0.4, 0.5, 0.6, 0.5, -90, 90), [0, 1]]],
  E: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0.5], [0.85, 0.5]], [[0, 1], [1, 1]]],
  F: [[[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0.5], [0.85, 0.5]]],
  G: [arcU(0.5, 0.5, 0.5, 0.5, -40, -360), [[1, 0.55], [0.55, 0.55]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  I: [[[0.5, 0], [0.5, 1]], [[0, 0], [1, 0]], [[0, 1], [1, 1]]],
  J: [[[0.72, 0], [0.72, 0.7], ...arcU(0.4, 0.7, 0.32, 0.3, 0, 165)], [[0.27, 0], [0.95, 0]]],
  K: [[[0, 0], [0, 1]], [[1, 0], [0.02, 0.56]], [[0.3, 0.38], [1, 1]]],
  L: [[[0, 0], [0, 1]], [[0, 1], [1, 1]]],
  M: [[[0, 0], [0, 1]], [[0, 0], [0.5, 0.72]], [[0.5, 0.72], [1, 0]], [[1, 0], [1, 1]]],
  N: [[[0, 0], [0, 1]], [[0, 0], [1, 1]], [[1, 1], [1, 0]]],
  O: [arcU(0.5, 0.5, 0.5, 0.5, -90, -450)],
  P: [[[0, 0], [0, 1]], [[0, 0], [0.6, 0], ...arcU(0.6, 0.27, 0.4, 0.27, -90, 90), [0, 0.54]]],
  Q: [arcU(0.5, 0.5, 0.5, 0.5, -90, -450), [[0.66, 0.72], [1.0, 1.12]]],
  R: [[[0, 0], [0, 1]], [[0, 0], [0.58, 0], ...arcU(0.58, 0.26, 0.4, 0.26, -90, 90), [0, 0.52]], [[0.42, 0.52], [1, 1]]],
  S: [[...arcU(0.5, 0.25, 0.45, 0.25, -25, -270), ...arcU(0.5, 0.75, 0.48, 0.25, -90, 155).slice(1)]],
  T: [[[0.5, 0], [0.5, 1]], [[0, 0], [1, 0]]],
  U: [[[0, 0], [0, 0.62], ...arcU(0.5, 0.62, 0.5, 0.38, 180, 0), [1, 0]]],
  V: [[[0, 0], [0.5, 1]], [[0.5, 1], [1, 0]]],
  W: [[[0, 0], [0.25, 1]], [[0.25, 1], [0.5, 0]], [[0.5, 0], [0.75, 1]], [[0.75, 1], [1, 0]]],
  X: [[[0, 0], [1, 1]], [[1, 0], [0, 1]]],
  Y: [[[0, 0], [0.5, 0.5]], [[1, 0], [0.5, 0.5]], [[0.5, 0.5], [0.5, 1]]],
  Z: [[[0, 0], [1, 0]], [[1, 0], [0, 1]], [[0, 1], [1, 1]]],
  0: [arcU(0.5, 0.5, 0.5, 0.5, -90, -450)],
  1: [[[0.1, 0.24], ...CU([0.5, 0]), [0.5, 1]], [[0, 1], [1, 1]]],
  2: [[...arcU(0.5, 0.28, 0.45, 0.28, -165, 25), ...CU([0, 1]), [1, 1]]],
  3: [[[0.06, 0], ...CU([0.9, 0]), ...CU([0.4, 0.42]), ...arcU(0.47, 0.7, 0.5, 0.29, -105, 150).slice(1)]],   // Lexend 3: flat top
  4: [[[0.72, 0], ...CU([0, 0.76]), [1, 0.76]], [[0.72, 0], [0.72, 1]]],   // corner at the bar's height: no kink
  5: [[[0.14, 0], ...CU([0.1, 0.46]), ...arcU(0.48, 0.7, 0.47, 0.3, -130, 150)], [[0.14, 0], [0.92, 0]]],
  // 6: down from the top, round the bowl anticlockwise; it ends at the bowl's top and the app joins it to the left stroke
  6: [[[0.72, 0.02], [0.5, 0.12], [0.3, 0.3], [0.15, 0.52], ...arcU(0.5, 0.7, 0.42, 0.3, 190, -90).slice(1)]],
  7: [[[0, 0], ...CU([1, 0]), [0.35, 1]]],
  8: [[...arcU(0.5, 0.25, 0.4, 0.25, -30, -270), ...arcU(0.5, 0.75, 0.48, 0.25, -90, 270).slice(1), ...arcU(0.5, 0.25, 0.4, 0.25, 90, -30).slice(1)]],
  // 9 (as in the tracing worksheets): from where the bowl meets the tail, left along the bottom, up and over the top,
  // down the right side and straight down the tail. The first point is written twice = "keep the start here"
  // (trace.js keepsStart): otherwise the app would carry the start on across the tail.
  9: [((a) => [a[0], ...a])(arcU(0.5, 0.3, 0.42, 0.3, 25, 375)).concat(lineU(arcU(0.5, 0.3, 0.42, 0.3, 375, 375)[0], [0.42, 1], 4))],
};
// Lexend Bold ink boxes at size 1000 (left, right, top) from Chrome measureText.
// Q uses the box of O (its tail goes outside the box on purpose).
const BOX = { 0: [31, 641, 719], 1: [83, 509, 719], 2: [16, 547, 719], 3: [16, 563, 719], 4: [16, 641, 719], 5: [31, 547, 719],
  6: [31, 563, 719], 7: [47, 531, 719], 8: [31, 563, 719], 9: [31, 563, 719], A: [0, 703, 703], B: [78, 656, 703], C: [31, 672, 719],
  D: [78, 734, 703], E: [78, 594, 703], F: [78, 578, 703], G: [31, 750, 719], H: [78, 703, 703], I: [63, 484, 703], J: [31, 609, 703],
  K: [78, 734, 703], L: [78, 578, 703], M: [78, 797, 703], N: [78, 719, 703], O: [31, 781, 719], P: [78, 625, 703], Q: [31, 781, 719],
  R: [78, 672, 703], S: [16, 594, 719], T: [31, 625, 703], U: [78, 688, 703], V: [0, 719, 703], W: [0, 1000, 703], X: [0, 719, 703],
  Y: [-16, 703, 703], Z: [47, 625, 703] };
const out = {};
for (const [ch, strokes] of Object.entries(CAPS)) {
  const [L, R, T] = BOX[ch];
  const x0 = L + H, x1 = R - H, y0 = T - H, y1 = H;     // font units, y up
  out[ch] = strokes.map((s) => s.map(([u, v]) => [r1((x0 + u * (x1 - x0)) / U), r1(BASE - (y0 + v * (y1 - y0)) / U)]));
}

// ---------- small letters: font units, x from the pen position, y UP from the baseline
const P = (x, y) => [r1(x / U), r1(BASE - y / U)];
const C = (x, y) => [P(x, y), P(x, y)];
function arc(cx, cy, rx, ry, a0, a1) {   // 0 = right, 90 = UP; a1 > a0 = anticlockwise
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 15));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return P(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  });
}
const line = (...pts) => pts.map(([x, y]) => P(x, y));
const dot = (x, y) => [P(x, y)];
// Lexend Bold: x-height 531 (round letters 547), ascender 750, descender -219/-234, i/j dot top 813.
// Line ends stop 70 inside the ink; stems are measured centres (e.g. b, h, k, n, p, r stem at x = 151).
const XT = 461, B0 = 70, AT = 680, DB = -149, DG = -164, DOT = 728, CY = 265, RY = 201;
// a d g q: the bowl measured in Lexend Bold (middle of the ink: left side, top, bottom, stem); the "c" starts
// and ends where the bowl runs into the stem (45 and -42 degrees), so its round ends do not stick out of the stem.
const LOWER = {
  a: [arc(311, 268, 199, 207, 45, 318), line([510, XT], [510, B0])],
  b: [line([149, AT], [149, B0]), arc(347, CY, 198, RY, 160, -160)],
  c: [arc(291, CY, 182, RY, 40, 320)],
  d: [arc(312, 266, 199, 208, 45, 318), line([511, AT], [511, B0])],
  e: [[...line([111, 276]), ...C(483, 276), ...arc(297, CY, 186, RY, 15, 322).slice(1)]],
  f: [line([380, 672], [320, 682], [252, 672], [204, 632], [187, 560], [185, B0]), line([76, XT], [370, XT])],
  g: [arc(318, 271, 205, 203, 45, 318), [...line([522, XT], [522, -40]), ...arc(330, -40, 192, 120, 0, -165).slice(1)]],
  h: [line([151, AT], [151, B0]), line([151, 300], [190, 410], [280, 467], [390, 462], [460, 410], [491, 330], [491, B0])],
  i: [line([162, XT], [162, B0]), dot(160, DOT)],
  j: [line([162, XT], [162, -60], [145, -120], [100, -150], [30, -150]), dot(164, DOT)],
  k: [line([151, AT], [151, B0]), line([545, XT], [175, 240]), line([260, 290], [555, B0])],
  l: [line([152, AT], [152, B0])],
  m: [line([150, XT], [150, B0]),
    line([150, 300], [180, 410], [250, 467], [340, 462], [420, 410], [484, 330], [484, B0]),
    line([484, 300], [515, 410], [585, 467], [675, 462], [755, 410], [819, 330], [819, B0])],
  n: [line([151, XT], [151, B0]), line([151, 300], [190, 410], [280, 467], [390, 462], [460, 410], [491, 330], [491, B0])],
  o: [arc(320, CY, 209, RY, 90, 450)],
  p: [line([151, XT], [151, DB]), arc(348, CY, 197, RY, 160, -160)],
  q: [arc(310, 267, 198, 206, 45, 318), line([506, XT], [506, DB])],
  r: [line([151, XT], [151, B0]), line([151, 300], [190, 410], [270, 467], [360, 467], [420, 450])],
  s: [[...arc(250, 372, 155, 95, 25, 270), ...arc(250, 160, 168, 96, 90, -150).slice(1)]],
  t: [line([195, 620], [195, B0]), line([86, XT], [331, XT])],
  u: [[...line([145, XT], [145, 210]), ...arc(317, 210, 172, 146, 180, 360).slice(1), ...line([489, XT])], line([489, XT], [489, B0])],
  v: [line([90, XT], [297, B0]), line([297, B0], [504, XT])],
  w: [line([90, XT], [245, B0]), line([245, B0], [414, 400]), line([414, 400], [583, B0]), line([583, B0], [738, XT])],
  x: [line([96, XT], [514, B0]), line([514, XT], [96, B0])],
  y: [line([119, XT], [318, 80]), line([545, XT], [219, DG])],
  z: [line([117, XT], [430, XT]), line([430, XT], [117, B0]), line([117, B0], [430, B0])],
};
Object.assign(out, LOWER);
const only = process.argv.slice(2);
if (only.length) for (const k of Object.keys(out)) if (!only.includes(k)) delete out[k];

// ---------- write: replace only the English letters and digits in strokes.js
let text = fs.readFileSync(OUT, 'utf8');
const nl = text.includes('\r\n') ? '\r\n' : '\n';
if (only.length) {   // replace those lines where they are
  for (const [ch, s] of Object.entries(out)) {
    const line = `STROKES[${JSON.stringify(ch)}] = ${JSON.stringify(s)};`;
    const re = new RegExp('^STROKES\\[' + JSON.stringify(ch).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\] = .*$', 'm');
    text = re.test(text) ? text.replace(re, line) : text.replace(/\s*$/, '') + nl + line + nl;
  }
} else {
  text = text.replace(/^STROKES\["[A-Za-z0-9]"\] = .*\r?\n/gm, '');
  const add = Object.entries(out).map(([ch, s]) => `STROKES[${JSON.stringify(ch)}] = ${JSON.stringify(s)};`).join(nl);
  text = text.replace(/\s*$/, '') + nl + add + nl;
}
fs.writeFileSync(OUT, text);
console.log('strokes.js: ' + Object.keys(out).length + ' English letters and digits (Lexend Bold)');
