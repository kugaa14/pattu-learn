// App start-up and screens. Home has three paths:
//   Learn: #/learn (sections) -> #/s/tamil (letter grid) -> #/l/tamil/a (lesson player)
//   Practice: #/practice (sections) -> #/k/tamil (skills by level; #/k/tamil/2 = level 2)
//             -> #/q/tamil/read (questions, js/practice.js)
//   Play:  #/play (sections)  -> #/p/tamil (games)       -> #/g/tamil/match (a game, js/play.js)
// Screens are chosen by the address hash, so Android's back button works.
(function () {
  'use strict';
  const { el, bi } = U;
  const root = () => document.getElementById('app');
  let player = null;
  let gateOpen = false;   // true only after the lock was held; the parent area needs it

  // Give every item what the screens and activities need (id, colour, sounds...).
  function prepareContent() {
    const sections = CONTENT.sections.filter((s) => CONFIG.sections[s.id] && CONFIG.sections[s.id].on !== false);
    for (const s of sections) {
      s.color = CONFIG.sections[s.id].color;
      for (const it of s.items) {
        // like: 'a' = same word, picture and recordings as the item with key 'a' (small letters)
        const base = it.like ? s.items.find((o) => o.key === it.like) : null;
        if (base) for (const k of ['word', 'picture', 'game']) if (it[k] == null && base[k] != null) it[k] = base[k];
        // a small letter shows its word in small letters too (apple), so its own letter is in the word
        if (base && s.script === 'en' && it.word === base.word) it.word = base.word.toLowerCase();
        it.soundKey = base ? base.key : it.key;
        it.id = s.id + '-' + it.key;
        it.section = s;
        it.color = s.color;
        it.script = s.script;
        if (s.id === 'numbers') {
          it.lang = CONFIG.countLanguage || 'ta';
          const n = Number(it.letter);
          it.letterSound = { ta: COUNT_WORDS.ta[n], en: COUNT_WORDS.en[n], audio: 'numbers/' + it.key };
        } else {
          it.lang = s.script === 'en' ? 'en' : 'ta';
          it.letterSound = { ta: it.letter, en: it.letter, audio: s.id + '/' + it.soundKey };
        }
        it.wordSound = { ta: it.word, en: it.word, audio: s.id + '/word-' + it.soundKey };
        // every word of this letter (Play): the main word, then "more" (sounds word-<key>-2, -3 ...)
        it.words = [];
        if (it.word && !it.like && s.id !== 'numbers') {
          it.words.push({ word: it.word, en: it.en, picture: it.picture, sound: it.wordSound, item: it });
          (it.more || []).forEach((w, i) => it.words.push({ word: w.word, en: w.en, picture: w.picture, item: it,
            sound: { ta: w.word, en: w.word, audio: s.id + '/word-' + it.key + '-' + (i + 2) } }));
        }
      }
    }
    return sections;
  }
  let SECTIONS = [];
  const findSection = (id) => SECTIONS.find((s) => s.id === id);

  function starsOf(section) {
    let got = 0;
    for (const it of section.items) got += Store.peek(it.id).stars || 0;
    return { got, max: section.items.length * 3 };
  }

  // ---------- screens
  // Home: who is playing, the parents' lock, and the three paths: Learn, Practice and Play.
  function home() {
    const learn = U.phrase('learn'), practice = U.phrase('practice'), play = U.phrase('play');
    const level = LEVELS.find((l) => l.level === Store.level());
    root().replaceChildren(el('div.home', null,
      topRow(),
      el('div.app-title-row', null, pattuButton(), el('h1.app-title', null, CONFIG.APP_NAME)),
      el('div.paths' + (videosOn() ? '.four' : ''), null,
        el('button.path-card.learn', { onclick: () => go('#/learn') },
          el('span.path-icon', null, '✏️'),
          bi(learn.ta, learn.en)),
        el('button.path-card.practice', { onclick: () => go('#/practice') },
          el('span.path-icon', null, level.icon),
          bi(practice.ta, practice.en)),
        el('button.path-card.play', { onclick: () => go('#/play') },
          el('span.path-icon', null, '🧩'),
          bi(play.ta, play.en)),
        videosOn() ? el('button.path-card.watch', { onclick: () => go('#/watch') },
          el('span.path-icon', null, '📺'),
          bi(U.phrase('watchLearn').ta, U.phrase('watchLearn').en)) : null)));
  }

  // Pattu the silkworm beside the app name (js/pattu.js): a tap makes it hop
  function pattuButton() {
    if (!window.Pattu) return null;
    const b = el('button.pattu-btn', { 'aria-label': 'Pattu', onclick: () => {
      b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); Sound.fx.pop();
    } });
    b.appendChild(Pattu.make('home'));
    return b;
  }

  // Watch & Learn (js/video-feed.js): on when CONFIG.videos.on and the file is loaded
  const videosOn = () => !!(CONFIG.videos && CONFIG.videos.on && window.VideoFeed);
  function watchScreen(videoId) {
    player = VideoFeed.start(root(), videoId, {
      home: () => go('#/home'),
      list: () => go('#/watch'),
      open: (id) => go('#/watch/v/' + encodeURIComponent(id)),        // a Short: the swipe feed
      openWide: (id) => go('#/watch/w/' + encodeURIComponent(id)),    // a wide video: the player
    });
  }

  // top row: the child playing now (tap to change, when there are several) and the parents' lock
  function topRow() {
    const st = Store.state, me = Store.profile();
    const chip = st.profiles.length > 1
      ? el('button.who-chip', { 'aria-label': 'Change child', onclick: () => go('#/who') },
        el('span.who-avatar', null, avatar(me)), me.name ? el('span.who-name', null, me.name) : null)
      : el('span.who-chip.only', null, el('span.who-avatar', null, avatar(me)), me.name ? el('span.who-name', null, me.name) : null);
    const lock = Parent.lockButton(() => { gateOpen = true; go('#/parent'); });
    return el('div.home-top', null, chip, lock);
  }

  // Learn: one card per section (letters, stars)
  function learnScreen() {
    const sections = SECTIONS.map((s) => {
      const st = starsOf(s);
      const sample = s.items.slice(0, 3).map((i) => i.letter).join(' ');
      return el('button.section-card', { style: { backgroundColor: s.color }, onclick: () => go('#/s/' + s.id) },
        el('span.sample', { class: 'sample script-' + s.script }, sample),
        bi(s.title.ta, s.title.en),
        el('span.stars-count', null, '★ ' + st.got + ' / ' + st.max));
    });
    const p = U.phrase('learn');
    root().replaceChildren(el('div.home', null,
      pathTop(p),
      el('div.sections', null, sections)));
  }

  // Practice: one card per section, then its skills by level, then the questions of one skill
  function practiceScreen() {
    const p = U.phrase('practice');
    const cards = SECTIONS.filter((s) => SKILLS[s.id]).map((s) => {
      const sc = Practice.score(s);
      return el('button.section-card', { style: { backgroundColor: s.color }, onclick: () => go('#/k/' + s.id) },
        el('span.sample', { class: 'sample script-' + s.script }, s.items.slice(0, 3).map((i) => i.letter).join(' ')),
        bi(s.title.ta, s.title.en),
        el('span.stars-count', null, '★ ' + sc.got + ' / ' + sc.max));
    });
    root().replaceChildren(el('div.home', null, pathTop(p), el('div.sections', null, cards)));
  }
  function skillsScreen(id, level) {
    const s = findSection(id);
    if (!s || !SKILLS[s.id]) return go('#/practice');
    U.setOnly(s.onlyEnglish ? 'en' : null);
    Practice.list(root(), s, Number(level) || 0, {
      exit: () => go('#/practice'),
      level: (n) => location.replace('#/k/' + s.id + '/' + n),   // changing level is not a step for the back button
      open: (k) => go('#/q/' + s.id + '/' + k.id),
    });
    if (!level) Sound.say(U.phrase('chooseSkill'), { show: false });
  }
  function questionScreen(id, skillId) {
    const s = findSection(id), k = s && (SKILLS[s.id] || []).find((x) => x.id === skillId);
    if (!k) return go('#/practice');
    U.setOnly(s.onlyEnglish ? 'en' : null);
    player = Practice.start(root(), s, k, {
      exit: () => go('#/k/' + s.id + '/' + k.level), again: () => route(), open: (x) => go('#/q/' + s.id + '/' + x.id),
    });
  }

  // back-to-home button and the path's name
  function pathTop(p) {
    const bar = U.topbar(bi(p.ta, p.en), () => go('#/home'));
    bar.classList.add('path-top');
    return bar;
  }

  // Play: sections that have picture words, then the games of one section
  function playScreen() {
    const p = U.phrase('play');
    const cards = SECTIONS.filter((s) => Play.words(s).length >= 4).map((s) =>
      el('button.section-card', { style: { backgroundColor: s.color }, onclick: () => go('#/p/' + s.id) },
        el('span.sample', { class: 'sample script-' + s.script }, s.items.slice(0, 3).map((i) => i.letter).join(' ')),
        bi(s.title.ta, s.title.en)));
    root().replaceChildren(el('div.home', null, pathTop(p), el('div.sections', null, cards)));
  }

  function gamesScreen(id) {
    const s = findSection(id);
    if (!s) return go('#/play');
    U.setOnly(s.onlyEnglish ? 'en' : null);
    const p = U.phrase('chooseGame');
    const cards = Play.games(s).map((g) => {
      const t = U.phrase(g.title);
      return el('button.game-card', { style: { '--section': s.color }, onclick: () => go('#/g/' + s.id + '/' + g.id) },
        el('span.game-icon' + ([...g.icon].length > 2 ? '.many' : ''), null, g.icon), bi(t.ta, t.en));
    });
    root().replaceChildren(el('div.section-screen', { style: { '--section': s.color } },
      U.topbar(bi(s.title.ta, s.title.en), () => go('#/play'), true),
      el('div.hint', null, bi(p.ta, p.en)),
      el('div.games', null, cards)));
    Sound.say(p, { show: false });
  }

  function gameScreen(id, gameId) {
    const s = findSection(id);
    if (!s || !Play.games(s).some((g) => g.id === gameId)) return go('#/play');
    U.setOnly(s.onlyEnglish ? 'en' : null);
    player = Play.start(root(), s, gameId, { exit: () => go('#/p/' + s.id), again: () => route() });
  }

  const avatar = (p) => (CONFIG.AVATARS || {})[p.avatar] || '🙂';

  // "Who's playing?": one big button per child
  function whoScreen() {
    const p = U.phrase('whoPlaying');
    const kids = Store.state.profiles.map((pr) => el('button.who-card' + (pr.id === Store.state.currentProfile ? '.on' : ''), {
      onclick: () => { Store.useProfile(pr.id); location.replace('#/home'); },
    }, el('span.who-avatar', null, avatar(pr)), pr.name ? el('span.who-name', null, pr.name) : null));
    root().replaceChildren(el('div.who', null,
      el('h1.who-title', null, bi(p.ta, p.en)),
      el('div.who-grid', null, kids)));
    Sound.say(p, { show: false });
  }

  function parentScreen() {
    if (!gateOpen) return home();   // never without the lock
    Parent.screen(root(), () => { gateOpen = false; location.replace('#/home'); });
  }

  function sectionScreen(id) {
    const s = findSection(id);
    if (!s) return go('#/home');
    U.setOnly(s.onlyEnglish ? 'en' : null);   // the English section is in English only
    const p = U.phrase('chooseLetter');
    const groups = s.groups.map((g) => el('div.group', null,
      el('h2.group-title', null, bi(g.title.ta, g.title.en)),
      el('div.grid', null, s.items.filter((it) => it.group === g.id).map((it) => {
        const pr = Store.peek(it.id);
        return el('button.tile' + (pr.done ? '.done' : ''), { style: { '--section': s.color }, onclick: () => go('#/l/' + s.id + '/' + it.key) },
          el('span', { class: 'tile-letter script-' + s.script }, it.letter),
          el('span.tile-stars', null, '★★★'.slice(0, pr.stars) + '☆☆☆'.slice(pr.stars)),
          pr.done ? el('span.tick', null, '✓') : null);
      }))));
    root().replaceChildren(el('div.section-screen', { style: { '--section': s.color } },
      U.topbar(bi(s.title.ta, s.title.en), () => go('#/learn'), true),
      el('div.hint', null, bi(p.ta, p.en)),
      groups));
  }

  function lesson(sectionId, key) {
    const s = findSection(sectionId);
    const item = s && s.items.find((it) => it.key === key);
    if (!item) return go('#/home');
    U.setOnly(s.onlyEnglish ? 'en' : null);
    const host = el('div');
    root().replaceChildren(host);
    const idx = s.items.indexOf(item);
    const nextItem = s.items[idx + 1];
    player = new Player(host, item, {
      exit: () => go('#/s/' + s.id),
      next: nextItem ? () => go('#/l/' + s.id + '/' + nextItem.key) : null,
    });
  }

  // ---------- router
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function route() {
    if (player) { player.destroy(); player = null; }
    Sound.stop();
    const parts = (location.hash || '#/home').slice(2).split('/');
    if (parts[0] !== 'parent') gateOpen = false;
    document.body.classList.toggle('grown-up', parts[0] === 'parent');   // the parent area's own quiet colours
    U.hideToast();
    U.setOnly(null);
    document.querySelectorAll('.modal').forEach((m) => m.remove());
    if (parts[0] === 'who') whoScreen();
    else if (parts[0] === 'parent') parentScreen();
    else if (parts[0] === 's') sectionScreen(parts[1]);
    else if (parts[0] === 'l') lesson(parts[1], decodeURIComponent(parts[2] || ''));
    else if (parts[0] === 'learn') learnScreen();
    else if (parts[0] === 'practice') practiceScreen();
    else if (parts[0] === 'k') skillsScreen(parts[1], parts[2]);
    else if (parts[0] === 'q') questionScreen(parts[1], parts[2]);
    else if (parts[0] === 'play') playScreen();
    else if (parts[0] === 'p') gamesScreen(parts[1]);
    else if (parts[0] === 'g') gameScreen(parts[1], parts[2]);
    else if (parts[0] === 'watch' && videosOn()) watchScreen(parts[1] === 'v' || parts[1] === 'w' ? decodeURIComponent(parts[2] || '') : null);
    else home();
    U.fitTitles();
    window.scrollTo(0, 0);
    if (newVersion) reloadIfCalm();   // a new version arrived while the child was busy: show it on the next menu
  }

  // Web version (PWA): save the app for offline use (sw.js, made by tools/make-sw.js). Not in the Android app,
  // which has every file already, and not on the computer while testing (localhost), unless ?sw=1.
  function offlineReady() {
    if (!('serviceWorker' in navigator) || U.isNative() || location.protocol !== 'https:' && !/[?&]sw=1/.test(location.search)) return;
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/[?&]sw=1/.test(location.search)) return;
    // A new version: sw.js saves it and takes over at once; then the app reloads itself to show it, but only on a
    // menu screen (never in the middle of a lesson, game, question, video or the parent area: it waits until the
    // child is back on a menu). The first time (no old version) needs no reload.
    const hadOld = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadOld || newVersion) return;
      newVersion = true;
      reloadIfCalm();
    });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // an installed app can stay open for days: look for a new version every time it comes back to the front
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch((e) => console.warn('Offline save', e));
  }
  let newVersion = false;
  function reloadIfCalm() {
    const where = (location.hash || '#/home').slice(2).split('/');
    const menu = ['home', 'who', 'learn', 'practice', 'play', 's', 'k', 'p'].includes(where[0] || 'home') ||
      (where[0] === 'watch' && !where[1]);
    if (newVersion && menu) location.reload();
  }

  async function boot() {
    offlineReady();
    document.title = CONFIG.APP_NAME;
    document.documentElement.style.setProperty('--bg', CONFIG.colors.background);
    document.documentElement.style.setProperty('--ink', CONFIG.colors.ink);
    const c = CONFIG.colors, setVar = (k, v) => v && document.documentElement.style.setProperty(k, v);
    setVar('--accent', c.accent); setVar('--accent-deep', c.accentDeep); setVar('--star', c.star);
    setVar('--slate', c.slate); setVar('--parent', c.parent);
    (c.fruits || []).forEach((f, i) => setVar('--fruit-' + (i + 1), f));
    // Wait for the bundled fonts, so letters are measured with the right shapes.
    try {
      await Promise.all([
        document.fonts.load('700 100px "Noto Sans Tamil"', 'அ'),
        document.fonts.load('700 100px "Lexend"', 'A'),
        document.fonts.load('600 40px "Baloo Thambi 2"', 'அ'),
      ]);
    } catch (e) { console.warn('Font loading', e); }
    await Store.load();
    if (window.ScreenTime) await ScreenTime.start();
    SECTIONS = prepareContent();
    document.addEventListener('pointerdown', () => Sound.unlock(), { once: true });
    window.addEventListener('hashchange', route);
    window.addEventListener('resize', U.fitTitles);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(U.fitTitles);
    // several children on this device: ask who is playing when the app starts
    if (Store.state.profiles.length > 1 && !/^#\/(s|l|p|g|k|q)\//.test(location.hash)) {
      history.replaceState(null, '', '#/home');
      location.hash = '#/who';
      if (window.Pattu) Pattu.ready();
      return;
    }
    route();
    if (window.Pattu) Pattu.ready();
  }

  window.App = { go, boot, prepareContent, get sections() { return SECTIONS; } };
  document.addEventListener('DOMContentLoaded', boot);
})();
