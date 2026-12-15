// Small helpers shared by every screen and activity.
(function () {
  'use strict';

  // el('div.card', { onclick: fn, style: '...' }, child, child...)
  function el(tag, attrs, ...kids) {
    const [name, ...classes] = tag.split('.');
    const node = document.createElement(name || 'div');
    if (classes.length) node.className = classes.join(' ');
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k === 'html') node.innerHTML = v;
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      node.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
    }
    return node;
  }

  // Fill {n}, {letter}... in a phrase string.
  function fill(text, vars) {
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  }

  // English lessons are in English only (labels, hints and spoken instructions): setOnly('en').
  // setOnly(null) = the usual Tamil + English. The router sets it for every screen.
  let only = null;
  function setOnly(lang) {
    only = lang || null;
    document.documentElement.classList.toggle('only-en', only === 'en');
  }

  // A phrase from phrases.js with its placeholders filled: { ta, en, audio }.
  // English only: both lines are the English words, said in English (recording en/<audio>).
  function phrase(id, vars) {
    const p = window.PHRASES[id];
    if (!p) { console.warn('Missing phrase', id); return { ta: id, en: id, audio: null }; }
    if (only === 'en') {
      const en = fill(p.en, vars);
      return { ta: en, en, audio: p.audio ? 'en/' + fill(p.audio, vars) : null, lang: 'en' };
    }
    return { ta: fill(p.ta, vars), en: fill(p.en, vars), audio: p.audio ? fill(p.audio, vars) : null };
  }

  // Two-line label: Tamil big, English small (English only: just the English, big).
  function bi(ta, en, cls) {
    if (only === 'en') return el('span.bi' + (cls ? '.' + cls : ''), null, el('span.ta', null, en || ta));
    return el('span.bi' + (cls ? '.' + cls : ''), null, el('span.ta', null, ta), en ? el('span.en', null, en) : null);
  }

  // Split text into letters as a reader sees them (Tamil consonant + vowel sign = one letter).
  const splitBefore = new Map();   // splitting is slow on cheap phones, and games split the same words many times
  function graphemes(text) {
    if (!splitBefore.has(text)) splitBefore.set(text, splitLetters(text));
    return splitBefore.get(text).slice();
  }
  function splitLetters(text) {
    if (window.Intl && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter('ta', { granularity: 'grapheme' }).segment(text), (s) => s.segment);
    }
    // Fallback for old WebViews: attach Tamil vowel signs / pulli (U+0BBE–U+0BCD, U+0BD7) to the letter before.
    const out = [];
    for (const ch of text) {
      if (/[ா-்ௗ]/.test(ch) && out.length) out[out.length - 1] += ch;
      else out.push(ch);
    }
    return out;
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Short text bubble at the bottom (used for hints, and when a recording is missing in the app).
  let toastTimer = 0;
  function toast(ta, en, ms) {
    let box = document.getElementById('toast');
    if (!box) { box = el('div', { id: 'toast', role: 'status' }); document.body.appendChild(box); }
    box.replaceChildren(bi(ta, en));
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), ms || 2600);
  }

  function hideToast() {
    const box = document.getElementById('toast');
    if (box) box.classList.remove('show');
  }

  // Picture for a word. file = a name ('squirrel') or an old file name ('mother.svg').
  // Painted pictures (www/images/paint/<name>.webp) and drawn ones (www/images/pictures/<name>.svg) are listed
  // in www/images/pictures.js (npm run pictures). The parent area chooses which style comes first;
  // the other one is used when the first is missing, otherwise a coloured card with the word.
  const picName = (file) => String(file || '').replace(/\.(svg|png|webp)$/, '');
  function pictureSrc(file) {
    const name = picName(file), P = window.PICTURES || { painted: [], drawn: [] };
    if (!name) return null;
    const painted = P.painted.includes(name) ? 'images/paint/' + name + '.webp' : null;
    const drawn = P.drawn.includes(name) ? 'images/pictures/' + name + '.svg' : null;
    const style = window.Store && Store.state && Store.state.settings.pictures;
    return style === 'drawn' ? drawn || painted : painted || drawn;
  }
  function picture(file, word, color) {
    const src = pictureSrc(file);
    if (src) return el('img.pic' + (/\.webp$/.test(src) ? '.painted' : ''), { src, alt: word || '', draggable: 'false' });
    return el('div.pic.placeholder', { style: { background: color || '#ddd' } }, el('span', null, word || '?'));
  }

  // A picture card's inside: the picture, and (early levels) its word under it.
  const levelNow = () => window.LEVELS.find((l) => l.level === Store.level()) || window.LEVELS[0];
  function pictureAndWord(file, word, color, showWord) {
    const pic = picture(file, word, color);
    if (!showWord || pic.classList.contains('placeholder')) return [pic];
    return [pic, el('span', { class: 'pic-label script-' + (/[\u0B80-\u0BFF]/.test(word) ? 'ta' : 'en') }, word)];
  }
  // The top of a screen: ← one screen back, the title, and 🏠 straight to the first screen
  const ICONS = { back: 'M20 12H5M11 5l-7 7 7 7', home: 'M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6' };
  function iconButton(icon, label, onclick) {
    const b = el('button.btn-icon.btn-' + icon + '-screen', { 'aria-label': label, onclick });
    b.innerHTML = `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[icon]}"/></svg>`;
    return b;
  }
  const backButton = (onclick) => iconButton('back', 'Back', onclick);
  function topbar(title, back, homeToo) {
    return el('div.topbar', null, backButton(back), el('h1', null, title), homeToo ? iconButton('home', 'Home', () => { location.hash = '#/home'; }) : null);
  }

  // Titles on cards and in the top bar: a long word (கண்டுபிடியுங்கள்) gets smaller until it fits inside.
  // The games' titles all take the smallest size, so the cards look the same.
  function fitTitles() {
    const shrink = (t, room) => {
      t.style.fontSize = '';
      let size = parseFloat(getComputedStyle(t).fontSize);
      while (t.scrollWidth > room && size > 11) t.style.fontSize = (size -= 1) + 'px';
      return size;
    };
    document.querySelectorAll('.game-card, .path-card, .skill-card, .section-card, .topbar h1').forEach((box) => {
      const st = getComputedStyle(box), side = box.tagName === 'H1' ? 0 : Math.max(8, parseFloat(st.paddingLeft));
      let room = box.clientWidth - 2 * side;
      // a card laid out as a row (icon beside the words): the icon and the gap take some of the room
      if (box.tagName !== 'H1' && st.flexDirection === 'row') {
        [...box.children].forEach((c) => { if (!c.classList.contains('bi')) room -= c.offsetWidth + (parseFloat(st.columnGap) || 0); });
      }
      box.querySelectorAll('.bi > *').forEach((t) => shrink(t, room));
    });
    // cards side by side look the same: every card in a row of cards gets the smallest size of the row
    document.querySelectorAll('.paths, .sections, .games, .skills').forEach((group) => {
      ['.ta', '.en'].forEach((part) => {
        const all = [...group.querySelectorAll(':scope > * .bi > ' + part)];
        if (all.length < 2) return;
        const least = Math.min(...all.map((t) => parseFloat(getComputedStyle(t).fontSize)));
        all.forEach((t) => { t.style.fontSize = least + 'px'; });
      });
    });
  }

  // Moving between the rounds of a game: ‹ (the one before), dots, › (go on without finishing it)
  function moveRow(dots, back, forward) {
    const b = el('button.btn-move', { 'aria-label': 'Previous', onclick: back }, '‹'), f = el('button.btn-move', { 'aria-label': 'Skip', onclick: forward }, '›');
    const row = el('div.move-row', null, b, dots, f);
    row.canGo = (hasBack, hasForward) => { b.style.visibility = hasBack ? '' : 'hidden'; f.style.visibility = hasForward ? '' : 'hidden'; };
    return row;
  }

  // Where is a letter in a word? 'start' (the word starts with it: அணில், Apple / apple),
  // 'has' (it is inside: ங in சிங்கம்), or null.
  // Strict (the games): a Tamil written letter counts only when it IS the letter (ட in குடம்) or the letter
  // with pulli (ட் in ஒட்டகம்), never with a vowel sign: டு in ஆடு is not ட, மே in மேளம் does not start with ம.
  // loose = true for a letter's OWN word (content.js decides it belongs, இலை for ல, ஞாயிறு for ஞ):
  // then any written letter made from it counts.
  const PULLI = '்';
  function letterIn(word, letter, loose) {
    if (!word || !letter) return null;
    const w = word.toLowerCase(), l = letter.toLowerCase();
    if (/[a-z0-9]/.test(l)) return w.startsWith(l) ? 'start' : null;   // English: only the first letter counts
    const gs = graphemes(w);
    const same = (g) => g === l || g === l + PULLI;
    if (same(gs[0])) return 'start';
    if (gs.slice(1).some(same)) return 'has';
    if (!loose) return null;
    return w.startsWith(l) ? 'start' : w.includes(l) ? 'has' : null;
  }
  // Which written letters of a letter's own word to colour: the first one, or the ones that are the letter
  // (ங் in சிங்கம்; ன், ன in அன்னம்); if none is, the ones made from it (லை in இலை).
  function letterSpots(word, letter) {
    const gs = graphemes(word);
    const how = letterIn(word, letter, true);
    if (how === 'start') return gs.map((g, i) => i === 0);
    if (!how) return gs.map(() => false);
    const exact = gs.map((g) => g === letter || g === letter + PULLI);
    return exact.some(Boolean) ? exact : gs.map((g) => g.startsWith(letter));
  }

  // Run fn after ms, but let the caller cancel all pending timers at once (activities' stop()).
  // Games and questions always fit the screen, as big as possible: measures after every change of the game body.
  //   .choices (Play)  the number of columns that gives the biggest pictures
  //   .match           --h = the height of one row
  //   .q-main          --u (see app.css) is made smaller until everything is inside
  function keepFit(body) {
    const heightLeft = (me) => body.clientHeight - [...body.children].reduce((sum, c) => sum + (c === me ? 0 : c.getBoundingClientRect().height + 10), 0);
    const inside = (main) => {
      const m = main.getBoundingClientRect();
      const kids = [...main.children].concat(...[...main.children].map((c) => [...c.children])).map((c) => c.getBoundingClientRect());
      return kids.every((r) => !r.width || (r.top >= m.top - 1 && r.bottom <= m.bottom + 1 && r.left >= m.left - 1 && r.right <= m.right + 1));
    };
    function fit() {
      const grid = body.querySelector('.choices'), match = body.querySelector('.match'), main = body.querySelector('.q-main');
      if (grid) {
        const n = grid.children.length, gap = parseFloat(getComputedStyle(grid).columnGap) || 0, w = body.clientWidth - 12, h = heightLeft(grid) - 8;
        let best = { size: 0, cols: 1 };
        for (let cols = 1; cols <= n; cols++) {
          if (n % cols) continue;
          const rows = n / cols, size = Math.floor(Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows, 320));
          if (size > best.size) best = { size, cols };
        }
        grid.style.gridTemplateColumns = `repeat(${best.cols}, ${Math.max(56, best.size)}px)`;
      }
      if (match) {
        const rows = match.firstChild.children.length;
        match.style.setProperty('--h', Math.max(56, Math.min(190, (heightLeft(match) - 14) / rows - 10, body.clientWidth * 0.44)) + 'px');
      }
      if (main) {
        body.style.removeProperty('--u');
        const probe = main.appendChild(el('i', { style: { position: 'absolute', width: 'calc(var(--u) * 100)' } }));
        let u = probe.getBoundingClientRect().width / 100;
        probe.remove();
        for (let i = 0; i < 25 && !inside(main); i++) body.style.setProperty('--u', (u *= 0.95) + 'px');
      }
      const shrink = (e, size) => {   // long words and wide letters (ஔ)
        e.style.fontSize = size + 'px';
        while (e.scrollWidth > e.clientWidth + 1 && size > 9) e.style.fontSize = (size -= 1) + 'px';
      };
      body.querySelectorAll('.choice > .pic-label').forEach((l) => shrink(l, Math.max(13, Math.min(28, l.parentNode.clientWidth * 0.14))));
      body.querySelectorAll('.match-letter').forEach((b) => shrink(b, b.clientWidth * 0.48));
    }
    const watch = new MutationObserver(() => { fit(); watch.takeRecords(); });   // (not its own changes)
    watch.observe(body, { childList: true, subtree: true });
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    return () => { watch.disconnect(); window.removeEventListener('resize', fit); };
  }

  function timers() {
    const ids = new Set();
    let turn = 0;   // clear() also forgets what waits for a voice
    const after = (ms, fn) => { const id = setTimeout(() => { ids.delete(id); fn(); }, ms); ids.add(id); return id; };
    return {
      after,
      // when the voice has finished (said = the promise of Sound.say / sayAll), and ms more: fn. Never waits longer than 10 s
      afterVoice(said, ms, fn) {
        const my = turn;
        let went = false;
        const on = () => { if (!went && my === turn) { went = true; after(ms, fn); } };
        Promise.resolve(said).then(on, on);
        after(10000, on);
      },
      clear() { turn++; ids.forEach(clearTimeout); ids.clear(); },
    };
  }

  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  window.U = { el, fill, phrase, bi, setOnly, graphemes, shuffle, reducedMotion, toast, hideToast, picName, picture, pictureSrc, pictureAndWord, moveRow, backButton, topbar, fitTitles, keepFit, levelNow, letterIn, letterSpots, timers, isNative };
})();
