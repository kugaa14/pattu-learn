// "Watch & Learn": the video page. #/watch = filters and the list; #/watch/v/<id> = the swipe feed from that video.
// Videos come from www/data/videos.js (npm run videos). Players come from js/video-<platform>.js (VideoPlayers).
// Switched off by CONFIG.videos.on = false. Uses ScreenTime (if on) for counting, ages and YouTube on/off.
// Saved (own key): { filter: { subject, lang }, stars: { <childId>: [video ids] } }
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
    { id: 'starred', icon: '⭐', phrase: 'vStarred', has: (v) => isStarred(v.id) },
  ];
  const LANGS = [{ id: 'all', phrase: 'vAll' }, { id: 'ta', phrase: 'vTamil' }, { id: 'en', phrase: 'vEnglish' }, { id: 'both', phrase: 'vBoth' }];
  const TAGS = { 'tamil-letters': ['அ', 'vTamilLetters'], 'english-letters': ['A', 'vEnglishLetters'], numbers: ['123', 'vNumbers'], shapes: ['🔺', 'vShapes'], colours: ['🎨', 'vShapes'], rhymes: ['🎵', 'vRhymes'] };

  let saved = null;
  const load = async () => {
    if (!saved) saved = Object.assign({ filter: { subject: 'all', lang: 'all' }, stars: {} }, (await Store.loadOther(KEY)) || {});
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
  function filtered() {
    const f = saved.filter, s = SUBJECTS.find((x) => x.id === f.subject) || SUBJECTS[0];
    return allowed().filter((v) => s.has(v) && langOk(v, f.lang));
  }
  const titleOf = (v) => (saved.filter.lang === 'en' ? v.title_en : v.title_ta || v.title_en) || '';

  function start(root, videoId, opts) {
    let feed = null, gone = false;
    load().then(() => { if (!gone) (videoId ? (feed = startFeed(root, videoId, opts)) : picker(root, opts)); });
    return { destroy() { gone = true; if (feed) feed.destroy(); } };
  }

  // ---------- the filters and the list
  function picker(root, opts) {
    const draw = () => {
      const f = saved.filter;
      const list = filtered();
      const chip = (x, on, pick, cls) => el('button.watch-chip' + (cls || '') + (on ? '.on' : ''), { 'aria-pressed': on ? 'true' : 'false', onclick: pick },
        x.icon ? el('span.watch-chip-icon', null, x.icon) : null, ph(x.phrase));
      const set = (k, v) => { f[k] = v; save(); draw(); };
      const all = allowed();
      const youtubeOff = window.ScreenTime && ScreenTime.on() && ScreenTime.settings().youtube === false;
      let body;
      if (!list.length) {
        const why = youtubeOff ? 'vOff' : !(window.VIDEOS || []).length ? 'vNoVideos' : 'vNone';
        body = el('div.watch-empty', null, el('div.watch-empty-pic', { 'aria-hidden': 'true' }, youtubeOff ? '😴' : '🙈'), el('p', null, ph(why)));
        if (why === 'vNone') Sound.say(U.phrase('vNone'), { show: false });
      } else {
        body = el('div.watch-list', null,
          el('button.btn-big.watch-go', { onclick: () => opts.open(list[0].id) }, el('span.watch-go-icon', null, '▶'), ph('vStart')),
          el('div.watch-grid', null, list.map((v) => el('button.watch-item', { onclick: () => opts.open(v.id), 'aria-label': v.title_en },
            v.thumbnail ? el('img', { src: v.thumbnail, alt: '', loading: 'lazy' }) : el('span.watch-noimg', null, '🎬'),
            el('span.watch-item-title', null, titleOf(v)),
            isStarred(v.id) ? el('span.watch-item-star', null, '⭐') : null))));
      }
      root.replaceChildren(el('div.watch', null,
        U.topbar(ph('watchLearn'), opts.home),
        navigator.onLine === false ? el('p.watch-offline', null, '📶 ', ph('vOffline')) : null,
        all.length ? el('div.watch-chips', null, SUBJECTS.map((x) => chip(x, f.subject === x.id, () => set('subject', x.id), '.s-' + x.id))) : null,
        all.length ? el('div.watch-langs', null, LANGS.map((x) => chip(x, f.lang === x.id, () => set('lang', x.id), '.lang'))) : null,
        body));
      U.fitTitles();
    };
    draw();
  }

  // 75 -> "1:15"
  const clock = (secs) => { const n = Math.max(0, Math.floor(secs || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };

  // ---------- the feed: one video per screen, swipe up and down
  function startFeed(root, videoId, opts) {
    let list = filtered();
    if (!list.some((v) => v.id === videoId)) list = allowed();
    let first = list.findIndex((v) => v.id === videoId);
    if (first < 0) { opts.list(); return null; }
    const reduced = U.reducedMotion();
    const players = [], cards = [];
    let cur = -1, soundOn = !!saved.soundOn, stallTimer = 0;
    const st = () => window.ScreenTime && ScreenTime.on();

    const soundBtn = el('button.reel-sound', { onclick: () => {
      soundOn = saved.soundOn = true; save();
      players.forEach((p) => p && p.unmute());
      if (players[cur] && !players[cur].playing) players[cur].play();
      soundBtn.remove();
    } }, el('span.reel-sound-icon', null, '🔇'), ph('vTapSound'));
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
      const tag = TAGS[v.subject];
      const box = el('div.reel-player');
      // the seek bar: drag to go forward or back in the video (shown once the player says how long it is)
      const seekTime = el('span.reel-seek-time', null, '0:00');
      const seek = el('input.reel-seek-bar', { type: 'range', min: 0, max: 100, step: 0.5, value: 0, 'aria-label': 'Video position',
        onpointerdown: (e) => e.stopPropagation(),
        oninput: () => { seek._drag = true; paint(Number(seek.value), Number(seek.max)); },
        onchange: () => { seek._drag = false; if (players[i]) players[i].seek(Number(seek.value)); },
      });
      const paint = (t, d) => {
        seek.style.setProperty('--fill', (d ? (t / d) * 100 : 0) + '%');
        seekTime.textContent = clock(t) + ' / ' + clock(d);
      };
      const card = el('section.reel', { 'data-i': i },
        el('div.reel-frame', null,
          v.thumbnail ? el('img.reel-thumb', { src: v.thumbnail, alt: '' }) : el('div.reel-thumb.none', null, '🎬'),
          box,
          // a transparent cover over the player: taps play/pause here and never reach YouTube's links
          el('button.reel-tap', { 'aria-label': 'Play or pause', onclick: () => { if (i === cur && players[i]) players[i].toggle(); } }),
          el('span.reel-big', { 'aria-hidden': 'true' }, '▶'),
          el('div.reel-side', null,
            sideBtn('↺', 'Play again', () => { if (players[i]) players[i].replay(); }),
            star,
            sideBtn('☰', 'Back to the list', opts.list)),
          el('div.reel-info', null,
            el('p.reel-title', null, titleOf(v)),
            tag ? el('span.reel-tag', null, tag[0] + ' ', ph(tag[1])) : null),
          el('div.reel-seek', null, seek, seekTime)));
      card._box = box;
      card._seek = (t, d) => {
        if (!d) { card.classList.remove('has-time'); return; }
        card.classList.add('has-time');
        if (seek._drag) return;   // the child is dragging: leave the bar where the finger is
        seek.max = d; seek.value = t; paint(t, d);
      };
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
        if (i === cur && st()) ScreenTime.setWatching(s === 1);
        if (s === 1) cards[i].classList.remove('needs-tap');
      });
      p.onTime((x) => cards[i]._seek(x.time, x.duration));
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
      cards[i]._seek(0, 0);
    }
    function setCurrent(i) {
      if (i === cur) return;
      cur = i;
      if (st()) ScreenTime.setWatching(false);
      // only this card and its neighbours have a real player; the others show their picture
      cards.forEach((c, j) => { if (Math.abs(j - i) <= 1) ensure(j); else drop(j); });
      players.forEach((p, j) => { if (p && j !== i) { p.pause(); p.mute(); } });
      if (i >= cards.length) return;   // the "all watched" card
      // every video starts from the beginning when the child comes to it
      if (!document.querySelector('.st-cover')) players[i].restart();
      clearTimeout(stallTimer);
      // not started by itself (slow internet, a phone that allows no autoplay): show a big play button
      stallTimer = setTimeout(() => { if (cur === i && players[i] && !players[i].playing) cards[i].classList.add('needs-tap'); }, 6000);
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
        window.removeEventListener('screentime:stop', stop);
        document.removeEventListener('keydown', keys);
        document.removeEventListener('visibilitychange', hidden);
        if (st()) ScreenTime.setWatching(false);
      },
    };
  }

  window.VideoFeed = { start, SUBJECTS };
})();
