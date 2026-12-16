// Tracing on screen: a slate (canvases + finger input) and "targets" laid out on it.
//
//   StrokeTarget  guided tracing with stroke order (data/strokes.js). The track is the font glyph itself
//                 (white with a thin outline, as on the printed pages) with a dashed centre line,
//                 numbered start dots and arrows; the start point blinks; logic in stroke-core.js
//   TextTarget    a letter shown in grey but not traced (letters the child has not learned yet)
//   FreeTarget    colour-in tracing, only for a letter that has no stroke data yet
//
// Four canvases: track (the letters; redrawn when a stroke finishes), ink (the child's own line in grey),
// prog (the same line in colour, clipped to the letter shapes, so only lines outside the letter look grey;
// the Watch demo fills it too), fx (blinking dot and moving arrow, redrawn every frame).
(function () {
  'use strict';
  const GRID_EM = 1.2;          // 100 grid units = 1.2 em (see strokes.js)
  const BASE = 70;              // baseline in grid units
  const BLINK_HZ = 1.5;         // never faster than 3 flashes a second
  const STEM = 11.6;            // stem width of the bold fonts in grid units (track/ink widths)
  const HALF = { ta: 5.2, en: 6.3 };   // half a normal stroke: Noto Sans Tamil Bold, Lexend Bold (wider)
  const INK = 0.38;             // the child's line (and the demo line) is this part of STEM wide

  function font(script, px) {
    return script === 'ta' ? `700 ${px}px "Noto Sans Tamil"` : `700 ${px}px "Lexend"`;
  }
  const hasStrokes = (ch) => !!(window.STROKES && STROKES[ch]);

  // ---------- Fit the stroke data to the font
  // The stroke data gives the order, direction and rough path. The dashed line must run down the middle of
  // the font letter, so each path is pulled onto the centre line of the glyph: draw the glyph once into a
  // small mask, measure how far each inside pixel is from the edge, and move every path point to the
  // "deepest" pixel nearby. Straight stems stay straight and corners become sharp like the font.
  const fitted = {};
  const FIT_K = 4;                                  // mask pixels per grid unit
  function corners(points) {                        // repeat points where the path turns sharply (> 55°)
    const out = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], c = points[i + 1];
      out.push(b);
      if (!c || (a[0] === b[0] && a[1] === b[1]) || (b[0] === c[0] && b[1] === c[1])) continue;
      const t1 = Math.atan2(b[1] - a[1], b[0] - a[0]), t2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
      let d = Math.abs(t2 - t1); if (d > Math.PI) d = 2 * Math.PI - d;
      if (d > 0.96) out.push(b);
    }
    return out;
  }
  function distanceMap(letter, script, box) {
    const W = Math.ceil((box.x1 - box.x0) * FIT_K), H = Math.ceil((box.y1 - box.y0) * FIT_K);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const px = (100 * FIT_K) / GRID_EM;
    g.font = font(script, px); g.fillStyle = '#000';
    g.fillText(letter, -box.x0 * FIT_K, (BASE - box.y0) * FIT_K);
    const a = g.getImageData(0, 0, W, H).data;
    const D = new Float32Array(W * H), INF = 1e9;
    for (let i = 0; i < W * H; i++) D[i] = a[i * 4 + 3] > 127 ? INF : 0;
    // two-pass chamfer distance (in mask pixels)
    const s2 = Math.SQRT2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!D[i]) continue;
      let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + 1);
      if (y > 0) { v = Math.min(v, D[i - W] + 1); if (x > 0) v = Math.min(v, D[i - W - 1] + s2); if (x < W - 1) v = Math.min(v, D[i - W + 1] + s2); }
      D[i] = v === INF ? 1 : v;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x; if (!D[i]) continue;
      let v = D[i];
      if (x < W - 1) v = Math.min(v, D[i + 1] + 1);
      if (y < H - 1) { v = Math.min(v, D[i + W] + 1); if (x < W - 1) v = Math.min(v, D[i + W + 1] + s2); if (x > 0) v = Math.min(v, D[i + W - 1] + s2); }
      D[i] = v;
    }
    let filled = 0; for (let i = 0; i < W * H; i++) if (D[i]) filled++;
    return filled > 20 ? { D, W, H, box, script } : null;
  }
  function fitStrokes(letter, script) {
    const key = script + letter;
    const raw = STROKES[letter];
    if (fitted[key] && fitted[key].raw === raw) return fitted[key].out;
    let out = raw;
    try {
      const b = StrokeCore.bbox(raw), pad = 12;
      const m = distanceMap(letter, script, { x0: b.x0 - pad, y0: b.y0 - pad, x1: b.x1 + pad, y1: b.y1 + pad });
      const pts = raw.map((s) => (keepsStart(s) ? s.slice(1) : s));   // the "keep the start" mark is not a point
      if (m) out = fixEnds(reachLines(joinLines(pts, pts.map((s) => fitOne(s, m)))), m, raw);
    } catch (e) { out = raw; }
    // keep it only once the app font is loaded (fitted to a fallback font the centre line would be wrong)
    const ready = !document.fonts || !document.fonts.check || document.fonts.check(font(script, 40), letter);
    if (ready) fitted[key] = { raw, out };
    return out;
  }
  // Straight strokes that meet in the stroke data (the top of A, the points of M N V W, the arm of k on its stem,
  // the bars of E H) meet exactly after fitting too: the end moves along its own line to where the lines cross.
  function joinLines(raw, out) {
    const res = out.map((s) => s.map((p) => p.slice()));
    const onSeg = (p, a, b) => {   // distance from p to the segment a-b
      const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-9;
      const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
      return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u);
    };
    raw.forEach((rs, i) => {
      if (rs.length !== 2 || out[i].length !== 2) return;
      [0, 1].forEach((e) => {
        raw.forEach((ro, j) => {
          if (j === i || ro.length !== 2 || out[j].length !== 2 || onSeg(rs[e], ro[0], ro[1]) > 1.5) return;
          const [a, b] = out[i], [c, d] = out[j];
          const d1 = [b[0] - a[0], b[1] - a[1]], d2 = [d[0] - c[0], d[1] - c[1]];
          const den = d1[0] * d2[1] - d1[1] * d2[0];
          if (Math.abs(den) < 1e-6 * Math.hypot(...d1) * Math.hypot(...d2) * 50) return;   // (nearly) parallel
          const t = ((c[0] - a[0]) * d2[1] - (c[1] - a[1]) * d2[0]) / den;
          const q = [a[0] + d1[0] * t, a[1] + d1[1] * t];
          if (StrokeCore.dist(q, out[i][e]) < 4) res[i][e] = q;
        });
      });
    });
    return res;
  }
  // A curved stroke that ends close to a straight stroke (the "c" of a d g q beside its stem) is carried on in
  // the direction it is going until it meets the middle of that stroke: a smooth join, no gap and no bump.
  function reachLines(out) {
    return out.map((s, i) => {
      if (s.length < 3) return s;
      let pts = s.map((p) => p.slice());
      for (const atEnd of [false, true]) {
        if (atEnd) pts.reverse();
        const b = pts[0];
        let a = null, run = 0;
        for (let k = 1; k < pts.length; k++) { run += StrokeCore.dist(pts[k - 1], pts[k]); if (run >= 3) { a = pts[k]; break; } }
        if (a) {
          const L = StrokeCore.dist(a, b), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
          let best = null;
          out.forEach((o, j) => {
            if (j === i || o.length !== 2) return;
            const [c, d] = o, dx = d[0] - c[0], dy = d[1] - c[1];
            const den = ux * dy - uy * dx;
            if (Math.abs(den) < 0.2 * Math.hypot(dx, dy)) return;   // (nearly) parallel
            const t = ((c[0] - b[0]) * dy - (c[1] - b[1]) * dx) / den;          // along our direction
            const u = ((c[0] - b[0]) * uy - (c[1] - b[1]) * ux) / den;          // along the line (0..1 = on it)
            if (t > 0.5 && t < 8 && u > -0.05 && u < 1.05 && (!best || t < best)) best = t;
          });
          if (best) pts[0] = [b[0] + ux * best, b[1] + uy * best];
        }
        if (atEnd) pts.reverse();
      }
      return pts;
    });
  }
  // The ends of a stroke sit just inside the end of the letter (so the finished letter is whole and nothing
  // sticks out): an end outside or at the very edge is cut back, an end that stops well short of a free end of
  // the letter is carried on to it. Ends that touch another stroke (joins) are left alone.
  // A stroke whose first point is written twice in strokes.js keeps its start where it is (never carried on):
  // the 9 starts where its own tail will pass, so carrying it on would push it out across the tail.
  const keepsStart = (rs) => !!rs && rs.length > 2 && rs[0][0] === rs[1][0] && rs[0][1] === rs[1][1];
  function fixEnds(out, m, raw) {
    const { D, W, H, box } = m, IN = 3;   // grid units from the edge
    const depth = (p) => {
      const x = Math.round((p[0] - box.x0) * FIT_K), y = Math.round((p[1] - box.y0) * FIT_K);
      return x < 0 || y < 0 || x >= W || y >= H ? 0 : D[y * W + x] / FIT_K;
    };
    const near = (p, i) => out.some((o, j) => j !== i && o.some((q, k) => {
      if (o.length === 1 || !k) return o.length === 1 && StrokeCore.dist(p, q) < 6;
      const a = o[k - 1], dx = q[0] - a[0], dy = q[1] - a[1], l2 = dx * dx + dy * dy || 1e-9;
      const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
      return Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dy * u) < 6;
    }));
    return out.map((s, i) => {
      if (s.length < 2 || StrokeCore.dist(s[0], s[s.length - 1]) < 1.5) return s;   // dots and closed loops
      let pts = s.map((p) => p.slice());
      for (const atEnd of [false, true]) {
        if (atEnd) pts.reverse();          // work on the start, then (reversed) on the end
        const p0 = pts[0];
        if (depth(p0) < IN) {              // cut back: walk in along the stroke to IN from the edge (at most 10)
          let run = 0;
          for (let k = 1; k < pts.length && run < 10; k++) {
            const a = pts[k - 1], b = pts[k], L = StrokeCore.dist(a, b), n = Math.max(1, Math.ceil(L * 4));
            let hit = null;
            for (let t = 1; t <= n; t++) { const q = [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n]; if (depth(q) >= IN) { hit = q; break; } }
            if (hit) { pts = [hit].concat(pts.slice(k)); break; }
            run += L;
          }
        } else if (!near(p0, i) && !(!atEnd && keepsStart(raw && raw[i]))) {   // carry on: the letter goes on past this end
          let b = pts[0], a = null, run = 0;
          for (let k = 1; k < pts.length; k++) { run += StrokeCore.dist(pts[k - 1], pts[k]); if (run >= 3) { a = pts[k]; break; } }
          if (a) {
            const L = StrokeCore.dist(a, b), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
            let go = 0;
            while (go < 12 && depth([b[0] + ux * (go + 0.25), b[1] + uy * (go + 0.25)]) >= IN) go += 0.25;
            if (go >= 4) pts[0] = [b[0] + ux * go, b[1] + uy * go];
          }
        }
        if (atEnd) pts.reverse();
      }
      return pts;
    });
  }
  function simplify(pts, eps) {   // Ramer-Douglas-Peucker
    if (pts.length < 3) return pts.slice();
    const a = pts[0], b = pts[pts.length - 1], L = StrokeCore.dist(a, b);
    if (L < 1e-6) {   // a closed loop (O, o, 0): split it at the point farthest from the start
      let fi = 1, fd = -1;
      for (let i = 1; i < pts.length - 1; i++) { const d = StrokeCore.dist(a, pts[i]); if (d > fd) { fd = d; fi = i; } }
      return simplify(pts.slice(0, fi + 1), eps).slice(0, -1).concat(simplify(pts.slice(fi), eps));
    }
    let bi = 0, bd = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L;
      if (d > bd) { bd = d; bi = i; }
    }
    if (bd <= eps) return [a, b];
    return simplify(pts.slice(0, bi + 1), eps).slice(0, -1).concat(simplify(pts.slice(bi), eps));
  }
  const mean2 = (ps, k) => ps.reduce((s, p) => s + p[k], 0) / ps.length;
  function fitOne(stroke, m) {
    const { D, W, H, box } = m;
    const R = Math.round(STEM * 0.75 * FIT_K);       // how far a point may move (mask px)
    const CAP = (HALF[m.script] || HALF.ta) * FIT_K;   // half a normal stroke width (mask px); in wider places (joins) the line keeps
                               // the shape of the stroke data and only stays this far from the edges
    const depth = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : D[y * W + x]);
    const snap = (p, reach) => {
      const cx = Math.round((p[0] - box.x0) * FIT_K), cy = Math.round((p[1] - box.y0) * FIT_K);
      let best = null, bestScore = -1;
      for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
        const d2 = dx * dx + dy * dy; if (d2 > reach * reach) continue;
        const v = depth(cx + dx, cy + dy); if (!v) continue;
        const score = v - 0.12 * Math.sqrt(d2);
        if (score > bestScore) { bestScore = score; best = [cx + dx, cy + dy]; }
      }
      return best ? [best[0] / FIT_K + box.x0, best[1] / FIT_K + box.y0] : p.slice();
    };
    if (stroke.length === 1) return [snap(stroke[0], R)];
    const cs = corners(stroke), isCorner = new Set();
    for (let i = 1; i < cs.length; i++) if (cs[i][0] === cs[i - 1][0] && cs[i][1] === cs[i - 1][1]) isCorner.add(cs[i][0] + ',' + cs[i][1]);
    const src = StrokeCore.smooth(cs, 1.2), n = src.length;
    const loop = n > 8 && StrokeCore.dist(src[0], src[n - 1]) < 1.5;   // closed bowl (O, o, 0): smooth all round
    // 1. the middle of the letter: look across the path (along the normal) for the two outline edges and take
    //    the point halfway between them. Where the edges are much further apart than one stroke (a join, e.g.
    //    the bowl of a running into its stem), the middle is unknown there and the neighbours decide.
    const SCAN = Math.round(CAP * 2.4), WIDE = CAP * 2.7;
    const inside = (p, nx, ny, o) => depth(Math.round((p[0] - box.x0) * FIT_K + o * nx), Math.round((p[1] - box.y0) * FIT_K + o * ny)) > 0;
    const along = [0];   // distance along the path (the rounded stroke ends give no true middle)
    for (let i = 1; i < n; i++) along.push(along[i - 1] + StrokeCore.dist(src[i - 1], src[i]));
    const endGap = loop ? -1 : CAP / FIT_K;
    const off = src.map((p, i) => {
      if (along[i] < endGap || along[n - 1] - along[i] < endGap) return null;
      const a = src[Math.max(0, i - 1)], b = src[Math.min(n - 1, i + 1)];
      const L = StrokeCore.dist(a, b) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      let c = null;                                   // nearest inside point along the normal
      for (let o = 0; o <= R && c === null; o++) { if (inside(p, nx, ny, o)) c = o; else if (inside(p, nx, ny, -o)) c = -o; }
      if (c === null) return null;
      let lo = c, hi = c;
      while (hi - c < SCAN && inside(p, nx, ny, hi + 1)) hi++;
      while (c - lo < SCAN && inside(p, nx, ny, lo - 1)) lo--;
      if (hi - lo > WIDE || hi - c >= SCAN || c - lo >= SCAN) return null;   // keeps the stroke data's place
      const mid = (lo + hi) / 2;
      return [(mid * nx) / FIT_K, (mid * ny) / FIT_K];
    });
    // unknown places: straight between the known ones on both sides (or the nearest known one)
    const known = off.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
    // a straight stroke (a stem, a bar, a slant) stays one straight line: the best line through the measured
    // middles, from the start to the end of the stroke data
    if (stroke.length === 2 && known.length >= 4) {
      const ps = known.map((i) => [src[i][0] + off[i][0], src[i][1] + off[i][1]]);
      const cx = mean2(ps, 0), cy = mean2(ps, 1);
      let sxx = 0, syy = 0, sxy = 0;
      for (const [x, y] of ps) { sxx += (x - cx) ** 2; syy += (y - cy) ** 2; sxy += (x - cx) * (y - cy); }
      const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(ang), uy = Math.sin(ang);
      const proj = (p) => { const t = (p[0] - cx) * ux + (p[1] - cy) * uy; return [cx + ux * t, cy + uy * t]; };
      return [proj(stroke[0]), proj(stroke[1])];
    }
    if (!known.length) off.fill([0, 0]);
    else {
      const fixed = off.slice();
      for (let i = 0; i < n; i++) if (!off[i]) {
        let p = null, q = null;                     // known neighbours before and after
        for (const k of known) { if (k < i) p = k; else { q = k; break; } }
        if (loop) { if (p === null) p = known[known.length - 1] - n; if (q === null) q = known[0] + n; }
        if (p === null) { fixed[i] = off[q].slice(); continue; }
        if (q === null) { fixed[i] = off[p].slice(); continue; }
        const P = off[(p + n) % n], Q = off[q % n], t = (i - p) / (q - p);
        fixed[i] = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
      }
      off.splice(0, n, ...fixed);
    }
    // 2. smooth the moves (median, then average) so the line is a smooth curve without kinks
    const filt = (arr, r, f) => arr.map((_, i) => {
      const w = [];
      for (let k = i - r; k <= i + r; k++) {
        if (loop) w.push(arr[((k % n) + n) % n]); else if (k >= 0 && k < n) w.push(arr[k]);
      }
      return [f(w.map((v) => v[0])), f(w.map((v) => v[1]))];
    });
    const median = (v) => { const s2 = v.slice().sort((x, y) => x - y); return s2[s2.length >> 1]; };
    const mean = (v) => v.reduce((x, y) => x + y, 0) / v.length;
    const moves = filt(filt(filt(off, 4, median), 5, mean), 5, mean);
    const corner = src.map((p) => isCorner.has(p[0] + ',' + p[1]));
    const sm = src.map((p, i) => [p[0] + moves[i][0], p[1] + moves[i][1]]);
    // a sharp corner goes where the two (centred) sides meet when extended
    const meet = (i) => {
      const a1 = sm[i - 5], a2 = sm[i - 2], b1 = sm[i + 2], b2 = sm[i + 5];
      if (!a1 || !b2) return null;
      const d1 = [a2[0] - a1[0], a2[1] - a1[1]], d2 = [b2[0] - b1[0], b2[1] - b1[1]];
      const den = d1[0] * d2[1] - d1[1] * d2[0];
      if (Math.abs(den) < 1e-6) return null;
      const t = ((b1[0] - a1[0]) * d2[1] - (b1[1] - a1[1]) * d2[0]) / den;
      const q = [a1[0] + d1[0] * t, a1[1] + d1[1] * t];
      return StrokeCore.dist(q, src[i]) < R / FIT_K ? q : null;
    };
    corner.forEach((c, i) => {
      if (!c) return;
      const q = meet(i);
      sm[i] = q || snap(src[i], Math.round(R * 0.8));
      if (!q) return;
      // the few points next to the corner lie straight between the sides and the corner
      for (const dir of [-1, 1]) {
        const far = sm[i + dir * 4];
        if (!far) continue;
        for (let k = 1; k <= 3; k++) {
          const u = k / 4;
          sm[i + dir * k] = [sm[i][0] + (far[0] - sm[i][0]) * u, sm[i][1] + (far[1] - sm[i][1]) * u];
        }
      }
    });
    // 3. keep only the points that matter (removes pixel wiggles; the app smooths between them),
    //    sharp corners are kept twice so they stay sharp
    const pts = [];
    let from = 0;
    for (let i = 1; i < sm.length; i++) if (corner[i] || i === sm.length - 1) {
      const part = simplify(sm.slice(from, i + 1), 0.35);
      if (pts.length) part.shift();
      pts.push(...part);
      if (corner[i] && i < sm.length - 1) pts.push(sm[i].slice());
      from = i;
    }
    if (pts.length < 2) return stroke;
    closeLoop(pts);
    return pts;
  }
  // A stroke that starts with a round loop (அ, ஆ, ...) comes back past its start point. Put the start point
  // exactly on that returning line, so the dashed circle is closed at the number 1.
  function closeLoop(pts) {
    const P = pts[0];
    let run = 0, best = null, bestD = 6;   // only if the line comes back within 6 units
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      run += StrokeCore.dist(a, b);
      if (run < 25) continue;              // skip the start of the stroke itself
      const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
      const u = Math.max(0, Math.min(1, ((P[0] - a[0]) * dx + (P[1] - a[1]) * dy) / L2));
      const q = [a[0] + dx * u, a[1] + dy * u], d = StrokeCore.dist(P, q);
      if (d < bestD) { bestD = d; best = q; }
    }
    if (!best) return;
    pts[0] = best;
    while (pts.length > 2 && StrokeCore.dist(pts[1], best) < 1.5) pts.splice(1, 1);
  }

  // ---------- StrokeTarget
  function StrokeTarget(letter, script) {
    this.text = letter; this.script = script; this.traceable = true;
    this.data = fitStrokes(letter, script);
    this.bbox = StrokeCore.bbox(this.data);
  }
  StrokeTarget.prototype.reset = function (cfg) {
    this.cfg = cfg;
    this.tracer = new StrokeCore.Tracer(this.data, { track: cfg.trackWidth, offTrack: cfg.offTrack, rules: CONFIG.stars });
    this.drawn = [];        // the child's own lines in grid units (for the shape match)
    this.segs = [];         // the same lines on screen, to redraw them
    this.freeMatch = null;  // set when the letter was finished by drawing its shape freely
  };
  // How well the child's drawing matches the letter, 0..100 (size and position do not matter).
  StrokeTarget.prototype.match = function () {
    return StrokeCore.shapeMatch(this.drawn, this.data, (CONFIG.match || {}).tolerance);
  };
  // Has the child drawn about as much line as the letter has? (compared at the same size)
  StrokeTarget.prototype.drawnEnough = function (part) {
    if (!this.drawn.length) return false;
    const L = (s) => StrokeCore.inkLength(StrokeCore.normalise(s));
    return L(this.drawn) >= part * L(this.data.map((s) => StrokeCore.smooth(s, 1)));
  };
  // penX, base: where the font would draw this letter; px: font size
  StrokeTarget.prototype.place = function (ctx, penX, base, px) {
    this.penX = penX; this.base = base; this.px = px;
    this.k = (px * GRID_EM) / 100;
  };
  StrokeTarget.prototype.advance = function (ctx, px) { ctx.font = font(this.script, px); return ctx.measureText(this.text).width; };
  StrokeTarget.prototype.X = function (g) { return this.penX + g[0] * this.k; };
  StrokeTarget.prototype.Y = function (g) { return this.base + (g[1] - BASE) * this.k; };
  StrokeTarget.prototype.toGrid = function (p) { return [(p.x - this.penX) / this.k, (p.y - this.base) / this.k + BASE]; };
  StrokeTarget.prototype.path = function (ctx, st, s0, s1) {
    ctx.beginPath();
    if (st.dot) { ctx.moveTo(this.X(st.start), this.Y(st.start)); ctx.lineTo(this.X(st.start) + 0.01, this.Y(st.start)); return; }
    const a = StrokeCore.pointAt(st, s0).p;
    ctx.moveTo(this.X(a), this.Y(a));
    for (let i = 0; i < st.pts.length; i++) if (st.cum[i] > s0 && st.cum[i] < s1) ctx.lineTo(this.X(st.pts[i]), this.Y(st.pts[i]));
    const b = StrokeCore.pointAt(st, s1).p;
    ctx.lineTo(this.X(b) + 0.01, this.Y(b));
  };
  StrokeTarget.prototype.drawTrack = function (ctx, mode, color) {
    const k = this.k, t = this.tracer;
    // The track is the letter itself in the app font (as in the printed tracing pages):
    // white inside, a thin outline, so its edges are exactly as smooth as the font.
    ctx.font = font(this.script, this.px);
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, this.px * 0.018); ctx.strokeStyle = CONFIG.colors.trackEdge;
    ctx.strokeText(this.text, this.penX, this.base);
    ctx.fillStyle = mode === 'done' ? color : mode === 'todo' ? CONFIG.colors.trackTodo : CONFIG.colors.track;
    ctx.fillText(this.text, this.penX, this.base);
    if (mode !== 'active') return;
    // dashed centre line + an arrowhead at the end of each stroke
    ctx.save();
    ctx.setLineDash([Math.max(5, k * 2.6), Math.max(4, k * 2.2)]);
    ctx.lineWidth = Math.max(2, k * 0.9); ctx.strokeStyle = 'rgba(27,47,107,0.55)';
    t.strokes.forEach((st, i) => { if (i >= t.idx && !st.dot) { this.path(ctx, st, 0, Math.max(0, st.len - k * 0)); ctx.stroke(); } });
    ctx.restore();
    t.strokes.forEach((st, i) => { if (i >= t.idx && !st.dot) this.arrow(ctx, st, st.len, 'rgba(27,47,107,0.7)', Math.max(7, k * 2.6)); });
    // the numbered start dots are drawn on the fx layer (drawBadges), above the child's line
  };
  // Numbered start dots of strokes from `from` on (the first one in `color`), above the ink.
  StrokeTarget.prototype.drawBadges = function (ctx, from, color) {
    const ss = this.tracer.strokes;   // last first, so the next stroke's badge is on top where starts meet
    for (let i = ss.length - 1; i >= from; i--) this.badge(ctx, ss[i].start, i + 1, i === from && color ? color : CONFIG.colors.ink);
  };
  StrokeTarget.prototype.arrow = function (ctx, st, s, color, size) {
    const { p, dir } = StrokeCore.pointAt(st, s);
    const x = this.X(p), y = this.Y(p);
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
    ctx.beginPath(); ctx.moveTo(size * 0.6, 0); ctx.lineTo(-size * 0.5, -size * 0.55); ctx.lineTo(-size * 0.5, size * 0.55); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  };
  StrokeTarget.prototype.badgeR = function () { return Math.max(10, this.cfg.trackWidth * this.k * 0.55); };
  StrokeTarget.prototype.badge = function (ctx, g, n, color, scale) {
    const r = this.badgeR() * (scale || 1), x = this.X(g), y = this.Y(g);
    ctx.beginPath(); ctx.arc(x, y, r + 2.5, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
    if (n) {
      ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(r * 1.25)}px "Lexend", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), x, y + r * 0.05);
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
  };
  // Blinking start / resume point and a small arrow running ahead along the path.
  StrokeTarget.prototype.drawFx = function (ctx, time, color, fingerDown) {
    const t = this.tracer;
    if (t.done) return;
    const st = t.current();
    const rp = t.resumePoint();
    const pulse = (Math.sin(time * 2 * Math.PI * BLINK_HZ) + 1) / 2;   // 0..1
    const r = this.badgeR();
    if (!fingerDown || !t.drawing) {
      const halo = t.s === 0 ? r * (1.35 + pulse * 0.65) : r * (0.8 + pulse * 0.45);   // smaller halo mid-stroke
      ctx.beginPath(); ctx.arc(this.X(rp), this.Y(rp), halo, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,180,0,${0.25 + pulse * 0.45})`; ctx.fill();
      if (t.s === 0) this.badge(ctx, rp, t.idx + 1, color);
      else {
        // carry on from here: a small white ring (not the ink colour, so it never looks like ink spilling out)
        const x = this.X(rp), y = this.Y(rp), rr = Math.max(7, r * 0.45);
        ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2);
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.lineWidth = Math.max(3, rr * 0.35); ctx.strokeStyle = CONFIG.colors.ink; ctx.stroke();
      }
      if (!st.dot && !U.reducedMotion()) {
        const run = (time % 1.4) / 1.4;
        const span = Math.min(st.len - t.s, this.cfg.trackWidth * 3.2);
        if (span > 2) this.arrow(ctx, st, t.s + r / this.k + span * run, `rgba(27,47,107,${0.9 - run * 0.6})`, Math.max(9, this.k * 3.2));
      }
    }
  };
  // Fill the letter shape (used to keep the colour inside the letter).
  StrokeTarget.prototype.fillGlyph = function (ctx) { ctx.font = font(this.script, this.px); ctx.fillText(this.text, this.penX, this.base); };
  StrokeTarget.prototype.stats = function () { const t = this.tracer; return { mistakes: t.mistakes + (this.retries || 0), drawLen: t.drawLen, offLen: t.offLen }; };
  StrokeTarget.prototype.isDone = function () { return this.tracer.done || this.freeMatch != null; };
  StrokeTarget.prototype.onDown = function (p) { return this.tracer.down(this.toGrid(p)); };
  StrokeTarget.prototype.onMove = function (p) { return this.tracer.move(this.toGrid(p)); };
  StrokeTarget.prototype.onUp = function () { this.tracer.up(); return {}; };
  StrokeTarget.prototype.gridPoint = function (g) { return { x: this.X(g), y: this.Y(g) }; };

  // ---------- TextTarget: shown, not traced
  function TextTarget(text, script) { this.text = text; this.script = script; this.traceable = false; }
  TextTarget.prototype.reset = function () {};
  TextTarget.prototype.advance = function (ctx, px) { ctx.font = font(this.script, px); return ctx.measureText(this.text).width; };
  TextTarget.prototype.place = function (ctx, penX, base, px) { this.penX = penX; this.base = base; this.px = px; };
  TextTarget.prototype.drawTrack = function (ctx) {
    ctx.font = font(this.script, this.px); ctx.fillStyle = 'rgba(27,47,107,0.28)';
    ctx.fillText(this.text, this.penX, this.base);
  };

  // ---------- FreeTarget: colour in the letter (only if a letter has no stroke data yet).
  function FreeTarget(text, script) { this.text = text; this.script = script; this.traceable = true; }
  FreeTarget.prototype.reset = function (cfg) { this.cfg = cfg; this.m = 0; this.d = 0; this.off = 0; };
  FreeTarget.prototype.advance = TextTarget.prototype.advance;
  FreeTarget.prototype.place = function (ctx, penX, base, px) {
    this.penX = penX; this.base = base; this.px = px;
    ctx.font = font(this.script, px);
    const m = ctx.measureText(this.text);
    const tol = px * 0.03 * this.cfg.offTrack;
    const bx0 = penX - Math.max(0, m.actualBoundingBoxLeft || 0) - tol, by0 = base - (m.actualBoundingBoxAscent || px) - tol;
    const bx1 = penX + (m.actualBoundingBoxRight || m.width) + tol, by1 = base + (m.actualBoundingBoxDescent || px * 0.3) + tol;
    const cell = this.cell = Math.max(3, Math.round(px / 60));
    const cw = this.cw = Math.ceil((bx1 - bx0) / cell), ch = this.ch = Math.ceil((by1 - by0) / cell);
    this.ox = bx0; this.oy = by0;
    const mk = document.createElement('canvas'); mk.width = cw; mk.height = ch;
    const g = mk.getContext('2d', { willReadFrequently: true });
    g.scale(1 / cell, 1 / cell); g.translate(-bx0, -by0); g.font = ctx.font;
    g.fillText(this.text, penX, base);
    const inside = g.getImageData(0, 0, cw, ch).data;
    g.lineWidth = tol * 2; g.lineJoin = 'round'; g.strokeText(this.text, penX, base);
    const near = g.getImageData(0, 0, cw, ch).data;
    this.inside = new Uint8Array(cw * ch); this.near = new Uint8Array(cw * ch); this.covered = new Uint8Array(cw * ch);
    this.total = 0; this.count = 0;
    for (let i = 0; i < cw * ch; i++) {
      if (inside[i * 4 + 3] > 110) { this.inside[i] = 1; this.total++; }
      if (near[i * 4 + 3] > 20 || this.inside[i]) this.near[i] = 1;
    }
    this.brush = px * 0.12;
  };
  FreeTarget.prototype.drawTrack = function (ctx, mode) {
    ctx.font = font(this.script, this.px);
    ctx.lineWidth = 5; ctx.strokeStyle = CONFIG.colors.trackEdge; ctx.lineJoin = 'round';
    ctx.strokeText(this.text, this.penX, this.base);
    ctx.fillStyle = mode === 'todo' ? CONFIG.colors.trackTodo : CONFIG.colors.track; ctx.fillText(this.text, this.penX, this.base);
  };
  FreeTarget.prototype.hit = function (x, y) {
    const c = this.cell, gx = Math.floor((x - this.ox) / c), gy = Math.floor((y - this.oy) / c), rr = Math.ceil(this.brush / 2 / c);
    for (let j = gy - rr; j <= gy + rr; j++) for (let i = gx - rr; i <= gx + rr; i++) {
      if (i < 0 || j < 0 || i >= this.cw || j >= this.ch || (i - gx) ** 2 + (j - gy) ** 2 > rr * rr) continue;
      const q = j * this.cw + i;
      if (this.inside[q] && !this.covered[q]) { this.covered[q] = 1; this.count++; }
    }
    return gx >= 0 && gy >= 0 && gx < this.cw && gy < this.ch && !!this.near[gy * this.cw + gx];
  };
  FreeTarget.prototype.onDown = function (p) { this.last = p; this.hit(p.x, p.y); return { ok: true }; };
  FreeTarget.prototype.onMove = function (p) {
    const a = this.last || p, d = Math.hypot(p.x - a.x, p.y - a.y);
    const on = this.hit(p.x, p.y); this.d += d; if (!on) this.off += d;
    this.last = p;
    return { onTrack: on, free: true };
  };
  FreeTarget.prototype.onUp = function () { this.last = null; return {}; };
  FreeTarget.prototype.isDone = function () { return !this.last && this.total && this.count / this.total >= this.cfg.coverage; };
  FreeTarget.prototype.drawFx = function () {};
  FreeTarget.prototype.stats = function () { return { mistakes: this.m, drawLen: this.d, offLen: this.off }; };

  // Pick the right target for a letter.
  function targetFor(letter, script, traceIt) {
    if (!traceIt) return new TextTarget(letter, script);
    return hasStrokes(letter) ? new StrokeTarget(letter, script) : new FreeTarget(letter, script);
  }

  // ---------- Slate. opts: { color, onDone(result), demo: true (no input) }
  function Slate(host, opts) {
    this.opts = opts;
    this.wrap = U.el('div.slate');
    // track: the letters; ink: the child's line in grey (shows only outside the letters);
    // prog: the same line in colour, kept inside the letters; fx: blinking dot and arrows
    this.cv = { track: U.el('canvas'), ink: U.el('canvas'), prog: U.el('canvas'), fx: U.el('canvas') };
    this.wrap.append(this.cv.track, this.cv.ink, this.cv.prog, this.cv.fx);
    host.appendChild(this.wrap);
    this.targets = []; this.active = -1; this.flash = null; this.alive = true; this.finger = false;
    if (!opts.demo) {
      const c = this.cv.fx;
      this._down = (e) => this.down(e); this._move = (e) => this.move(e); this._up = () => this.up();
      c.addEventListener('pointerdown', this._down); c.addEventListener('pointermove', this._move);
      c.addEventListener('pointerup', this._up); c.addEventListener('pointercancel', this._up);
    }
    this._resize = () => { clearTimeout(this._rt); this._rt = setTimeout(() => this.relayout(), 150); };
    window.addEventListener('resize', this._resize);
    const loop = (t) => { if (!this.alive) return; this.frame(t / 1000); this.raf = requestAnimationFrame(loop); };
    this.raf = requestAnimationFrame(loop);
  }
  Slate.prototype.setTargets = function (targets, layoutFn) {
    this.targets = targets; this.layoutFn = layoutFn || layoutRow;
    this.relayout();
  };
  Slate.prototype.relayout = function () {
    const r = this.wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height;
    for (const cv of Object.values(this.cv)) {
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (this.finished) {   // already finished (phone turned while the result shows): keep it finished
      this.layoutFn(this.cv.track.getContext('2d'), this.w, this.h, this.targets);
      this.drawTracks();
      return;
    }
    const cfg = Store.tracing();
    this.targets.forEach((t) => t.reset(cfg));   // a re-layout (phone turned) starts the trace again
    this.layoutFn(this.cv.track.getContext('2d'), this.w, this.h, this.targets);
    this.active = this.targets.findIndex((t) => t.traceable);
    this.finished = false;
    this.cv.ink.getContext('2d').clearRect(0, 0, this.w, this.h);
    this.cv.prog.getContext('2d').clearRect(0, 0, this.w, this.h);
    this.drawTracks();
    if (this.opts.onLayout) this.opts.onLayout();
  };
  Slate.prototype.drawTracks = function () {
    const ctx = this.cv.track.getContext('2d');
    ctx.clearRect(0, 0, this.w, this.h);
    // in a word: a soft box behind the letter to trace now
    const cur = this.targets[this.active];
    if (cur && this.targets.length > 1 && cur.px) {
      const adv = cur.advance(ctx, cur.px), pad = cur.px * 0.08;
      ctx.save();
      ctx.globalAlpha = 0.16; ctx.fillStyle = this.opts.color;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(cur.penX - pad, cur.base - cur.px * 1.02, adv + pad * 2, cur.px * 1.36, cur.px * 0.12);
      else ctx.rect(cur.penX - pad, cur.base - cur.px * 1.02, adv + pad * 2, cur.px * 1.36);
      ctx.fill();
      ctx.restore();
    }
    this.targets.forEach((t, i) => t.drawTrack(ctx, i === this.active ? 'active' : (t.isDone && t.isDone()) ? 'done' : 'todo', this.opts.color));
  };
  Slate.prototype.frame = function (time) {
    if (this.needClip) { this.needClip = false; this.clipProgress(); }
    const ctx = this.cv.fx.getContext('2d');
    ctx.clearRect(0, 0, this.w, this.h);
    const t = this.targets[this.active];
    if (t && !this.opts.demo && !this.finished) { t.drawBadges(ctx, t.tracer.idx + 1); t.drawFx(ctx, time, this.opts.color, this.finger); }
    if (this.opts.demo) {   // before the demo starts every start dot shows; during it, the ones still to come
      const dt = this.demoTarget || this.targets.find((x) => x.drawBadges && x.tracer);
      if (dt) dt.drawBadges(ctx, this.demoTarget ? this.demoFrom : 0, this.opts.color);
    }
    if (this.opts.demo && this.demoDot) {
      ctx.beginPath(); ctx.arc(this.demoDot.x, this.demoDot.y, this.demoDot.r, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = this.opts.color; ctx.stroke();
    }
    if (this.flash) {   // a wrong touch: the right point flashes twice
      const age = time - (this.flash.t0 || (this.flash.t0 = time));
      if (age > 1.3) this.flash = null;
      else {
        const on = Math.floor(age * 2.4) % 2 === 0;   // 1.2 flashes a second
        if (on) { ctx.beginPath(); ctx.arc(this.flash.x, this.flash.y, this.flash.r, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = CONFIG.colors.hint; ctx.stroke(); }
      }
    }
  };
  Slate.prototype.pt = function (e) { const r = this.cv.fx.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  Slate.prototype.down = function (e) {
    const t = this.targets[this.active];
    if (!t || this.finished) return;
    e.preventDefault();
    try { this.cv.fx.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    this.finger = true;
    const p = this.pt(e);
    this.lastPt = p;
    if (t.drawn) t.drawn.push([t.toGrid(p)]);
    this.handle(t, t.onDown(p), p, p);
  };
  Slate.prototype.move = function (e) {
    if (!this.finger || this.finished) return;
    const t = this.targets[this.active];
    if (!t) return;
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    for (const ev of evs.length ? evs : [e]) {
      const p = this.pt(ev);
      const a = this.lastPt || p;
      this.lastPt = p;
      if (t.drawn && t.drawn.length) t.drawn[t.drawn.length - 1].push(t.toGrid(p));
      if (this.handle(t, t.onMove(p), a, p)) break;
    }
  };
  Slate.prototype.up = function () {
    this.finger = false; this.lastPt = null;
    const t = this.targets[this.active];
    if (!t || this.finished) return;
    t.onUp();
    if (!t.isDone() && t.drawn && (CONFIG.match || {}).on) this.checkShape(t);
    if (t.isDone()) this.targetDone();
  };
  // The child drew without following the dots: if the drawing looks like the letter, the letter is done;
  // if a whole letter's worth of line does not look like it, say the percentage and start this letter again.
  Slate.prototype.checkShape = function (t) {
    const cfg = CONFIG.match || { pass: 70 };
    if (!t.drawnEnough(0.7)) return;
    const r = StrokeCore.shapeScore(t.drawn, t.data, cfg.tolerance), m = r.score;
    // finished only when every stroke and dot of the letter has been drawn (at least 80% of each)
    if (m >= cfg.pass) { if (r.strokeMin >= 0.8) t.freeMatch = m; return; }
    if (t.tracer.idx > 0 || !t.drawnEnough(1.1)) return;   // following the dots: they go on stroke by stroke
    const p = U.phrase('match'), again = U.phrase('tryAgain');
    U.toast(`${p.ta} ${m}% · ${again.ta}`, `${p.en} ${m}% · ${again.en}`);
    Sound.say(again, { show: false }); Sound.fx.soft();
    const retries = (t.retries || 0) + 1;
    t.reset(t.cfg); t.retries = retries;
    this.redrawInk();
    this.drawTracks();
  };
  Slate.prototype.redrawInk = function () {
    const ink = this.cv.ink.getContext('2d'), prog = this.cv.prog.getContext('2d');
    ink.clearRect(0, 0, this.w, this.h); prog.clearRect(0, 0, this.w, this.h);
    for (const t of this.targets) for (const s of t.segs || []) this.drawSeg(s);
    this.clipProgress();
  };
  Slate.prototype.drawSeg = function (s) {
    const line = (ctx, color) => {
      ctx.lineCap = 'round'; ctx.lineWidth = s.w; ctx.strokeStyle = color;
      ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x + 0.01, s.b.y); ctx.stroke();
    };
    line(this.cv.ink.getContext('2d'), 'rgba(110,110,130,0.45)');
    line(this.cv.prog.getContext('2d'), this.opts.color);
  };
  // React to what the target says. Returns true when the target is finished.
  Slate.prototype.handle = function (t, r, a, b) {
    // The child's own line: grey underneath, and the same line in colour clipped to the letter,
    // so it is coloured inside the letter and grey only where it goes outside.
    const seg = { a, b, w: r.free ? t.brush : Math.max(5, STEM * (t.k || 1) * INK) };
    if (t.segs) t.segs.push(seg);
    this.drawSeg(seg);
    this.needClip = true;   // trimmed to the letters once per frame (frame()), not on every finger move
    if (r.hint) this.hint(t, r);
    if (r.strokeDone) { Sound.fx.pop(); this.drawTracks(); }
    if (r.letterDone) { this.targetDone(); return true; }
    return false;
  };
  // Keep the coloured line inside the letters: erase what lies outside every letter on the slate.
  Slate.prototype.clipProgress = function () {
    const prog = this.cv.prog, ctx = prog.getContext('2d');
    const mask = this.maskCanvas || (this.maskCanvas = document.createElement('canvas'));
    if (mask.width !== prog.width || mask.height !== prog.height) { mask.width = prog.width; mask.height = prog.height; }
    const m = mask.getContext('2d');
    m.setTransform(ctx.getTransform());
    m.clearRect(0, 0, this.w, this.h); m.fillStyle = '#000';
    for (const t of this.targets) if (t.fillGlyph && t.traceable) t.fillGlyph(m);
    ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(mask, 0, 0);
    ctx.restore();
  };
  Slate.prototype.hint = function (t, r) {
    const map = { wrongOrder: 'wrongOrder', otherEnd: 'otherEnd', startAtDot: 'startAtDot', stayOnLine: 'stayOnLine' };
    const p = U.phrase(map[r.hint], { n: r.n });
    U.toast(p.ta, p.en);
    Sound.say(p, { show: false });
    if (r.hint !== 'stayOnLine') Sound.fx.soft();
    if (r.at && t.gridPoint) { const q = t.gridPoint(r.at); this.flash = { x: q.x, y: q.y, r: t.badgeR() * 1.8 }; }
  };
  Slate.prototype.targetDone = function () {
    this.finger = false; this.flash = null;
    U.hideToast();   // an old hint must not cover the result
    let next = this.active + 1;
    while (next < this.targets.length && !this.targets[next].traceable) next++;
    this.active = next < this.targets.length ? next : -1;
    this.drawTracks();
    if (this.active === -1) {
      this.finished = true;
      let m = 0, d = 0, o = 0, sum = 0, n = 0, free = false;
      for (const t of this.targets) if (t.traceable) {
        const s = t.stats(); m += s.mistakes; d += s.drawLen; o += s.offLen;
        if (t.match && (CONFIG.match || {}).on) { sum += t.freeMatch != null ? t.freeMatch : t.match(); n++; if (t.freeMatch != null) free = true; }
      }
      const off = d ? o / d : 0;
      const match = n ? Math.round(sum / n) : null;
      const mc = CONFIG.match || {};
      const matchStars = match == null ? 3 : match >= (mc.stars3 || 90) ? 3 : match >= (mc.stars2 || 80) ? 2 : 1;
      // followed the dots: the usual star rules (and never more than the shape deserves);
      // drew the shape freely: stars from the match alone
      const stars = free ? matchStars : Math.min(StrokeCore.stars(m, off, CONFIG.stars), matchStars);
      this.opts.onDone({ stars, mistakes: m, offRatio: off, match });
    } else Sound.fx.pop();
  };
  Slate.prototype.destroy = function () {
    this.alive = false;
    cancelAnimationFrame(this.raf);
    clearTimeout(this._rt);
    window.removeEventListener('resize', this._resize);
    this.wrap.remove();
  };

  // Animated demonstration of the strokes of one StrokeTarget. Calls onEnd when finished.
  Slate.prototype.playDemo = function (onEnd) {
    const t = this.targets.find((x) => x instanceof StrokeTarget);
    if (!t) { onEnd && onEnd(); return; }
    const ink = this.cv.prog.getContext('2d');   // the demo colours the letter shape itself
    ink.clearRect(0, 0, this.w, this.h);
    const tr = t.tracer, speed = 70;   // grid units per second
    let i = 0, s = 0, last = null, pause = 0.5;
    const tw = t.cfg.trackWidth * t.k;
    // every numbered start dot still to come is shown (drawn by frame() above the line)
    this.demoTarget = t; this.demoFrom = 0;
    t.drawTrack(this.cv.track.getContext('2d'), 'active', this.opts.color);
    const step = (now) => {
      if (!this.alive) return;
      const dt = last == null ? 0 : Math.min(0.12, (now - last) / 1000); last = now;   // keeps speed on slow phones
      if (pause > 0) { pause -= dt; }
      else {
        const st = tr.strokes[i];
        const s0 = s;
        s = st.dot ? st.len : Math.min(st.len, s + speed * dt);
        ink.lineCap = 'round'; ink.lineJoin = 'round'; ink.lineWidth = Math.max(5, STEM * t.k * INK); ink.strokeStyle = this.opts.color;
        t.path(ink, st, s0, Math.max(s, s0 + 0.01)); ink.stroke();   // thin centre line: stays inside, no clipping
        const p = StrokeCore.pointAt(st, s).p;
        this.demoDot = { x: t.X(p), y: t.Y(p), r: Math.max(8, tw * 0.3) };
        if (s >= st.len) {
          Sound.fx.tick();
          i++; s = 0; pause = 0.45;
          this.drawTracks(); t.drawTrack(this.cv.track.getContext('2d'), 'active', this.opts.color);
          this.demoFrom = i;
          if (i >= tr.strokes.length) { this.demoDot = null; onEnd && onEnd(); return; }
        }
      }
      this.demoRaf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(this.demoRaf);
    this.demoRaf = requestAnimationFrame(step);
  };

  // ---------- layouts
  // One letter, as big as fits: the box around both the font glyph and its strokes.
  function layoutLetter(ctx, w, h, targets) {
    const t = targets[0];
    if (!(t instanceof StrokeTarget)) return layoutRow(ctx, w, h, targets);
    ctx.font = font(t.script, 1000);
    const g = ctx.measureText(t.text), U12 = (1000 * GRID_EM) / 100;   // font units per grid unit (12)
    const half = t.cfg.trackWidth / 2;
    const b = {
      x0: Math.min(t.bbox.x0 - half, -(g.actualBoundingBoxLeft || 0) / U12),
      x1: Math.max(t.bbox.x1 + half, (g.actualBoundingBoxRight || 0) / U12),
      y0: Math.min(t.bbox.y0 - half, BASE - (g.actualBoundingBoxAscent || 0) / U12),
      y1: Math.max(t.bbox.y1 + half, BASE + (g.actualBoundingBoxDescent || 0) / U12),
    };
    const m = 4;   // margin (grid units) so the outline never touches the edge
    const bw = b.x1 - b.x0 + m * 2, bh = b.y1 - b.y0 + m * 2;
    const k = Math.min((w * 0.92) / bw, (h * 0.92) / bh);
    const px = (k * 100) / GRID_EM;
    const penX = (w - bw * k) / 2 - (b.x0 - m) * k;
    const base = (h - bh * k) / 2 + (BASE - (b.y0 - m)) * k;
    t.place(ctx, penX, base, px);
  }
  // A row of letters (a word) laid out with the font's own spacing.
  function layoutRow(ctx, w, h, targets) {
    let px = Math.min(h * 0.62, w * 0.8);
    const width = (size) => targets.reduce((s, t) => s + t.advance(ctx, size), 0);
    for (let i = 0; i < 40 && width(px) > w * 0.94; i++) px *= 0.92;
    let x = (w - width(px)) / 2;
    const base = h / 2 + px * 0.28;
    for (const t of targets) { const a = t.advance(ctx, px); t.place(ctx, x, base, px); x += a; }
  }

  window.Trace = { font, hasStrokes, fitStrokes, StrokeTarget, TextTarget, FreeTarget, targetFor, Slate, layoutLetter, layoutRow };
})();
