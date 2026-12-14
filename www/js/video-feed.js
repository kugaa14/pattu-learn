// "Watch & Learn": the video page. Two kinds of video (shape in www/data/videos.js, from npm run videos):
//   Shorts (9:16):  #/watch/v/<id> = the swipe feed from that Short;
//   wide (16:9):    #/watch/w/<id> = the player with "up next" below; turning the phone fills the screen.
// #/watch = the list: subject chips at the top, tabs at the bottom (home, Shorts, videos, favourites).
// Over a playing video there are no words: a tap shows the title, the play/pause button and the seek bar for a while.
// Videos come from www/data/videos.js. Players come from js/video-<platform>.js (VideoPlayers).
// Switched off by CONFIG.videos.on = false. Uses ScreenTime (if on) for counting, ages and YouTube on/off.
// Saved (own key): { filter: { subject, lang, tab }, stars: { <childId>: [video ids] }, soundOn }
(function () {
  'use strict';
  const { el, bi } = U;
  const KEY = 'pattu-learn-videos';
  const ph = (id) => { const p = U.phrase(id); return bi(p.ta, p.en); };

  const SUBJECTS = [
    { id: 'all',     icon: '🌈', phrase: 'vAll',     has: () => true },
    { id: 'tamil',   icon: 'அ',  phrase: 'vTamilLetters',   has: (v) => v.subject === 'tamil-letters' },
    { id: 'english', icon: 'A',  phrase: 'vEnglishLetters', has: (v) => v.subject === 'english-letters' },
    { id: 'numbers', icon: '123', phrase: 'vNumbers', has: (v) => v.subject === 'numbers' },
    { id: 'shapes',  icon: '🔺', phrase: 'vShapes',  has: (v) => v.subject === 'shapes' || v.subject === 'colours' },
    { id: 'rhymes',  icon: '🎵', phrase: 'vRhymes',  has: (v) => v.subject === 'rhymes' },
  ];
  // the tabs at the bottom of the list
  const TABS = [
    { id: 'home',    icon: '🏠', phrase: 'vHome' },
    { id: 'shorts',  icon: '📱', phrase: 'vShorts' },
    { id: 'videos',  icon: '📺', phrase: 'vVideos' },
    { id: 'starred', icon: '⭐', phrase: 'vStarred' },
  ];
  const isWide = (v) => v.shape === 'wide';   // no shape (an old list) = a Short
  const LANGS = [{ id: 'all', phrase: 'vAll' }, { id: 'ta', phrase: 'vTamil' }, { id: 'en', phrase: 'vEnglish' }, { id: 'both', phrase: 'vBoth' }];
  const TAGS = { 'tamil-letters': ['அ', 'vTamilLetters'], 'english-letters': ['A', 'vEnglishLetters'], numbers: ['123', 'vNumbers'], shapes: ['🔺', 'vShapes'], colours: ['🎨', 'vShapes'], rhymes: ['🎵', 'vRhymes'] };

  let saved = null;
  const load = async () => {
    if (!saved) {
      saved = Object.assign({ filter: { subject: 'all', lang: 'all', tab: 'home' }, stars: {} }, (await Store.loadOther(KEY)) || {});
      const f = saved.filter;
      if (f.subject === 'starred') { f.subject = 'all'; f.tab = 'starred'; }   // favourites were a chip before
      if (!TABS.some((t) => t.id === f.tab)) f.tab = 'home';
    }
    return saved;
  };
  const save = () => Store.saveOther(KEY, saved);
  const myStars = () => (saved.stars[Store.state.currentProfile] = saved.stars[Store.state.currentProfile] || []);
  const isStarred = (id) => myStars().includes(id);

  // The order is mixed once each time the app starts: each source (channel, playlist) shuffled, then taken in turns,
  // so one channel's videos do not all come together.
  let rank = null;
  function mixed(list) {
    if (!rank) {
      const groups = {};
      for (const v of window.VIDEOS || []) (groups[v.source] = groups[v.source] || []).push(v);
      const lines = U.shuffle(Object.values(groups).map((g) => U.shuffle(g.slice())));
      rank = new Map();
      for (let i = 0; lines.some((g) => i < g.length); i++) for (const g of lines) if (i < g.length) rank.set(g[i].id, rank.size);
    }
    return list.slice().sort((a, b) => rank.get(a.id) - rank.get(b.id));
  }

  // what this child may see: platforms switched on and the parent's age range
  function allowed() {
    const st = window.ScreenTime && ScreenTime.on() ? ScreenTime.settings() : { youtube: true, ageMin: 3, ageMax: 8 };
    return mixed(window.VIDEOS || []).filter((v) => window.VideoPlayers && VideoPlayers[v.platform] &&
      !(v.platform === 'youtube' && st.youtube === false) && v.ageMin <= st.ageMax && v.ageMax >= st.ageMin);
  }
  const langOk = (v, lang) => lang === 'all' || v.language === lang || (lang !== 'both' && v.language === 'both');
  // kind: 'short' | 'wide' | undefined (both); starred: only this child's favourites
  function filtered(kind, starred) {
    const f = saved.filter, s = SUBJECTS.find((x) => x.id === f.subject) || SUBJECTS[0];
    return allowed().filter((v) => s.has(v) && langOk(v, f.lang) && (!kind || (kind === 'wide') === isWide(v)) && (!starred || isStarred(v.id)));
  }
  const titleOf = (v) => (saved.filter.lang === 'en' ? v.title_en : v.title_ta || v.title_en) || '';

  function start(root, videoId, opts) {
    let feed = null, gone = false;
    load().then(() => {
      if (gone) return;
      const v = videoId && (window.VIDEOS || []).find((x) => x.id === videoId);
      if (!videoId) picker(root, opts);
      else if (v && isWide(v)) feed = startWide(root, videoId, opts);
      else feed = startFeed(root, videoId, opts);
    });
    return { destroy() { gone = true; if (feed) feed.destroy(); } };
  }
  // a wide video opens full screen and sideways: asked here, in the tap itself (phones allow it only then)
  function askFull() {
    const d = document.documentElement;
    try {
      const p = d.requestFullscreen && !document.fullscreenElement ? d.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve();
      Promise.resolve(p).then(() => screen.orientation.lock('landscape')).catch(() => {});
    } catch (e) { /* not here: the player turns the video itself */ }
  }
  const openVideo = (opts, v) => { if (isWide(v)) { askFull(); opts.openWide(v.id); } else opts.open(v.id); };

  // 75 -> "1:15"
  const clock = (secs) => { const n = Math.max(0, Math.floor(secs || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };

  // ---------- the list: subject chips, a row of Shorts, big video cards, tabs at the bottom
  function picker(root, opts) {
    let keepScroll = 0;
    const draw = () => {
      const f = saved.filter;
      const set = (k, v) => { f[k] = v; save(); keepScroll = k === 'tab' ? 0 : window.scrollY; draw(); };
      const chip = (x, on, pick, cls) => el('button.wk-chip' + (cls || '') + (on ? '.on' : ''), { 'aria-pressed': on ? 'true' : 'false', onclick: pick },
        x.icon ? el('span.wk-chip-icon', null, x.icon) : null, ph(x.phrase));
      const star = (v) => (isStarred(v.id) ? el('span.wk-star', { 'aria-hidden': 'true' }, '⭐') : null);
      const shortCard = (v) => el('button.wk-short', { onclick: () => openVideo(opts, v), 'aria-label': v.title_en },
        el('span.wk-short-pic', null, v.thumbnail ? el('img', { src: v.thumbnail, alt: '', loading: 'lazy' }) : el('span.wk-noimg', null, '🎬'), star(v)),
        el('span.wk-title', null, titleOf(v)));
      const wideCard = (v) => el('button.wk-video', { onclick: () => openVideo(opts, v), 'aria-label': v.title_en },
        el('span.wk-video-pic', null, v.thumbnail ? el('img', { src: v.thumbnail, alt: '', loading: 'lazy' }) : el('span.wk-noimg', null, '🎬'),
          v.duration ? el('span.wk-time', null, clock(v.duration)) : null, star(v)),
        el('span.wk-title', null, titleOf(v)));
      const head = (phrase, more) => el('div.wk-head', null, el('h2', null, ph(phrase)),
        more ? el('button.wk-more', { onclick: more, 'aria-label': 'See all' }, '›') : null);

      const all = allowed();
      const starred = f.tab === 'starred';
      const shorts = f.tab === 'videos' ? [] : filtered('short', starred);
      const wides = f.tab === 'shorts' ? [] : filtered('wide', starred);
      const youtubeOff = window.ScreenTime && ScreenTime.on() && ScreenTime.settings().youtube === false;
      let body;
      if (!shorts.length && !wides.length) {
        const why = youtubeOff ? 'vOff' : !(window.VIDEOS || []).length ? 'vNoVideos' : 'vNone';
        body = el('div.watch-empty', null, el('div.watch-empty-pic', { 'aria-hidden': 'true' }, youtubeOff ? '😴' : starred ? '⭐' : '🙈'), el('p', null, ph(why)));
        if (why === 'vNone') Sound.say(U.phrase('vNone'), { show: false });
      } else if (f.tab === 'shorts') {
        body = el('div.wk-short-grid', null, shorts.map(shortCard));
      } else if (f.tab === 'videos') {
        body = el('div.wk-video-grid', null, wides.map(wideCard));
      } else {
        // home and favourites: a row of Shorts (swipe sideways), then the videos
        body = el('div.wk-body', null,
          shorts.length ? head('vShorts', f.tab === 'home' ? () => set('tab', 'shorts') : null) : null,
          shorts.length ? el('div.wk-shelf', null, shorts.slice(0, starred ? shorts.length : 24).map(shortCard)) : null,
          wides.length && shorts.length ? head('vVideos', f.tab === 'home' ? () => set('tab', 'videos') : null) : null,
          wides.length ? el('div.wk-video-grid', null, wides.map(wideCard)) : null);
      }
      root.replaceChildren(el('div.watch.wk', null,
        U.topbar(ph('watchLearn'), opts.home),
        navigator.onLine === false ? el('p.watch-offline', null, '📶 ', ph('vOffline')) : null,
        all.length ? el('div.wk-chips', null,
          SUBJECTS.map((x) => chip(x, f.subject === x.id, () => set('subject', x.id), '.s-' + x.id)),
          el('span.wk-chip-gap'),
          LANGS.filter((x) => x.id === 'ta' || x.id === 'en').map((x) => chip(x, f.lang === x.id, () => set('lang', f.lang === x.id ? 'all' : x.id), '.lang'))) : null,
        body,
        el('nav.wk-nav', null, TABS.map((t) => el('button.wk-tab' + (f.tab === t.id ? '.on' : ''), { 'aria-pressed': f.tab === t.id ? 'true' : 'false', onclick: () => set('tab', t.id) },
          el('span.wk-tab-icon', null, t.icon), ph(t.phrase))))));
      U.fitTitles();
      window.scrollTo(0, keepScroll);
      const on = root.querySelector('.wk-chip.on');
      if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    draw();
  }

  // ---------- the buttons over a video: hidden while it plays; a tap shows them for a few seconds
  //   title + subject at the top, a big play/pause in the middle, the seek bar (and extra buttons) at the bottom
  function overlay(stage, v, getPlayer, extra) {
    let timer = 0;
    const hideSoon = () => { clearTimeout(timer); timer = setTimeout(() => { const p = getPlayer(); if (p && p.playing) stage.classList.remove('show-ui'); }, 4000); };
    const show = () => { stage.classList.add('show-ui'); hideSoon(); };
    const tag = TAGS[v.subject];
    const seekTime = el('span.reel-seek-time', null, '0:00');
    const paint = (t, d) => {
      seek.style.setProperty('--fill', (d ? (t / d) * 100 : 0) + '%');
      seekTime.textContent = clock(t) + ' / ' + clock(d);
    };
    const seek = el('input.reel-seek-bar', { type: 'range', min: 0, max: 100, step: 0.5, value: 0, 'aria-label': 'Video position',
      onpointerdown: (e) => { e.stopPropagation(); clearTimeout(timer); },
      oninput: () => { seek._drag = true; paint(Number(seek.value), Number(seek.max)); },
      onchange: () => { seek._drag = false; const p = getPlayer(); if (p) p.seek(Number(seek.value)); hideSoon(); },
    });
    const mid = el('button.vc-mid', { 'aria-label': 'Play or pause', onclick: (e) => { e.stopPropagation(); const p = getPlayer(); if (p) p.toggle(); show(); } });
    const parts = [
      // a transparent cover over the player: taps show the buttons and never reach YouTube's links
      el('button.reel-tap', { 'aria-label': 'Show the buttons', onclick: () => { if (stage.classList.contains('show-ui')) stage.classList.remove('show-ui'); else show(); } }),
      el('div.vc-top', null, (extra && extra.top) || null, el('div.vc-words', null,
        el('p.reel-title', null, titleOf(v)),
        tag ? el('span.reel-tag', null, tag[0] + ' ', ph(tag[1])) : null)),
      mid,
      el('div.reel-seek', null, seek, seekTime, (extra && extra.bottom) || null),
      (extra && extra.strip) || null,
    ];
    if (extra && extra.strip) {   // choosing another video in the row: keep the buttons
      extra.strip.addEventListener('pointerdown', (e) => { e.stopPropagation(); show(); });
      extra.strip.addEventListener('scroll', show, { passive: true });
    }
    return {
      parts,
      show,
      state(s) {   // the player's state: paused = the buttons stay; playing = they go after a while
        mid.textContent = s === 1 ? '❚❚' : '▶';
        if (s === 1) hideSoon(); else if (s === 2) { clearTimeout(timer); stage.classList.add('show-ui'); }
      },
      time(t, d) {
        stage.classList.toggle('has-time', !!d);
        if (!d || seek._drag) return;   // the child is dragging: leave the bar where the finger is
        seek.max = d; seek.value = t; paint(t, d);
      },
      reset() { clearTimeout(timer); stage.classList.remove('show-ui', 'has-time'); mid.textContent = '▶'; },
      stop() { clearTimeout(timer); },
    };
  }

  // sound: players start muted (phones refuse autoplay with sound); one tap on this button turns sound on for good
  function soundButton(onOn) {
    const b = el('button.reel-sound', { onclick: () => { saved.soundOn = true; save(); b.remove(); onOn(); } },
      el('span.reel-sound-icon', null, '🔇'), ph('vTapSound'));
    return b;
  }

  // ---------- Shorts: one video per screen, swipe up and down
  function startFeed(root, videoId, opts) {
    let list = filtered('short');
    if (!list.some((v) => v.id === videoId)) list = allowed().filter((v) => !isWide(v));
    let first = list.findIndex((v) => v.id === videoId);
    if (first < 0) { opts.list(); return null; }
    const reduced = U.reducedMotion();
    const players = [], cards = [];
    let cur = -1, soundOn = !!saved.soundOn, stallTimer = 0;
    const st = () => window.ScreenTime && ScreenTime.on();

    const soundBtn = soundButton(() => {
      soundOn = true;
      players.forEach((p) => p && p.unmute());
      if (players[cur] && !players[cur].playing) players[cur].play();
    });
    const sideBtn = (icon, label, fn, cls) => el('button.reel-btn' + (cls || ''), { 'aria-label': label, onclick: (e) => { e.stopPropagation(); fn(e); } }, icon);

    list.forEach((v, i) => {
      const star = sideBtn('☆', 'Favourite', () => {
        const s = myStars(), k = s.indexOf(v.id);
        if (k < 0) s.push(v.id); else s.splice(k, 1);
        save();
        star.textContent = isStarred(v.id) ? '⭐' : '☆';
        star.classList.toggle('on', isStarred(v.id));
        if (isStarred(v.id)) Sound.fx.pop();
      }, isStarred(v.id) ? '.star.on' : '.star');
      star.textContent = isStarred(v.id) ? '⭐' : '☆';
      const box = el('div.reel-player');
      const frame = el('div.reel-frame.vstage');
      const ui = overlay(frame, v, () => (i === cur ? players[i] : null));
      frame.append(
        v.thumbnail ? el('img.reel-thumb', { src: v.thumbnail, alt: '' }) : el('div.reel-thumb.none', null, '🎬'),
        box, ...ui.parts,
        el('div.reel-side', null,
          sideBtn('↺', 'Play again', () => { if (players[i]) players[i].replay(); }),
          star,
          sideBtn('☰', 'Back to the list', opts.list)));
      const card = el('section.reel', { 'data-i': i }, frame);
      card._box = box;
      card._ui = ui;
      cards.push(card);
    });
    const end = el('section.reel.reel-end', null, el('div.reel-end-card', null,
      el('div.watch-empty-pic', { 'aria-hidden': 'true' }, '🎉'), el('p', null, ph('vAllWatched')),
      el('button.btn-big', { onclick: opts.list }, '☰ ', ph('back'))));
    const reels = el('div.reels', { tabindex: '-1' }, cards, end, soundOn ? null : soundBtn);
    root.replaceChildren(reels);

    function ensure(i) {
      if (players[i]) return players[i];
      const v = list[i];
      // always start muted (phones allow that), then the sound comes on once it plays, if the child chose sound
      const p = VideoPlayers[v.platform].create(cards[i]._box, v, { muted: true });
      p.onState((s) => {
        if (s === 1 && soundOn && i === cur) p.unmute();
        cards[i].classList.toggle('playing', s === 1);
        cards[i].classList.toggle('started', s === 1 || s === 2 || s === 3 || cards[i].classList.contains('started'));
        cards[i].classList.toggle('paused', s === 2);
        if (i === cur) cards[i]._ui.state(s);
        if (i === cur && st()) ScreenTime.setWatching(s === 1);
        if (s === 1) cards[i].classList.remove('needs-tap');
      });
      p.onTime((x) => cards[i]._ui.time(x.time, x.duration));
      p.onEnded(() => {
        if (i !== cur) return;
        if (st()) ScreenTime.videoEnded();
        if (!st() || ScreenTime.mayContinue()) go(i + 1);
      });
      p.onError((code) => {   // private, deleted or not allowed in other apps: skip it
        console.warn('Video skipped:', v.id, 'YouTube error', code);
        cards[i].classList.add('broken');
        if (i === cur) go(i + 1);
      });
      p.load();
      return (players[i] = p);
    }
    function drop(i) {
      if (!players[i]) return;
      players[i].destroy();
      players[i] = null;
      cards[i].classList.remove('playing', 'started', 'paused', 'needs-tap');
      cards[i]._ui.reset();
    }
    function setCurrent(i) {
      if (i === cur) return;
      if (cards[cur]) cards[cur]._ui.reset();
      cur = i;
      if (st()) ScreenTime.setWatching(false);
      // only this card and its neighbours have a real player; the others show their picture
      cards.forEach((c, j) => { if (Math.abs(j - i) <= 1) ensure(j); else drop(j); });
      players.forEach((p, j) => { if (p && j !== i) { p.pause(); p.mute(); } });
      if (i >= cards.length) return;   // the "all watched" card
      // every video starts from the beginning when the child comes to it
      if (!document.querySelector('.st-cover')) players[i].restart();
      clearTimeout(stallTimer);
      // not started by itself (slow internet, a phone that allows no autoplay): show the play button
      stallTimer = setTimeout(() => { if (cur === i && players[i] && !players[i].playing) { cards[i].classList.add('needs-tap'); cards[i]._ui.show(); } }, 6000);
    }
    function go(i) {
      while (i < cards.length && cards[i].classList.contains('broken')) i++;
      const target = i < cards.length ? cards[i] : end;
      if (i < 0) return;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }

    const watcher = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        const i = e.target === end ? cards.length : Number(e.target.dataset.i);
        setCurrent(i);
      }
    }, { root: reels, threshold: [0.6] });
    cards.concat(end).forEach((c) => watcher.observe(c));

    const stop = () => players.forEach((p) => p && p.pause());
    const keys = (e) => {
      if (document.querySelector('.modal, .st-cover')) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
      else if (e.key === ' ') { e.preventDefault(); if (players[cur]) players[cur].toggle(); }
      else if (e.key === 'Escape') opts.list();
    };
    // the app goes to the background: pause (nothing is counted then either)
    const hidden = () => { if (document.hidden) stop(); };
    window.addEventListener('screentime:stop', stop);
    document.addEventListener('keydown', keys);
    document.addEventListener('visibilitychange', hidden);
    cards[first].scrollIntoView({ block: 'start' });
    reels.focus({ preventScroll: true });

    return {
      destroy() {
        watcher.disconnect();
        clearTimeout(stallTimer);
        players.forEach((p, i) => p && drop(i));
        cards.forEach((c) => c._ui.stop());
        window.removeEventListener('screentime:stop', stop);
        document.removeEventListener('keydown', keys);
        document.removeEventListener('visibilitychange', hidden);
        if (st()) ScreenTime.setWatching(false);
      },
    };
  }

  // ---------- wide videos: the player on top, "up next" below. Turning a phone sideways fills the screen with the
  // video (CSS); the ⛶ button does it too: full screen + landscape where the phone allows it, otherwise the video is
  // turned on the screen.
  function startWide(root, videoId, opts) {
    let list = filtered('wide');
    if (!list.some((v) => v.id === videoId)) list = allowed().filter(isWide);
    let i = list.findIndex((v) => v.id === videoId);
    if (i < 0) { opts.list(); return null; }
    const st = () => window.ScreenTime && ScreenTime.on();
    let p = null, ui = null, stallTimer = 0, full = false;
    const stage = el('div.wv-stage.vstage');
    const next = el('div.wv-next');
    const page = el('div.wv', null, U.topbar(ph('watchLearn'), opts.list), stage, next);
    const soundBtn = saved.soundOn ? null : soundButton(() => { if (p) { p.unmute(); if (!p.playing) p.play(); } });
    root.replaceChildren(page, soundBtn || '');

    const portrait = () => window.innerHeight > window.innerWidth;
    async function setFull(on) {
      full = on;
      page.classList.toggle('full', on);
      page.classList.remove('turned');
      if (on) {
        const d = document.documentElement;
        try { if (d.requestFullscreen && !document.fullscreenElement) await d.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { /* not allowed here */ }
        let locked = false;
        try { await screen.orientation.lock('landscape'); locked = true; } catch (e) { /* most browsers allow it only in full screen */ }
        if (full && !locked && portrait()) page.classList.add('turned');   // turn the video on the screen instead
      } else {
        try { screen.orientation.unlock(); } catch (e) { /* ignore */ }
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      }
    }
    const fullBtn = el('button.vc-btn', { 'aria-label': 'Full screen', onclick: (e) => { e.stopPropagation(); setFull(!full); ui.show(); } }, '⛶');
    const closeBtn = el('button.vc-btn', { 'aria-label': 'Back to the list', onclick: (e) => { e.stopPropagation(); if (full) setFull(false); else opts.list(); } }, '✕');

    function play(k) {
      clearTimeout(stallTimer);
      if (p) p.destroy();
      if (ui) ui.stop();
      if (st()) ScreenTime.setWatching(false);
      i = k;
      const v = list[i];
      history.replaceState(null, '', '#/watch/w/' + encodeURIComponent(v.id));   // no new history step per video
      const box = el('div.reel-player');
      // the videos after this one (then from the start): in a row over the full-screen video, and as "up next" below
      const after = list.slice(i + 1).concat(list.slice(0, i));
      const pick = (w) => { if (!full) setFull(true); play(list.indexOf(w)); window.scrollTo(0, 0); };
      const pic = (w) => el('span.wk-video-pic', null, w.thumbnail ? el('img', { src: w.thumbnail, alt: '', loading: 'lazy' }) : el('span.wk-noimg', null, '🎬'),
        w.duration ? el('span.wk-time', null, clock(w.duration)) : null, isStarred(w.id) ? el('span.wk-star', null, '⭐') : null);
      const strip = el('div.vc-strip', null, after.map((w) => el('button.vc-pick', { 'aria-label': w.title_en, onclick: (e) => { e.stopPropagation(); pick(w); } }, pic(w))));
      ui = overlay(stage, v, () => p, { top: closeBtn, bottom: fullBtn, strip });
      stage.classList.remove('started', 'playing', 'paused', 'needs-tap', 'show-ui', 'has-time');
      stage.replaceChildren(v.thumbnail ? el('img.reel-thumb', { src: v.thumbnail, alt: '' }) : el('div.reel-thumb.none', null, '🎬'), box, ...ui.parts);
      p = VideoPlayers[v.platform].create(box, v, { muted: true });
      const me = p;
      p.onState((s) => {
        if (me !== p) return;
        if (s === 1 && saved.soundOn) p.unmute();
        stage.classList.toggle('playing', s === 1);
        stage.classList.toggle('paused', s === 2);
        if (s === 1 || s === 2 || s === 3) stage.classList.add('started');
        if (s === 1) stage.classList.remove('needs-tap');
        ui.state(s);
        if (st()) ScreenTime.setWatching(s === 1);
      });
      p.onTime((x) => { if (me === p) ui.time(x.time, x.duration); });
      p.onEnded(() => {
        if (me !== p) return;
        if (st()) ScreenTime.videoEnded();
        if (!st() || ScreenTime.mayContinue()) play((i + 1) % list.length);
      });
      p.onError((code) => {
        if (me !== p) return;
        console.warn('Video skipped:', v.id, 'YouTube error', code);
        list.splice(i, 1);
        if (list.length) play(i % list.length); else opts.list();
      });
      if (!document.querySelector('.st-cover')) p.restart(); else p.load();
      stallTimer = setTimeout(() => { if (me === p && !p.playing) { stage.classList.add('needs-tap'); ui.show(); } }, 6000);
      next.replaceChildren(el('h2.wv-next-head', null, ph('vUpNext')), el('div.wk-video-grid', null, after.map((w) =>
        el('button.wk-video', { onclick: () => pick(w), 'aria-label': w.title_en }, pic(w), el('span.wk-title', null, titleOf(w))))));
    }

    const stop = () => { if (p) p.pause(); };
    const keys = (e) => {
      if (document.querySelector('.modal, .st-cover')) return;
      if (e.key === ' ') { e.preventDefault(); if (p) p.toggle(); ui.show(); }
      else if (e.key === 'f') setFull(!full);
      else if (e.key === 'Escape') { if (full) setFull(false); else opts.list(); }
    };
    const hidden = () => { if (document.hidden) stop(); };
    const leftFull = () => { if (!document.fullscreenElement && full && !page.classList.contains('turned')) setFull(false); };
    // turned by hand while the video is turned on the screen: the phone is sideways now, so stop turning it
    const turned = () => { if (!portrait()) page.classList.remove('turned'); else if (full && !document.fullscreenElement) page.classList.add('turned'); };
    window.addEventListener('screentime:stop', stop);
    document.addEventListener('keydown', keys);
    document.addEventListener('visibilitychange', hidden);
    document.addEventListener('fullscreenchange', leftFull);
    window.addEventListener('resize', turned);
    play(i);
    window.scrollTo(0, 0);
    setFull(true);   // a video opens full screen (the list asked the phone in the tap; otherwise the video is turned)

    return {
      destroy() {
        clearTimeout(stallTimer);
        if (p) p.destroy();
        if (ui) ui.stop();
        if (full) setFull(false);
        window.removeEventListener('screentime:stop', stop);
        document.removeEventListener('keydown', keys);
        document.removeEventListener('visibilitychange', hidden);
        document.removeEventListener('fullscreenchange', leftFull);
        window.removeEventListener('resize', turned);
        if (st()) ScreenTime.setWatching(false);
      },
    };
  }

  window.VideoFeed = { start, SUBJECTS, TABS };
})();
