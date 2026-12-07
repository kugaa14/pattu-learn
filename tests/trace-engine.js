// Simulated finger tracing against the real stroke data: checks hints, progress and stars.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ctx = vm.createContext({ window: {}, globalThis: {} });
ctx.window = ctx; // stroke-core attaches to window
for (const f of ['www/js/stroke-core.js', 'www/data/config.js', 'www/data/strokes.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });
}
const { StrokeCore, STROKES, CONFIG } = ctx;
const T = CONFIG.tracing.normal;
const make = (ch) => new StrokeCore.Tracer(STROKES[ch], { track: T.trackWidth, offTrack: T.offTrack, rules: CONFIG.stars });

let failures = 0, checks = 0;
function check(name, cond, extra) { checks++; if (!cond) { failures++; console.log('  FAIL ' + name + (extra ? ' ' + JSON.stringify(extra) : '')); } }

// Move the finger along a stroke from s0 to s1 (grid units), optional sideways wobble.
function drag(t, st, s0, s1, wobble) {
  const n = Math.ceil(Math.abs(s1 - s0) / 0.8);
  let hint = null;
  for (let i = 1; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    const { p, dir } = StrokeCore.pointAt(st, s);
    const w = wobble ? wobble(i) : 0;
    const r = t.move([p[0] - Math.sin(dir) * w, p[1] + Math.cos(dir) * w]);
    if (r.hint) hint = hint || r.hint;
    if (r.letterDone) break;
  }
  return hint;
}
function traceCorrect(t, wobble) {
  while (!t.done) {
    const k = t.idx, st = t.strokes[k];
    const r = t.down(st.start);
    if (r.hint) return 'unexpected hint ' + r.hint + ' at stroke ' + (k + 1);
    if (!st.dot) drag(t, st, 0, st.len, wobble);
    t.up();
    if (t.idx === k && !t.done) return 'stroke ' + (k + 1) + ' did not finish';
  }
  return null;
}

const LETTERS = Object.keys(STROKES);
// 1. correct tracing of every letter finishes with 3 stars
for (const ch of LETTERS) {
  const t = make(ch);
  const err = traceCorrect(t);
  check(`${ch}: correct tracing finishes`, !err, err);
  check(`${ch}: correct tracing gets 3 stars`, t.result().stars === 3, t.result());
}
// 2. a slightly wobbly hand still counts as on the track
for (const ch of ['அ', 'இ', 'உ', 'ஔ', 'G', 'S', '8']) {
  const t = make(ch);
  traceCorrect(t, (i) => Math.sin(i / 3) * T.trackWidth * 0.3);
  check(`${ch}: wobbly tracing gets 3 stars`, t.done && t.result().stars === 3, t.result());
}
// 3. starting at the wrong end of stroke 1 -> "start from the other end", 1 star lost
for (const ch of ['அ', 'இ', 'உ', 'எ', 'A', 'L', '7']) {
  const t = make(ch);
  const st = t.strokes[0];
  const r = t.down(st.end);
  check(`${ch}: reversed start hint`, r.hint === 'otherEnd', r);
  // trying to drag backwards from the end gives no progress
  drag(t, st, st.len, 0);
  check(`${ch}: reversed drag makes no progress`, t.idx === 0 && t.s === 0);
  t.up();
  traceCorrect(t);
  check(`${ch}: reversed then correct = 2 stars`, t.done && t.result().stars === 2, t.result());
}
// 4. starting with stroke 2 -> "first do number 1"
for (const ch of ['அ', 'ஆ', 'எ', 'ஐ', 'க', 'E', 'H', '4']) {
  const t = make(ch);
  const r = t.down(t.strokes[1].start);
  const sameSpot = StrokeCore.dist(t.strokes[1].start, t.strokes[0].start) < t.startR || StrokeCore.dist(t.strokes[1].start, t.strokes[0].end) < t.startR;
  if (sameSpot) continue;   // stroke 2 starts where stroke 1 starts/ends: not a clear wrong-order touch
  check(`${ch}: wrong order hint`, r.hint === 'wrongOrder' && r.n === 1, r);
  t.up();
  traceCorrect(t);
  check(`${ch}: wrong order then correct = 2 stars`, t.done && t.result().stars === 2, t.result());
}
// 5. lifting the finger mid-stroke: the stop point blinks, continuing from there works, no star lost
for (const ch of ['அ', 'இ', 'ஔ', 'O', 'S', '3']) {
  const t = make(ch);
  const st = t.strokes[0];
  t.down(st.start);
  drag(t, st, 0, st.len * 0.5);
  t.up();
  const stopAt = t.s;
  check(`${ch}: lifted at half way`, stopAt > st.len * 0.35 && stopAt < st.len * 0.65, { stopAt, len: st.len });
  const rp = t.resumePoint();
  // touching the start again is not accepted
  const again = t.down(st.start);
  check(`${ch}: touching the old start after lifting -> blinking dot hint`, again.hint === 'startAtDot', again);
  t.up();
  const r = t.down(rp);
  check(`${ch}: resuming at the stop point works`, r.ok === true, r);
  drag(t, st, stopAt, st.len);
  t.up();
  traceCorrect(t);
  check(`${ch}: lifted finger still 3 stars`, t.done && t.result().stars === 3, t.result());
}
// 6. skipping ahead is not allowed: jumping to the end of the stroke does not finish it
for (const ch of ['அ', 'இ', 'C']) {
  const t = make(ch);
  const st = t.strokes[0];
  t.down(st.start);
  t.move(StrokeCore.pointAt(st, st.len).p);
  check(`${ch}: jumping to the end does not finish the stroke`, t.idx === 0 && t.s < st.len * 0.5, { s: t.s });
}
// 7. wandering far off the track: hint, progress stops, star lost; very messy = 1 star (never 0)
{
  const t = make('அ');
  const st = t.strokes[0];
  t.down(st.start);
  drag(t, st, 0, st.len * 0.3);
  const s0 = t.s;
  const p = StrokeCore.pointAt(st, t.s).p;
  const r = t.move([p[0] + 40, p[1] + 40]);
  check('wander: stay on the line hint', r.hint === 'stayOnLine', r);
  check('wander: progress never jumps past the look-ahead window', t.s - s0 <= t.look, { moved: t.s - s0 });
  const s1 = t.s; t.move([p[0] + 60, p[1] + 10]); t.move([p[0] + 70, p[1] + 50]);
  check('wander: no progress while far off', t.s === s1);
  t.move(p);
  drag(t, st, t.s, st.len);
  t.up();
  traceCorrect(t);
  check('wander: lost at least 1 star', t.done && t.result().stars <= 2 && t.result().mistakes === 1, t.result());
}
{
  const t = make('இ');
  traceCorrect(t, (i) => (i % 2 ? 1 : -1) * T.trackWidth * 1.6);   // zig-zag far outside most of the time
  const r = t.result();
  check('messy: at least 1 star, never 0', r.stars >= 1 && r.stars <= 1 + 0, r);
}
// 8. stars rule table
const S = (m, o) => StrokeCore.stars(m, o, CONFIG.stars);
check('stars 0 mistakes 0% = 3', S(0, 0) === 3);
check('stars 1 mistake = 2', S(1, 0.1) === 2);
check('stars 25% off = 2', S(0, 0.25) === 2);
check('stars 1 mistake + 25% off = 1', S(1, 0.25) === 1);
check('stars 3 mistakes = 1', S(3, 0) === 1);
check('stars 45% off = 1', S(0, 0.45) === 1);
check('stars never 0', S(9, 0.9) === 1);

// 9. shape match: size and position do not matter, wobble costs a little, scribbles score low
{
  const M = (d, ch) => StrokeCore.shapeMatch(d, STROKES[ch], CONFIG.match.tolerance);
  const warp = (strokes, scale, rel, shift) => {
    const b = StrokeCore.bbox(strokes), n = rel * Math.max(b.x1 - b.x0, b.y1 - b.y0) * scale;
    return strokes.map((s, j) => StrokeCore.smooth(s, 1).map(([x, y], i) => [x * scale + shift + n * Math.sin(i * 0.13 + j), y * scale + n * Math.cos(i * 0.11 + j * 2)]));
  };
  for (const ch of LETTERS) {
    check(`match ${ch}: exact = 100`, M(STROKES[ch].map((s) => StrokeCore.smooth(s, 1)), ch) === 100);
    check(`match ${ch}: bigger and moved >= 95`, M(warp(STROKES[ch], 1.6, 0.01, 40), ch) >= 95, M(warp(STROKES[ch], 1.6, 0.01, 40), ch));
  }
  let wob = 0; for (const ch of LETTERS) wob += M(warp(STROKES[ch], 1, 0.03, 0), ch);
  check('match: small wobble averages >= 90', wob / LETTERS.length >= 90, wob / LETTERS.length);
  const sc = [[]]; for (let i = 0; i < 400; i++) sc[0].push([50 + 40 * Math.sin(i * 0.37), 40 + 35 * Math.cos(i * 0.23)]);
  check('match: scribble < pass', M(sc, 'ஆ') < CONFIG.match.pass, M(sc, 'ஆ'));
  check('match: only half of ஆ < pass', M([StrokeCore.smooth(STROKES['ஆ'][0], 1).slice(0, 40)], 'ஆ') < CONFIG.match.pass);
  check('match: nothing = 0', M([], 'ஆ') === 0);
  const SS = (d, ch) => StrokeCore.shapeScore(d, STROKES[ch], CONFIG.match.tolerance);
  // i, j: the missing stroke is the dot; u: the stem lies on top of stroke 1. The current shape match
  // cannot see these (it is switched off: CONFIG.match.on = false, waiting for a better method).
  const MATCH_BLIND = ['i', 'j', 'u'];
  for (const ch of LETTERS) if (STROKES[ch].length > 1 && !MATCH_BLIND.includes(ch)) {
    const missing = STROKES[ch].slice(0, -1).map((s) => StrokeCore.smooth(s, 1));
    check(`match ${ch}: last stroke missing is not finished`, SS(missing, ch).strokeMin < 0.8, SS(missing, ch).strokeMin);
  }
  check('match: whole letter, each stroke covered', SS(STROKES['ஆ'].map((s) => StrokeCore.smooth(s, 1)), 'ஆ').strokeMin === 1);
}

if (failures) { console.log(`trace-engine: FAIL (${failures} of ${checks} checks)`); process.exit(1); }
console.log(`trace-engine: OK (${checks} checks, ${LETTERS.length} letters)`);
