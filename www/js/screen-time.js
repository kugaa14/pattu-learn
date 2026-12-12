// Screen time on screen: counts active use, warns, shows the break / rest / bedtime screens, and the parent panel.
// The rules are in js/screen-time-core.js. Switched off by CONFIG.screenTime.on = false (nothing runs then).
// Any page can use it: ScreenTime.setWatching(true/false) while a video plays, ScreenTime.videoEnded(),
// ScreenTime.mayContinue() before starting the next video. On a stop it sends the window event 'screentime:stop'.
(function () {
  'use strict';
  const C = window.ScreenTimeCore;
  const KEY = 'pattu-learn-screen-time';
  const { el, bi } = U;
  const ph = (id, vars) => { const p = U.phrase(id, vars); return bi(p.ta, p.en); };
  const on = () => !!(window.CONFIG && CONFIG.screenTime && CONFIG.screenTime.on);
  const cfg = () => CONFIG.screenTime;

  let s = C.blank();
  let lastTouch = 0, watching = false, savedAt = 0, started = false;
  let cover = null, coverKind = '', graceFrom = 0, warned = '';

  const onVideos = () => /^#\/watch/.test(location.hash);
  const inParent = () => /^#\/parent/.test(location.hash);
  const testMode = () => !!s.settings.test;
  const warnSecs = () => (testMode() ? 30 : cfg().warnMinutes * 60);
  const graceMs = () => (testMode() ? 30000 : cfg().graceMinutes * 60000);
  const save = () => { savedAt = Date.now(); Store.saveOther(KEY, s); };
  const fmt = (secs) => Math.floor(secs / 60) + ':' + String(Math.max(0, secs) % 60).padStart(2, '0');

  async function start() {
    if (!on() || started) return;
    started = true;
    s = C.clean(await Store.loadOther(KEY));
    s.lastTick = Date.now();
    const touched = () => { lastTouch = Date.now(); };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((t) => document.addEventListener(t, touched, { capture: true, passive: true }));
    // in the background nothing is counted (Page Visibility also works in the Android WebView)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { tick(); save(); } else { s.lastTick = Date.now(); tick(); }
    });
    window.addEventListener('pagehide', save);
    window.addEventListener('hashchange', () => setTimeout(tick, 0));
    setInterval(tick, 1000);
    tick();
  }

  function tick() {
    if (!on() || !started) return;
    const now = Date.now();
    const seen = document.visibilityState !== 'hidden';
    const active = seen && !cover && !inParent() && (watching || now - lastTouch < cfg().activeSeconds * 1000);
    C.tick(s, now, active, onVideos() ? 'videos' : 'other');
    if (now - savedAt > 15000) save();
    if (inParent()) { hide(); return; }
    const r = C.check(s, now, onVideos(), warnSecs());
    if (r.state === 'ok' || r.state === 'warn') {
      graceFrom = 0;
      hide();
      if (r.state === 'warn') warn(now);
      return;
    }
    if (r.state === 'break') { show('break', r.left); return; }
    // limit, bedtime or a break is due: a playing video may finish first (at most graceMinutes)
    if (watching && onVideos() && !cover) {
      if (!graceFrom) graceFrom = now;
      if (now - graceFrom < graceMs()) return;
    }
    graceFrom = 0;
    if (r.state === 'breakDue') { C.startBreak(s, now); save(); show('break', s.settings.breakMins * 60); }
    else if (r.state === 'bedtime') show('bedtime');
    else show(r.kind === 'videos' ? 'restVideos' : 'restApp');
  }

  // gentle warning, once a day for each place (videos / the rest of the app)
  function warn(now) {
    const k = C.dayKey(now) + (onVideos() ? 'v' : 'a');
    if (warned === k) return;
    warned = k;
    const p = U.phrase('stWarn');
    U.toast('⏳ ' + p.ta, p.en, 6000);
    if (!watching) Sound.say(p, { show: false });
  }

  const COVERS = {
    break:      { phrase: 'stBreak',      picture: null },
    restVideos: { phrase: 'stRestVideos', picture: '🌙' },
    restApp:    { phrase: 'stRestApp',    picture: '🌙' },
    bedtime:    { phrase: 'stBedtime',    picture: '😴' },
  };

  function show(kind, left) {
    if (cover && coverKind === kind) {
      const count = cover.querySelector('.st-count');
      if (count && left != null) count.textContent = fmt(left);
      return;
    }
    hide();
    coverKind = kind;
    window.dispatchEvent(new Event('screentime:stop'));   // the video page pauses its players
    Sound.stop();
    const c = COVERS[kind];
    // only the videos are stopped: the child can go back to the rest of the app
    const restOk = onVideos() && ['ok', 'warn'].includes(C.check(s, Date.now(), false, warnSecs()).state);
    cover = el('div.st-cover.st-' + kind, { role: 'dialog', 'aria-modal': 'true' },
      el('div.st-picture', { 'aria-hidden': 'true' }, c.picture || [el('span.st-pose', null, '🙆'), el('span.st-pose.two', null, '🥤')]),
      el('p.st-text', null, ph(c.phrase)),
      kind === 'break' ? el('div.st-count', null, fmt(left || 0)) : null,
      restOk ? el('button.btn-big.st-home', { onclick: () => { location.hash = '#/home'; } }, '🏠 ', ph('stGoHome')) : null,
      el('div.st-parent', null, Parent.lockButton(() => parentUnlock(kind)), el('span.st-parent-label', null, ph('stForParents'))));
    document.body.appendChild(cover);
    Sound.say(U.phrase(c.phrase), { show: false });
  }
  function hide() {
    if (cover) cover.remove();
    cover = null; coverKind = '';
  }

  // After the 3-second hold: a sum only a grown-up can do quickly, then "+10 minutes" or "unlock for today".
  function mathGate() {
    return new Promise((resolve) => {
      const a = 3 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7), right = a * b;
      const answers = new Set([right]);
      while (answers.size < 4) { const x = right + (Math.floor(Math.random() * 9) - 4) * (1 + Math.floor(Math.random() * 3)); if (x > 0) answers.add(x); }
      const close = (v) => { box.remove(); resolve(v); };
      const box = el('div.modal.st-gate', null, el('div.modal-card', null,
        el('p.modal-text', null, ph('stForParents'), el('span.st-sum', null, a + ' × ' + b + ' = ?')),
        el('div.st-answers', null, U.shuffle([...answers]).map((n) => el('button.btn-big', {
          onclick: () => { if (n !== right) { const p = U.phrase('stWrong'); U.toast(p.ta, p.en); } close(n === right); },
        }, String(n)))),
        el('button.btn-big.secondary', { onclick: () => close(false) }, ph('cancel'))));
      document.body.appendChild(box);
    });
  }
  async function parentUnlock(kind) {
    if (!(await mathGate())) return;
    const choice = await new Promise((resolve) => {
      const close = (v) => { box.remove(); resolve(v); };
      const btn = (id, v) => el('button.btn-big', { onclick: () => close(v) }, ph(id));
      const box = el('div.modal.st-gate', null, el('div.modal-card', null,
        el('div.modal-buttons.st-choices', null,
          kind === 'break' ? btn('stEndBreak', 'end') : null,
          kind !== 'bedtime' && kind !== 'break' ? btn('stPlus10', 'plus') : null,
          btn('stUnlockToday', 'free'),
          el('button.btn-big.secondary', { onclick: () => close(null) }, ph('cancel')))));
      document.body.appendChild(box);
    });
    const now = Date.now();
    if (choice === 'end') C.endBreak(s, now);
    else if (choice === 'plus') C.addMinutes(s, now, 10);
    else if (choice === 'free') C.freeToday(s, now);
    else return;
    graceFrom = 0;
    save();
    hide();
  }

  // ---------- for the video page
  function setWatching(v) { watching = !!v; }
  function videoEnded() { watching = false; tick(); }
  // may the next video start now? (false: a break or the rest screen is coming)
  function mayContinue() {
    if (!on()) return true;
    return ['ok', 'warn'].includes(C.check(s, Date.now(), true, warnSecs()).state);
  }

  // ---------- the parent panel (inside the parent area, which is already behind the 3-second lock)
  function pickMinutes(current) {
    return new Promise((resolve) => {
      let n = current || 30;
      const step = testMode() ? 1 : 5;
      const out = el('span.st-pick-n', null, String(n));
      const change = (d) => { n = Math.min(300, Math.max(1, n + d)); out.textContent = String(n); };
      const close = (v) => { box.remove(); resolve(v); };
      const box = el('div.modal', null, el('div.modal-card', null,
        el('p.modal-text', null, ph('stSetMinutes')),
        el('div.st-pick', null, el('button.btn-big', { onclick: () => change(-step), 'aria-label': 'less' }, '−'), out,
          el('button.btn-big', { onclick: () => change(step), 'aria-label': 'more' }, '+')),
        el('div.modal-buttons', null,
          el('button.btn-big.secondary', { onclick: () => close(null) }, ph('cancel')),
          el('button.btn-big', { onclick: () => close(n) }, ph('ok')))));
      document.body.appendChild(box);
    });
  }

  // panel(redraw, part): the parent area's screen-time controls. part = 'usage' (today, 7 days, reset),
  // 'limits' (daily, session, break, hours) or 'videos' (YouTube on/off, ages, video limit); none = all of them.
  function panel(redraw, part) {
    if (!on()) return null;
    const st = s.settings, now = Date.now();
    const set = (k, v) => { st[k] = v; save(); redraw(); };
    const mins = (secs) => Math.round(secs / 60);
    const seg = (value, opts, apply) => el('div.seg.st-seg' + (opts.length === 2 ? '.wide' : ''), null, opts.map((o) => el('button' + (o.v === value ? '.on' : ''), {
      'aria-pressed': o.v === value ? 'true' : 'false', onclick: () => apply(o.v),
    }, o.label)));
    const label = (v) => (v ? String(v) : ph('off'));
    // a list of minutes + "other" (any number); test mode adds 1 and 2 minutes
    const minutes = (key, list) => {
      // Off first, then (test mode) 1 and 2, then the usual choices, then the parent's own number if it is another one
      const values = [0].concat(testMode() ? [1, 2] : [], list.filter((v) => v));
      if (!values.includes(st[key])) values.push(st[key]);
      const opts = values.map((v) => ({ v, label: label(v) })).concat({ v: 'other', label: ph('stOther') });
      return seg(st[key], opts, async (v) => {
        if (v !== 'other') return set(key, v);
        const n = await pickMinutes(st[key]);
        if (n != null) set(key, n);
      });
    };
    const row = (title, ...kids) => el('div.setting', null, el('h3', null, ph(title)), ...kids);

    const d = C.today(s, now);
    const week = C.lastDays(s, now, 7);
    const top = Math.max(1, ...week.map((w) => (w.videos + w.other) / 60));
    const chart = el('div.st-chart', { role: 'img', 'aria-label': 'Minutes used in the last 7 days' }, week.map((w) => el('div.st-day', null,
      el('span.st-num', null, String(mins(w.videos + w.other))),
      el('div.st-bar', null,
        el('span.st-a', { style: { height: (w.other / 60 / top) * 100 + '%' } }),
        el('span.st-v', { style: { height: (w.videos / 60 / top) * 100 + '%' } })),
      el('span.st-date', null, String(w.day)))));

    const hours = st.hours || { from: '07:00', to: '19:30' };
    const time = (k) => el('input.st-time', { type: 'time', value: hours[k], onchange: (e) => {
      if (!e.target.value) return;
      set('hours', Object.assign({}, hours, { [k]: e.target.value }));
    } });
    const age = (k) => el('select.st-age', { onchange: (e) => {
      const v = Number(e.target.value);
      if (k === 'ageMin') { st.ageMin = v; if (st.ageMax < v) st.ageMax = v; } else { st.ageMax = v; if (st.ageMin > v) st.ageMin = v; }
      save(); redraw();
    } }, [3, 4, 5, 6, 7, 8].map((n) => el('option', { value: n, selected: n === st[k] }, String(n))));
    const videosOn = !!(CONFIG.videos && CONFIG.videos.on);

    const usage = () => el('section.panel.st-panel', null,
      el('h2', null, '⏳ ', ph('stToday')),
      testMode() ? el('p.note.st-test', null, ph('stTest')) : null,
      el('div.st-today', null,
        el('span.st-chip.v', null, '📺 ', ph('stVideos'), el('b', null, String(mins(d.videos)))),
        el('span.st-chip.a', null, '✏️ ', ph('stActivities'), el('b', null, String(mins(d.other))))),
      el('h3', null, ph('stLast7')), chart,
      el('button.btn-big.secondary.st-reset', { onclick: async () => {
        if (await Parent.ask(ph('stConfirmReset'), 'yes')) { C.resetToday(s, Date.now()); warned = ''; save(); redraw(); }
      } }, ph('stReset')));
    const limits = () => el('section.panel.st-panel', null,
      el('h2', null, '⏱️ ', ph('stLimits')),
      row('stDaily', minutes('daily', cfg().dailyChoices)),
      row('stApplyTo', seg(st.applyTo, [{ v: 'all', label: ph('stWholeApp') }, { v: 'videos', label: ph('stVideosOnly') }], (v) => set('applyTo', v))),
      row('stSession', minutes('session', cfg().sessionChoices)),
      row('stBreakLen', seg(st.breakMins, (testMode() ? [1] : []).concat(cfg().breakChoices).map((v) => ({ v, label: String(v) })), (v) => set('breakMins', v))),
      row('stHours',
        seg(!!st.hours, [{ v: false, label: ph('off') }, { v: true, label: ph('on') }], (v) => set('hours', v ? hours : null)),
        st.hours ? el('div.st-hours', null, time('from'), el('span', null, '–'), time('to')) : null));
    const videos = () => videosOn ? el('section.panel.st-panel', null,
      el('h2', null, '📺 ', ph('stVideos')),
      row('stYouTube', seg(st.youtube !== false, [{ v: true, label: ph('on') }, { v: false, label: ph('off') }], (v) => set('youtube', v))),
      row('stAges', el('div.st-hours', null, age('ageMin'), el('span', null, '–'), age('ageMax'))),
      row('stVideoDaily', minutes('videoDaily', cfg().dailyChoices))) : null;
    if (part === 'usage') return usage();
    if (part === 'limits') return limits();
    if (part === 'videos') return videos();
    return el('div.st-all', null, usage(), limits(), videos());
  }

  // for the parent area's top line: minutes used today and minutes left (null = no limit)
  function summary() {
    if (!on()) return null;
    const now = Date.now(), d = C.today(s, now), c = C.check(s, now, true, 0);
    return { videos: Math.round(d.videos / 60), other: Math.round(d.other / 60),
      left: c.left == null ? null : Math.max(0, Math.round(c.left / 60)), state: c.state };
  }

  // Hidden test mode (for checking quickly): hold the version line in the parent area for 3 seconds.
  function testHold(node, redraw) {
    if (!on()) return node;
    let t = 0;
    const stop = () => clearTimeout(t);
    node.addEventListener('pointerdown', () => {
      t = setTimeout(() => { s.settings.test = !s.settings.test; save(); redraw(); }, 3000);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((e) => node.addEventListener(e, stop));
    return node;
  }

  // debug(): the live saved object, for checking in the browser console (tools/layout-check.js, manual tests)
  window.ScreenTime = { start, on, panel, summary, testHold, setWatching, videoEnded, mayContinue, settings: () => s.settings, tick, debug: () => s };
})();
