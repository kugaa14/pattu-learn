// Tracing engine: a drawing slate plus "targets" (letters to trace).
//
//   FreeTarget  = trace by colouring in the letter shape (coverage check). Used when a
//                 letter has no stroke data yet. (Stroke-order tracing is added in Phase 2.)
//
// A target object has: layout box (x, y, size), drawTrack(ctx, mode), hit(x, y, r) -> onTrack,
// progress() 0..1, done(). The slate handles canvases, finger input and ink.
(function () {
  'use strict';

  // Stars from mistakes and the share of drawing that was off the track (1..3, never 0).
  function stars(mistakes, offRatio) {
    const r = CONFIG.stars;
    let s = 3;
    if (mistakes > 0) s--;
    if (offRatio > r.offTrackLose1) s--;
    if (mistakes >= r.mistakesLose2 || offRatio > r.offTrackLose2) s--;
    return Math.max(1, s);
  }

  // CSS font for tracing a script ('ta' or 'en').
  function font(script, px) {
    return script === 'ta' ? `700 ${px}px "Noto Sans Tamil"` : `700 ${px}px "Andika"`;
  }

  // ---- FreeTarget: one letter (grapheme) traced by colouring it in.
  // cx = centre x, base = baseline y, px = font size.
  function FreeTarget(text, script) {
    this.text = text; this.script = script;
    this.covered = null; this.total = 0;
  }
  FreeTarget.prototype.place = function (ctx, cx, base, px, tol) {
    this.cx = cx; this.base = base; this.px = px;
    ctx.font = font(this.script, px);
    const m = ctx.measureText(this.text);
    this.w = m.width;
    const left = cx - m.width / 2;
    this.left = left;
    // bounding box of the ink
    const bx0 = left - (m.actualBoundingBoxLeft > 0 ? m.actualBoundingBoxLeft : 0) - tol;
    const by0 = base - (m.actualBoundingBoxAscent || px * 0.8) - tol;
    const bx1 = left + (m.actualBoundingBoxRight || m.width) + tol;
    const by1 = base + (m.actualBoundingBoxDescent || px * 0.2) + tol;
    // low-resolution masks: "inside" (the letter) and "near" (letter + tolerance)
    const cell = this.cell = Math.max(3, Math.round(px / 60));
    const cw = Math.ceil((bx1 - bx0) / cell), ch = Math.ceil((by1 - by0) / cell);
    this.ox = bx0; this.oy = by0; this.cw = cw; this.ch = ch;
    const mk = document.createElement('canvas'); mk.width = cw; mk.height = ch;
    const g = mk.getContext('2d', { willReadFrequently: true });
    g.scale(1 / cell, 1 / cell); g.translate(-bx0, -by0);
    g.font = font(this.script, px); g.textBaseline = 'alphabetic';
    g.fillStyle = '#000'; g.fillText(this.text, left, base);
    const inside = g.getImageData(0, 0, cw, ch).data;
    g.lineWidth = tol * 2; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.strokeText(this.text, left, base);
    const near = g.getImageData(0, 0, cw, ch).data;
    this.inside = new Uint8Array(cw * ch); this.near = new Uint8Array(cw * ch);
    let total = 0;
    for (let i = 0; i < cw * ch; i++) {
      if (inside[i * 4 + 3] > 110) { this.inside[i] = 1; total++; }
      if (near[i * 4 + 3] > 20 || this.inside[i]) this.near[i] = 1;
    }
    this.total = total;
    this.covered = new Uint8Array(cw * ch);
    this.count = 0;
  };
  FreeTarget.prototype.drawTrack = function (ctx, mode) {
    ctx.font = font(this.script, this.px);
    ctx.lineJoin = 'round';
    if (mode === 'active') {
      ctx.lineWidth = Math.max(3, this.px * 0.035);
      ctx.strokeStyle = CONFIG.colors.trackEdge; ctx.strokeText(this.text, this.left, this.base);
      ctx.fillStyle = CONFIG.colors.track; ctx.fillText(this.text, this.left, this.base);
    } else {
      ctx.fillStyle = mode === 'done' ? 'rgba(255,255,255,0.55)' : 'rgba(27,47,107,0.13)';
      ctx.fillText(this.text, this.left, this.base);
    }
  };
  // Mark letter cells under the brush; returns true if the point is on (or near) the letter.
  FreeTarget.prototype.hit = function (x, y, r) {
    const c = this.cell;
    const gx = Math.floor((x - this.ox) / c), gy = Math.floor((y - this.oy) / c);
    const rr = Math.ceil(r / c);
    for (let j = gy - rr; j <= gy + rr; j++) {
      if (j < 0 || j >= this.ch) continue;
      for (let i = gx - rr; i <= gx + rr; i++) {
        if (i < 0 || i >= this.cw) continue;
        if ((i - gx) * (i - gx) + (j - gy) * (j - gy) > rr * rr) continue;
        const k = j * this.cw + i;
        if (this.inside[k] && !this.covered[k]) { this.covered[k] = 1; this.count++; }
      }
    }
    if (gx < 0 || gy < 0 || gx >= this.cw || gy >= this.ch) return false;
    return !!this.near[gy * this.cw + gx];
  };
  FreeTarget.prototype.progress = function () { return this.total ? this.count / this.total : 1; };

  // ---- Slate: canvases + finger input. opts: { color, script, onDone(result), onProgress }
  // slate.setTargets(list, layoutFn) ; layoutFn(ctx, w, h, targets, tol) must call target.place(...)
  function Slate(host, opts) {
    this.opts = opts;
    this.host = host;
    this.wrap = U.el('div.slate');
    this.trackCv = U.el('canvas.track');
    this.inkCv = U.el('canvas.ink');
    this.wrap.append(this.trackCv, this.inkCv);
    host.appendChild(this.wrap);
    this.targets = []; this.active = 0;
    this.reset();
    this._down = this.down.bind(this); this._move = this.move.bind(this); this._up = this.up.bind(this);
    this.inkCv.addEventListener('pointerdown', this._down);
    this.inkCv.addEventListener('pointermove', this._move);
    this.inkCv.addEventListener('pointerup', this._up);
    this.inkCv.addEventListener('pointercancel', this._up);
    this._resize = () => { clearTimeout(this._rt); this._rt = setTimeout(() => this.relayout(), 150); };
    window.addEventListener('resize', this._resize);
  }
  Slate.prototype.reset = function () {
    this.drawLen = 0; this.offLen = 0; this.mistakes = 0;
    this.offRun = 0; this.last = null; this.finished = false;
  };
  Slate.prototype.setTargets = function (targets, layoutFn) {
    this.targets = targets; this.layoutFn = layoutFn; this.active = 0;
    this.relayout();
  };
  Slate.prototype.relayout = function () {
    const r = this.wrap.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width; this.h = r.height;
    for (const cv of [this.trackCv, this.inkCv]) {
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const t = Store.tracing();
    const ctx = this.trackCv.getContext('2d');
    this.layoutFn(ctx, this.w, this.h, this.targets, t);
    this.brush = Math.max(8, (this.targets[0] ? this.targets[0].px : 200) * 0.07 * t.brush);
    // a re-layout (e.g. phone rotated) starts this trace again
    this.reset(); this.active = 0;
    this.inkCv.getContext('2d').clearRect(0, 0, this.w, this.h);
    this.drawTracks();
  };
  Slate.prototype.drawTracks = function () {
    const ctx = this.trackCv.getContext('2d');
    ctx.clearRect(0, 0, this.w, this.h);
    this.targets.forEach((tg, i) => tg.drawTrack(ctx, i === this.active ? 'active' : i < this.active ? 'done' : 'todo'));
  };
  Slate.prototype.pt = function (e) {
    const r = this.inkCv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  Slate.prototype.down = function (e) {
    if (this.finished) return;
    e.preventDefault();
    try { this.inkCv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    this.last = this.pt(e);
    this.paint(this.last, this.last);
  };
  Slate.prototype.move = function (e) {
    if (!this.last || this.finished) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of (evs.length ? evs : [e])) {
      const p = this.pt(ev);
      this.paint(this.last, p);
      this.last = p;
      if (this.finished) break;
    }
  };
  Slate.prototype.up = function () { this.last = null; this.offRun = 0; };

  // Draw ink from a to b, test it against the active target, and update counters.
  Slate.prototype.paint = function (a, b) {
    const tg = this.targets[this.active];
    if (!tg) return;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(d / (this.brush / 3)));
    let onTrack = true;
    for (let s = 1; s <= steps; s++) {
      const x = a.x + ((b.x - a.x) * s) / steps, y = a.y + ((b.y - a.y) * s) / steps;
      if (!tg.hit(x, y, this.brush * 0.6)) onTrack = false;
    }
    if (d === 0) onTrack = tg.hit(b.x, b.y, this.brush * 0.6);
    this.drawLen += d || 1;
    if (!onTrack) {
      this.offLen += d || 1;
      this.offRun += d || 1;
      if (this.offRun > tg.px * 0.35) {   // wandered far off: one mistake per wander
        this.offRun = -1e9;
        this.mistakes++;
        const p = U.phrase('stayOnLine'); U.toast(p.ta, p.en); Sound.say(p, { show: false });
      }
    } else if (this.offRun > 0) this.offRun = 0;

    const ctx = this.inkCv.getContext('2d');
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = this.brush;
    ctx.strokeStyle = onTrack ? this.opts.color : 'rgba(120,120,140,0.45)';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + 0.01, b.y); ctx.stroke();

    if (this.opts.onProgress) this.opts.onProgress(this.active, tg.progress());
    if (tg.progress() >= Store.tracing().coverage) this.next();
  };
  Slate.prototype.next = function () {
    Sound.fx.pop();
    this.active++;
    this.last = null;
    this.drawTracks();
    if (this.active >= this.targets.length) {
      this.finished = true;
      const off = this.drawLen ? this.offLen / this.drawLen : 0;
      this.opts.onDone({ stars: stars(this.mistakes, off), mistakes: this.mistakes, offRatio: off });
    } else if (this.opts.onActive) this.opts.onActive(this.active);
  };
  Slate.prototype.destroy = function () {
    window.removeEventListener('resize', this._resize);
    clearTimeout(this._rt);
    this.wrap.remove();
  };

  // Lay out a row of targets centred in the slate, as big as fits.
  function layoutRow(ctx, w, h, targets, t) {
    let px = Math.min(h * 0.72, w * 0.8);
    const widthAt = (size) => targets.reduce((sum, tg) => { ctx.font = font(tg.script, size); return sum + ctx.measureText(tg.text).width; }, 0);
    const gap = targets.length > 1 ? 0.06 : 0;
    for (let i = 0; i < 30 && widthAt(px) * (1 + gap) > w * 0.92; i++) px *= 0.9;
    const total = widthAt(px) * (1 + gap);
    let x = (w - total) / 2;
    const base = h / 2 + px * 0.3;
    const tol = px * 0.035 * t.offTrack;
    for (const tg of targets) {
      ctx.font = font(tg.script, px);
      const tw = ctx.measureText(tg.text).width;
      tg.place(ctx, x + (tw * (1 + gap)) / 2, base, px, tol);
      x += tw * (1 + gap);
    }
  }

  window.Trace = { stars, font, FreeTarget, Slate, layoutRow };
})();
