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
  // The minutes dialog (a slider with − and +): resolves the minutes, 0 = turned off, null = cancelled.
  const HINTS = { daily: 'stHintDaily', videoDaily: 'stHintVideo', session: 'stHintSession' };
  const TITLES = { daily: 'stWholeApp', videoDaily: 'stVideosOnly', session: 'stSession' };
  function pickMinutes(key, current, cap) {   // cap: the most it may be (videos: the whole-app limit)
    return new Promise((resolve) => {
      const step = 1, min = 1, max = cap || Math.max(180, current || 0);   // − and + change it by one minute
      let n = Math.min(max, current || (key === 'session' ? 20 : 30));
      const num = el('span.st-dial-n', null, String(n));
      const slider = el('input.st-slider', { type: 'range', min, max, step, value: n, 'aria-label': 'minutes',
        oninput: (e) => show(Number(e.target.value)) });
      const show = (v) => {
        n = Math.min(max, Math.max(min, v));
        num.textContent = String(n); slider.value = n;
        slider.style.setProperty('--fill', ((n - min) / (max - min)) * 100 + '%');
      };
      const close = (v) => { box.remove(); resolve(v); };
      // holding − or + keeps changing it (one minute at a time, faster after a moment)
      const hold = (d) => {
        let t = 0, n0 = 0;
        const go = () => { show(n + d); t = setTimeout(go, ++n0 > 5 ? 60 : 180); };
        const stop = () => clearTimeout(t);
        return { onpointerdown: (e) => { e.preventDefault(); stop(); n0 = 0; show(n + d); t = setTimeout(go, 450); },
          onpointerup: stop, onpointerleave: stop, onpointercancel: stop,
          onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(n + d); } } };
      };
      const box = el('div.modal.st-dialog', { role: 'dialog', 'aria-modal': 'true' }, el('div.modal-card', null,
        el('div.st-dial-head', null,
          el('span.st-dial-icon', null, key === 'session' ? '🙆' : '⏱️'),
          el('div', null,
            el('h2', null, ph(TITLES[key])),
            el('span.st-dial-state' + (current ? '.on' : ''), null, ph(current ? 'stTimerOn' : 'stTimerOff')))),
        el('p.note', null, ph(HINTS[key])),
        cap ? el('p.note.st-cap', null, ph('stVideoMax', { n: cap })) : null,
        el('div.st-dial', null,
          el('button.st-round', Object.assign({ 'aria-label': 'less' }, hold(-step)), '−'),
          slider,
          el('button.st-round', Object.assign({ 'aria-label': 'more' }, hold(step)), '+')),
        el('div.st-dial-value', null, num, el('span.st-dial-unit', null, ph('stMinutesWord'))),
        el('div.st-dial-buttons', null,
          el('button.btn-big', { onclick: () => close(n) }, ph(current ? 'stUpdate' : 'stTurnOn')),
          current ? el('button.btn-big.secondary', { onclick: () => close(0) }, ph('stTurnOff')) : null,
          el('button.st-cancel', { onclick: () => close(null) }, ph('cancel')))));
      box.addEventListener('click', (e) => { if (e.target === box) close(null); });
      document.body.appendChild(box);
      show(n);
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
    // a limit = one row showing its value; tapping it opens the slider dialog
    const minutes = (key) => el('button.st-value' + (st[key] ? '.on' : ''), { onclick: async () => {
      const n = await pickMinutes(key, st[key], key === 'videoDaily' && st.daily > 0 ? st.daily : 0);
      if (n == null) return;
      st[key] = n;
      C.fitLimits(st); save(); redraw();   // a smaller whole-app limit pulls the video limit down with it
    } },
      st[key] ? el('span.st-value-n', null, st[key] + ' ' + U.phrase('stMin').ta) : el('span.st-value-off', null, ph('off')),
      el('span.st-value-edit', null, ph('edit'), ' ›'));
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
      // both can be set: the whole app, and videos only (never more than the whole app)
      row('stWholeApp', minutes('daily')),
      videosOn ? row('stVideosOnly', minutes('videoDaily'),
        st.daily > 0 ? el('p.note.st-cap', null, ph('stVideoMax', { n: st.daily })) : null) : null,
      row('stSession', minutes('session')),
      row('stBreakLen', seg(st.breakMins, [...new Set((testMode() ? [1] : []).concat(cfg().breakChoices, st.breakMins))].sort((x, y) => x - y).map((v) => ({ v, label: String(v) })), (v) => set('breakMins', v))),
      row('stHours',
        seg(!!st.hours, [{ v: false, label: ph('off') }, { v: true, label: ph('on') }], (v) => set('hours', v ? hours : null)),
        st.hours ? el('div.st-hours', null, time('from'), el('span', null, '–'), time('to')) : null));
    const videos = () => videosOn ? el('section.panel.st-panel', null,
      el('h2', null, '📺 ', ph('stVideos')),
      row('stYouTube', seg(st.youtube !== false, [{ v: true, label: ph('on') }, { v: false, label: ph('off') }], (v) => set('youtube', v))),
      row('stAges', el('div.st-hours', null, age('ageMin'), el('span', null, '–'), age('ageMax'))),
      row('stChannels', channels())) : null;
    // where the videos come from: each YouTube channel and how many of its videos are in the app
    function channels() {
      const per = {};
      for (const v of window.VIDEOS || []) { const c = v.channel || '—'; per[c] = (per[c] || 0) + 1; }
      return el('ul.st-channels', null, Object.entries(per).sort((a, b) => b[1] - a[1])
        .map(([c, n]) => el('li', null, el('span', null, c), el('b', null, String(n)))));
    }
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
