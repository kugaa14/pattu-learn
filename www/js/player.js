// Activities and the lesson player.
//
// An activity is one step of a lesson, in its own file in www/activities/:
//   registerActivity('name', {
//     start(screen, item, options, done) { ...build UI in screen; call done({ stars, saveAs }) },
//     stop() { ...clear timers and listeners },
//     skip(item) { optional: return true if this step makes no sense for this item },
//   });
// The player reads the steps from flow.js, runs them in order, shows a row of dots,
// saves results and shows a "Next" button between steps.
(function () {
  'use strict';
  const ACTIVITIES = {};
  window.ACTIVITIES = ACTIVITIES;
  window.registerActivity = function (name, impl) { ACTIVITIES[name] = impl; };

  // The steps for one item: [{ step: 'watch', options: {...} }, ...]
  function stepsFor(item) {
    let flow = item.flow || item.section.flow || 'default';
    if (typeof flow === 'string') flow = window.FLOW[flow] || window.FLOW.default;
    return flow
      .map((s) => (typeof s === 'string' ? { step: s, options: {} } : { step: s.step, options: s }))
      .filter((s) => {
        if (CONFIG.steps[s.step] === false) return false;
        const a = ACTIVITIES[s.step];
        if (!a) { console.warn('Unknown step in flow:', s.step); return false; }
        return !(a.skip && a.skip(item, s.options));
      });
  }

  // Confetti + stars. Respects reduced motion.
  function celebrate(host, starsWon, match) {
    Sound.fx.chime();
    const box = U.el('div.celebrate');
    if (starsWon) {
      const row = U.el('div.stars-big');
      for (let i = 1; i <= 3; i++) row.appendChild(U.el('span.star' + (i <= starsWon ? '.on' : ''), { style: { animationDelay: i * 0.18 + 's' } }, '★'));
      box.appendChild(row);
    }
    if (match != null) {   // how well the drawing matched the letter
      const p = U.phrase('match');
      box.appendChild(U.el('div.match-score', null, U.el('b', null, match + '%'), U.bi(p.ta, p.en)));
    }
    if (!U.reducedMotion()) {
      const colors = ['#F2694B', '#2F7DE1', '#0FA39A', '#FFB400', '#9B5DE5'];
      for (let i = 0; i < 36; i++) {
        box.appendChild(U.el('i.confetti', { style: {
          left: Math.random() * 100 + '%', background: colors[i % colors.length],
          animationDelay: Math.random() * 0.5 + 's', animationDuration: 1.6 + Math.random() * 1.2 + 's',
          transform: `rotate(${Math.random() * 360}deg)`,
        } }));
      }
    }
    host.appendChild(box);
    return box;
  }

  function Player(host, item, hooks) {
    this.host = host; this.item = item; this.hooks = hooks || {};
    this.steps = stepsFor(item);
    this.index = -1; this.current = null;
    this.results = [];
    host.replaceChildren();
    host.classList.add('lesson');
    host.style.setProperty('--section', item.color);
    this.top = U.el('div.lesson-top');
    this.dots = U.el('div.dots', { 'aria-hidden': 'true' });
    this.top.append(
      U.backButton(() => this.exit()),   // to the letters
      U.el('div.lesson-letter', null, item.letter),
      this.prev = U.el('button.btn-icon.btn-back', { 'aria-label': 'Previous step', onclick: () => this.back() }, '‹'),
      this.dots,
      this.skip = U.el('button.btn-icon.btn-back', { 'aria-label': 'Skip', onclick: () => this.go(this.index + 1) }, '›'),
    );
    this.screen = U.el('div.screen');
    host.append(this.top, this.screen);
    Store.countAttempt(item.id);
    this.go(0);
  }
  Player.prototype.drawDots = function () {
    this.dots.replaceChildren(...this.steps.map((s, i) =>
      U.el('span.dot' + (i < this.index ? '.done' : i === this.index ? '.now' : ''))));
  };
  Player.prototype.stopCurrent = function () {
    Sound.stop();
    U.hideToast();
    if (this.current) { try { this.current.stop(); } catch (e) { console.error(e); } }
    this.current = null;
  };
  Player.prototype.go = function (i) {
    this.stopCurrent();
    this.index = i;
    this.prev.style.visibility = i > 0 ? '' : 'hidden';
    this.skip.style.visibility = i < this.steps.length ? '' : 'hidden';
    this.drawDots();
    this.screen.replaceChildren();
    if (i >= this.steps.length) return this.finish();
    const s = this.steps[i];
    const act = ACTIVITIES[s.step];
    this.current = act;
    const stepScreen = U.el('div.step.step-' + s.step);
    this.screen.appendChild(stepScreen);
    let finished = false;
    act.start(stepScreen, this.item, s.options, (result) => {
      if (finished || this.index !== i) return;
      finished = true;
      this.stepDone(i, result || {});
    });
  };
  Player.prototype.stepDone = function (i, result) {
    this.results[i] = result;
    Store.record(this.item.id, result);
    const layer = U.el('div.between');
    if (result.stars) celebrate(layer, result.stars, result.match);
    const p = U.phrase('next');
    layer.appendChild(U.el('button.btn-big.next', { onclick: () => this.go(i + 1) }, U.bi(p.ta, p.en), U.el('span.arrow', null, '➜')));
    this.screen.appendChild(layer);
    // The stars take the place of the instruction (not needed any more), so they never cover the letter.
    const stars = layer.querySelector('.stars-big'), ins = this.screen.querySelector('.step .instruction');
    if (stars && ins) {
      const a = ins.getBoundingClientRect(), b = layer.getBoundingClientRect();
      if (a.height > 0) {
        ins.style.visibility = 'hidden';
        stars.classList.add('in-place');
        Object.assign(stars.style, { top: a.top - b.top + 'px', height: a.height + 'px',
          fontSize: Math.min(110, Math.max(36, a.height * 0.9)) + 'px' });
      }
    }
  };
  Player.prototype.finish = function () {
    // a lesson counts as done only when every step was done (› skips a step)
    if (this.steps.every((s, i) => this.results[i])) Store.markDone(this.item.id);
    const prog = Store.peek(this.item.id);
    const wrap = U.el('div.finish');
    celebrate(wrap, prog.stars || 0);
    const stars = wrap.querySelector('.stars-big');   // stars in the flow, above the letter (never on top of it)
    if (stars) wrap.appendChild(stars);
    wrap.appendChild(U.el('div.finish-letter', { style: { color: this.item.color } }, this.item.letter));
    const p = U.phrase('veryGood');
    wrap.appendChild(U.el('div.finish-praise', null, U.bi(p.ta, p.en)));
    Sound.say(p, { show: false });
    const n = U.phrase('next');
    const row = U.el('div.finish-buttons');
    if (this.hooks.next) row.appendChild(U.el('button.btn-big.next', { onclick: () => this.hooks.next() }, U.bi(n.ta, n.en), U.el('span.arrow', null, '➜')));
    row.appendChild(U.el('button.btn-big.secondary', { 'aria-label': 'Letters', onclick: () => this.exit() }, '▦'));
    wrap.appendChild(row);
    this.screen.replaceChildren(wrap);
  };
  // Back: the previous step, or out of the lesson from the first step.
  Player.prototype.back = function () {
    if (this.index > 0) this.go(Math.min(this.index, this.steps.length) - 1);
    else this.exit();
  };
  Player.prototype.exit = function () {
    this.stopCurrent();
    if (this.hooks.exit) this.hooks.exit();
  };
  Player.prototype.destroy = function () { this.stopCurrent(); };

  window.Player = Player;
  window.celebrate = celebrate;
  Player.stepsFor = stepsFor;
})();
