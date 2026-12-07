// Stroke-order tracing logic, without any drawing (so it can be tested in Node).
// All positions are in grid units (see data/strokes.js).
//
//   const t = new StrokeCore.Tracer(STROKES['அ'], { track: 11, offTrack: 1.5 });
//   t.down(p) / t.move(p) / t.up()   ->  { hint: 'wrongOrder' | 'otherEnd' | 'startAtDot' | 'stayOnLine', ... }
//   t.idx (current stroke), t.s (how far along it), t.done, t.result()
(function (root) {
  'use strict';
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // Smooth a stroke: Catmull-Rom through the points; a repeated point is a sharp corner.
  function smooth(points, step) {
    step = step || 1;
    if (points.length === 1) return [points[0].slice()];
    // split into runs at corners
    const runs = [[points[0]]];
    for (let i = 1; i < points.length; i++) {
      const p = points[i], prev = points[i - 1];
      if (p[0] === prev[0] && p[1] === prev[1]) { runs.push([p]); continue; }
      runs[runs.length - 1].push(p);
    }
    const out = [];
    for (const run of runs) {
      if (run.length === 1) { if (!out.length) out.push(run[0].slice()); continue; }
      for (let i = 0; i < run.length - 1; i++) {
        const p1 = run[i], p2 = run[i + 1];
        // end points: mirror the neighbour, so the curve leaves/arrives straight
        const p0 = run[i - 1] || [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
        const p3 = run[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
        // centripetal Catmull-Rom: no overshoot or loops where short and long segments meet
        const tj = (a, b) => Math.max(1e-4, Math.sqrt(dist(a, b)));
        const t1 = tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
        const n = Math.max(1, Math.ceil(dist(p1, p2) / step));
        const lerp = (a, b, ta, tb, t) => { const u = (t - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
        for (let k = i === 0 && out.length ? 1 : 0; k < n; k++) {
          const t = t1 + ((t2 - t1) * k) / n;
          const A1 = lerp(p0, p1, 0, t1, t), A2 = lerp(p1, p2, t1, t2, t), A3 = lerp(p2, p3, t2, t3, t);
          const B1 = lerp(A1, A2, 0, t2, t), B2 = lerp(A2, A3, t1, t3, t);
          out.push(lerp(B1, B2, t1, t2, t));
        }
      }
      out.push(run[run.length - 1].slice());
    }
    return out;
  }

  // A stroke ready for tracing: dense points + running length.
  function prepare(points) {
    const pts = smooth(points, 1);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]));
    return { pts, cum, len: cum[cum.length - 1], dot: pts.length === 1, start: pts[0], end: pts[pts.length - 1] };
  }

  // Point at distance s along a prepared stroke (and the direction there).
  function pointAt(st, s) {
    if (st.dot) return { p: st.start, dir: 0 };
    const { pts, cum } = st;
    s = Math.max(0, Math.min(st.len, s));
    let i = 1;
    while (i < cum.length - 1 && cum[i] < s) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    const t = Math.min(1, Math.max(0, (s - cum[i - 1]) / seg));
    const a = pts[i - 1], b = pts[i];
    return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  function dirAt(st, s) {
    if (st.dot) return 0;
    const a = pointAt(st, Math.max(0, s)).p, b = pointAt(st, Math.min(st.len, s + 2)).p;
    return Math.atan2(b[1] - a[1], b[0] - a[0]);
  }

  // Nearest point on the stroke between distances s0 and s1. Returns { s, d }.
  function project(st, p, s0, s1) {
    const { pts, cum } = st;
    let best = { s: s0, d: Infinity };
    for (let i = 1; i < pts.length; i++) {
      if (cum[i] < s0 || cum[i - 1] > s1) continue;
      const a = pts[i - 1], b = pts[i];
      const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
      let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
      t = Math.max(0, Math.min(1, t));
      let s = cum[i - 1] + t * (cum[i] - cum[i - 1]);
      s = Math.max(s0, Math.min(s1, s));
      const q = pointAt(st, s).p;
      const d = dist(q, p);
      if (d < best.d) best = { s, d };
    }
    return best;
  }

  // Default star rule (the app passes CONFIG.stars).
  function stars(mistakes, offRatio, rules) {
    const r = rules || { offTrackLose1: 0.2, offTrackLose2: 0.4, mistakesLose2: 3 };
    let s = 3;
    if (mistakes > 0) s--;
    if (offRatio > r.offTrackLose1) s--;
    if (mistakes >= r.mistakesLose2 || offRatio > r.offTrackLose2) s--;
    return Math.max(1, s);
  }

  // opts: track (track width, grid units), offTrack (how far outside still counts, x half width), rules (star rules)
  function Tracer(strokes, opts) {
    opts = opts || {};
    this.strokes = strokes.map(prepare);
    const w = opts.track || 11;
    this.tol = (w / 2) * (opts.offTrack || 1.5);   // on the track
    this.startR = Math.max(w * 0.9, 7);              // how close to the blinking dot a touch must be
    this.far = w * 2.2;                              // wandering this far stops progress
    this.look = w * 1.6;                             // how far ahead progress may jump (no skipping)
    this.endTol = w * 0.45;                          // this close to the end = stroke finished
    this.rules = opts.rules;
    this.idx = 0; this.s = 0; this.drawing = false; this.done = false;
    this.mistakes = 0; this.drawLen = 0; this.offLen = 0;
    this.wandered = false; this.last = null;
  }
  Tracer.prototype.current = function () { return this.strokes[this.idx]; };
  // Where the child must (re)start: the blinking point.
  Tracer.prototype.resumePoint = function () {
    const st = this.current();
    return st ? pointAt(st, this.s).p : null;
  };
  Tracer.prototype.down = function (p) {
    if (this.done) return {};
    const st = this.current();
    this.last = p;
    if (dist(p, this.resumePoint()) <= this.startR) {
      this.drawing = true; this.wandered = false;
      if (st.dot) return this.finishStroke(p);
      return { ok: true };
    }
    this.drawing = false;
    if (this.s === 0 && !st.dot && dist(p, st.end) <= this.startR) {
      this.mistakes++;
      return { hint: 'otherEnd', at: st.start };
    }
    for (let j = this.idx + 1; j < this.strokes.length; j++) {
      if (dist(p, this.strokes[j].start) <= this.startR) {
        this.mistakes++;
        return { hint: 'wrongOrder', n: this.idx + 1, at: this.resumePoint() };
      }
    }
    return { hint: 'startAtDot', at: this.resumePoint() };
  };
  Tracer.prototype.move = function (p) {
    if (this.done || !this.drawing || !this.last) { this.last = p; return { onTrack: false, idle: true }; }
    const from = this.last;
    const d = dist(from, p);
    const steps = Math.max(1, Math.ceil(d / (this.tol * 0.5)));
    let out = { onTrack: true };
    for (let i = 1; i <= steps && this.drawing; i++) {
      const q = [from[0] + ((p[0] - from[0]) * i) / steps, from[1] + ((p[1] - from[1]) * i) / steps];
      const r = this.step(q, d / steps);
      if (!r.onTrack) out.onTrack = false;
      if (r.hint) out.hint = r.hint;
      if (r.strokeDone) out.strokeDone = true;
      if (r.letterDone) { out.letterDone = true; break; }
    }
    this.last = p;
    return out;
  };
  Tracer.prototype.step = function (q, segLen) {
    const st = this.current();
    this.drawLen += segLen;
    const pr = project(st, q, Math.max(0, this.s - this.look * 0.5), Math.min(st.len, this.s + this.look));
    if (pr.d <= this.tol) {
      this.wandered = false;
      // progress follows the finger; it may not run ahead much faster than the finger moves
      if (pr.s > this.s) this.s = Math.min(pr.s, this.s + segLen * 2 + 1);
      if (this.s >= st.len - this.endTol) return this.finishStroke(q);
      return { onTrack: true };
    }
    this.offLen += segLen;
    if (pr.d > this.far && !this.wandered) {
      this.wandered = true;
      this.mistakes++;
      return { onTrack: false, hint: 'stayOnLine' };
    }
    return { onTrack: false };
  };
  Tracer.prototype.finishStroke = function (p) {
    this.s = 0;
    this.idx++;
    if (this.idx >= this.strokes.length) {
      this.done = true; this.drawing = false;
      return { onTrack: true, strokeDone: true, letterDone: true };
    }
    // keep drawing without lifting only if the next stroke starts right here
    this.drawing = dist(p, this.current().start) <= this.startR && !this.current().dot;
    return { onTrack: true, strokeDone: true };
  };
  Tracer.prototype.up = function () { this.drawing = false; this.last = null; };
  Tracer.prototype.result = function () {
    const off = this.drawLen ? this.offLen / this.drawLen : 0;
    return { stars: stars(this.mistakes, off, this.rules), mistakes: this.mistakes, offRatio: off };
  };

  // Bounding box of a letter's strokes (grid units).
  function bbox(strokes) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const s of strokes) for (const [x, y] of s) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x0, y0, x1, y1 };
  }

  // ---------- Shape match: how much does the child's drawing look like the letter? (0..100)
  // Size and position do not matter: both shapes are moved and scaled into the same box (keeping their
  // proportions), so a big letter, a small one or one drawn a little to the side still matches.
  // Then: how much of the letter was drawn (recall) and how much of the drawing lies on the letter
  // (precision). Points close to the other shape count fully, points a bit further count half-way.
  function resample(strokes, gap) {
    const out = [];
    for (const s of strokes) {
      if (s.length === 1) { out.push(s[0]); continue; }
      out.push(s[0]);
      let carry = 0;
      for (let i = 1; i < s.length; i++) {
        const a = s[i - 1], b = s[i], L = dist(a, b);
        let t = gap - carry;
        while (t <= L) { out.push([a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L]); t += gap; }
        carry = L - (t - gap);
      }
    }
    return out;
  }
  function normalise(strokes) {
    const b = bbox(strokes), size = Math.max(b.x1 - b.x0, b.y1 - b.y0) || 1;
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    return strokes.map((s) => s.map(([x, y]) => [(x - cx) / size, (y - cy) / size]));
  }
  function shapeScore(drawn, letter, tolerance) {
    drawn = (drawn || []).filter((s) => s && s.length);
    if (!drawn.length || !letter || !letter.length) return { score: 0, recall: 0, precision: 0, strokeMin: 0 };
    const tol = tolerance || 0.05;
    const A = resample(normalise(drawn), 0.012);
    const Bs = normalise(letter.map((s) => smooth(s, 1))).map((s) => resample([s], 0.012)), B = [].concat(...Bs);
    const credit = (pts, other) => {
      let sum = 0;
      for (const p of pts) {
        let best = Infinity;
        for (const q of other) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < best) best = d; }
        const d = Math.sqrt(best);
        sum += d <= tol ? 1 : d <= 2 * tol ? (2 * tol - d) / tol : 0;
      }
      return sum / pts.length;
    };
    const recall = credit(B, A), precision = credit(A, B);
    const strokeMin = Math.min(...Bs.map((s) => credit(s, A)));   // the worst-drawn stroke (or dot) of the letter
    let score = recall + precision ? (2 * recall * precision) / (recall + precision) : 0;
    // scribbling over everything: far more line than the letter has
    const ratio = A.length / Math.max(1, B.length);
    if (ratio > 2.2) score *= 2.2 / ratio;
    return { score: Math.round(score * 100), recall, precision, strokeMin };
  }
  const shapeMatch = (drawn, letter, tolerance) => shapeScore(drawn, letter, tolerance).score;
  function inkLength(strokes) {
    let L = 0;
    for (const s of strokes) for (let i = 1; i < s.length; i++) L += dist(s[i - 1], s[i]);
    return L;
  }

  root.StrokeCore = { smooth, prepare, pointAt, dirAt, project, stars, Tracer, bbox, dist, shapeMatch, shapeScore, inkLength, normalise };
})(typeof window !== 'undefined' ? window : globalThis);
