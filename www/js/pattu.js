// Pattu, the playful silkworm: the app's friend. Drawn in code (SVG), so it can move: the body crawls in a wave,
// the head nods, the antennae sway and the eyes blink (css/pattu.css). No picture file, works offline.
//   Pattu.make('splash' | 'home')  -> an <svg> element
//   Pattu.splash()                  shown when the app starts (this file runs before the rest loads)
//   Pattu.ready()                   app.js calls it when the first screen is drawn; the splash then leaves
// Switch the start screen off: CONFIG.splash.on = false (data/config.js).
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const LINE = '#5A2E16', BODY = '#FBEFD3', SHINE = '#FFFAEE', FOOT = '#F2C46A', CHEEK = '#F6A99A',
    MOUTH = '#E8736C', EYE = '#4A1E0E', KNOB = '#6B3518';

  function s(tag, attrs, kids) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    (kids || []).forEach((c) => c && n.appendChild(c));
    return n;
  }
  const line = { stroke: LINE, 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  const ring = (cx, cy, r, fill, more) => s('circle', Object.assign({ cx, cy, r, fill }, line, more));

  // One body segment: round, with a shine and two little feet. --i makes each one rise a moment after the last.
  function segment(cx, cy, r, i) {
    return s('g', { class: 'pt-seg', style: '--i:' + i }, [
      s('ellipse', Object.assign({ cx: cx - r * 0.35, cy: cy + r * 0.92, rx: r * 0.22, ry: r * 0.16, fill: FOOT }, line, { 'stroke-width': 2.4 })),
      s('ellipse', Object.assign({ cx: cx + r * 0.4, cy: cy + r * 0.92, rx: r * 0.22, ry: r * 0.16, fill: FOOT }, line, { 'stroke-width': 2.4 })),
      ring(cx, cy, r, BODY),
      s('ellipse', { cx: cx - r * 0.25, cy: cy - r * 0.5, rx: r * 0.32, ry: r * 0.16, fill: SHINE, opacity: 0.9 }),
    ]);
  }

  function make(kind) {
    // tight box round the drawing, so Pattu can sit close to the words beside it
    const svg = s('svg', { viewBox: '32 4 212 182', class: 'pattu pattu-' + (kind || 'home'), role: 'img', 'aria-label': 'Pattu' });
    // from the tail to the chest, so the front ones are drawn on top
    const body = s('g', { class: 'pt-body' }, [
      segment(214, 158, 21, 4), segment(186, 156, 25, 3), segment(154, 153, 28, 2), segment(118, 150, 31, 1),
    ]);
    const antenna = (side) => s('g', { class: 'pt-ant pt-ant-' + side }, [
      s('path', Object.assign({ d: side === 'l' ? 'M76 52 Q70 22 50 18' : 'M110 52 Q118 22 138 18', fill: 'none' }, line, { stroke: LINE, 'stroke-width': 9 })),
      s('path', { d: side === 'l' ? 'M76 52 Q70 22 50 18' : 'M110 52 Q118 22 138 18', fill: 'none', stroke: BODY, 'stroke-width': 4, 'stroke-linecap': 'round' }),
      ring(side === 'l' ? 47 : 141, 18, 9, KNOB),
      s('circle', { cx: side === 'l' ? 44 : 138, cy: 15, r: 2.6, fill: '#E9B9A6' }),
    ]);
    const eyes = s('g', { class: 'pt-eyes' }, [
      s('ellipse', { cx: 74, cy: 92, rx: 12, ry: 15, fill: EYE }),
      s('ellipse', { cx: 112, cy: 92, rx: 12, ry: 15, fill: EYE }),
      s('circle', { cx: 77, cy: 86, r: 4, fill: '#fff' }),
      s('circle', { cx: 115, cy: 86, r: 4, fill: '#fff' }),
    ]);
    const head = s('g', { class: 'pt-head' }, [
      antenna('l'), antenna('r'),
      // hands held together under the chin
      ring(84, 140, 11, BODY), ring(102, 140, 11, BODY),
      s('ellipse', Object.assign({ cx: 93, cy: 90, rx: 52, ry: 47, fill: BODY }, line)),
      s('ellipse', { cx: 72, cy: 60, rx: 14, ry: 7, fill: SHINE, transform: 'rotate(-20 72 60)' }),
      eyes,
      s('ellipse', { cx: 58, cy: 110, rx: 9, ry: 6, fill: CHEEK, opacity: 0.85 }),
      s('ellipse', { cx: 128, cy: 110, rx: 9, ry: 6, fill: CHEEK, opacity: 0.85 }),
      s('path', Object.assign({ d: 'M85 109 Q89 113 93 109 Q97 113 101 109', fill: 'none' }, line, { 'stroke-width': 2.4 })),
      s('path', Object.assign({ d: 'M88 111 Q93 124 98 111 Z', fill: MOUTH }, line, { 'stroke-width': 2 })),
    ]);
    // drawn looking left; turned round so Pattu faces right: it crawls forwards on the start screen and looks
    // at the app name on the home screen
    svg.appendChild(s('g', { transform: 'translate(276 0) scale(-1 1)' }, [body, s('g', { class: 'pt-front' }, [head])]));
    return svg;
  }

  // ---------- start screen: Pattu crawls in on a silk thread, the name appears, then the app opens
  let shown = null, minUntil = 0, isReady = false;
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function splash() {
    const cfg = window.CONFIG && CONFIG.splash;
    if (cfg && cfg.on === false) return;
    const P = window.PHRASES && PHRASES.pattuHello;
    const thread = s('svg', { class: 'pt-silk', viewBox: '0 0 400 40', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [
      s('path', { d: 'M0 20 C40 4 70 36 110 20 S180 4 220 20 S290 36 330 20 S380 8 400 20', fill: 'none', stroke: '#fff',
        'stroke-width': 4, 'stroke-linecap': 'round', pathLength: 100 }),
    ]);
    const walker = document.createElement('div');
    walker.className = 'pt-walker';
    walker.appendChild(make('splash'));
    const title = document.createElement('div');
    title.className = 'pt-title';
    title.innerHTML = '<span class="pt-name"></span><span class="pt-hello"></span><span class="pt-hello en"></span>';
    const [name, ta, en] = title.children;
    name.textContent = (window.CONFIG && CONFIG.APP_NAME) || 'Pattu Learn';
    if (P) { ta.textContent = P.ta; en.textContent = P.en; }
    shown = document.createElement('div');
    shown.className = 'pt-splash' + (calm() ? ' calm' : '');
    shown.setAttribute('aria-label', name.textContent);
    const stage = document.createElement('div');
    stage.className = 'pt-stage';
    stage.append(thread, walker);
    shown.append(stage, title);
    shown.addEventListener('pointerdown', leave);   // a tap skips it
    document.body.appendChild(shown);
    minUntil = Date.now() + ((cfg && cfg.seconds) || 2.8) * (calm() ? 400 : 1000);
    setTimeout(() => { if (isReady) leave(); }, minUntil - Date.now());
    setTimeout(leave, 8000);   // never stay longer than this, even if the app is slow
  }

  function ready() {
    isReady = true;
    if (shown && Date.now() >= minUntil) leave();
  }
  function leave() {
    if (!shown || shown.classList.contains('out')) return;
    const box = shown;
    box.classList.add('out');
    setTimeout(() => box.remove(), 450);
    shown = null;
  }

  window.Pattu = { make, splash, ready };
  if (document.body) splash();
})();
