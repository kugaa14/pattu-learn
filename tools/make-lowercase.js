// ONE-TIME generator: adds the small English letters a-z to www/data/strokes.js
// (replaces only a-z; every other letter in strokes.js is kept as it is).
//   node tools/make-lowercase.js
// Standard school print order (Sri Lankan / UK): letters with a stem and an arch (b, h, m, n, p, r)
// are "down the stem, then the arch", so the finger never has to go back over a line.
// Points are in Andika Bold font units at size 1000: x from the pen position, y UP from the baseline.
// They only need to be roughly on the centre of the letter: the app fits them onto the font shape.
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'www', 'data', 'strokes.js');

const U = 12, BASE = 70;
const r1 = (v) => Math.round(v * 10) / 10;
const P = (x, y) => [r1(x / U), r1(BASE - y / U)];          // font units -> stroke grid
const C = (x, y) => [P(x, y), P(x, y)];                      // a sharp corner
// arc around (cx, cy), angles in degrees, 0 = right, 90 = up; a1 > a0 = anticlockwise
function arc(cx, cy, rx, ry, a0, a1) {
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) / 15));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return P(cx + rx * Math.cos(a), cy + ry * Math.sin(a));
  });
}
const line = (...pts) => pts.map(([x, y]) => P(x, y));
const dot = (x, y) => [P(x, y)];

// x-height letters run from y = 45 (baseline) to y = 455; tall stems start at y = 726; tails go to -175.
const LOWER = {
  a: [arc(296, 250, 181, 206, 80, 400), line([477, 458], [477, 110], [505, 45], [555, 25])],
  b: [line([115, 726], [115, 40]), arc(305, 250, 190, 206, 160, -160)],
  c: [arc(262, 250, 165, 206, 40, 320)],
  d: [arc(320, 250, 205, 206, 35, 325), line([526, 726], [526, 40])],
  e: [[...line([100, 270]), ...C(428, 270), ...arc(266, 250, 166, 206, 15, 322).slice(1)]],
  f: [line([400, 730], [330, 760], [255, 752], [198, 712], [175, 640], [172, 40]), line([66, 470], [385, 470])],
  g: [arc(289, 250, 174, 206, 80, 400), [...line([463, 458], [463, -60]), ...arc(296, -60, 167, 114, 0, -165).slice(1)]],
  h: [line([115, 726], [115, 40]), line([115, 330], [165, 415], [255, 456], [365, 448], [450, 395], [479, 310], [479, 40])],
  i: [line([156, 455], [156, 40]), dot(158, 690)],
  j: [line([198, 455], [198, -80], [178, -140], [128, -170], [55, -172], [-35, -150]), dot(200, 690)],
  k: [line([115, 726], [115, 40]), [...line([495, 465]), ...C(135, 235), ...line([515, 40])]],
  l: [line([156, 726], [156, 40])],
  m: [line([115, 455], [115, 40]),
    line([115, 330], [150, 410], [215, 455], [300, 452], [385, 400], [422, 320], [422, 40]),
    line([422, 330], [460, 410], [525, 455], [610, 452], [695, 400], [729, 320], [729, 40])],
  n: [line([115, 455], [115, 40]), line([115, 330], [165, 415], [255, 456], [365, 448], [450, 395], [479, 310], [479, 40])],
  o: [arc(281, 250, 182, 206, 90, 450)],
  p: [line([115, 455], [115, -190]), arc(305, 250, 190, 206, 160, -160)],
  q: [arc(297, 250, 182, 206, 80, 400), line([479, 458], [479, -190])],
  r: [line([115, 455], [115, 40]), line([115, 330], [160, 410], [235, 455], [325, 460], [425, 440])],
  s: [[...arc(258, 350, 150, 104, 25, 270), ...arc(258, 148, 168, 104, 90, -150).slice(1)]],
  t: [line([165, 606], [165, 130], [190, 70], [262, 46], [365, 58]), line([66, 470], [375, 470])],
  u: [[...line([131, 455], [131, 175]), ...arc(320, 175, 189, 130, 180, 360).slice(1), ...line([509, 455])], line([510, 455], [510, 40])],
  v: [[...line([62, 445]), ...C(273, 50), ...line([485, 445])]],
  w: [[...line([80, 445]), ...C(235, 50), ...C(383, 390), ...C(531, 50), ...line([686, 445])]],
  x: [line([85, 445], [494, 45]), line([494, 445], [85, 45])],
  y: [line([58, 445], [272, 70]), line([473, 445], [232, -110], [170, -170], [70, -178])],
  z: [[...line([112, 445]), ...C(420, 445), ...C(110, 55), ...line([430, 55])]],
};

let text = fs.readFileSync(OUT, 'utf8');
text = text.replace(/^STROKES\["[a-z]"\] = .*\r?\n/gm, '');
const nl = text.includes('\r\n') ? '\r\n' : '\n';
const add = Object.entries(LOWER).map(([ch, s]) => `STROKES[${JSON.stringify(ch)}] = ${JSON.stringify(s)};`).join(nl);
text = text.replace(/\s*$/, '') + nl + add + nl;
fs.writeFileSync(OUT, text);
console.log('strokes.js: added ' + Object.keys(LOWER).length + ' small letters');
