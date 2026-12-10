// Play: picture games for a section. No stars are saved here; every round is cheered.
//   match  Letters and pictures: touch a letter, then its picture (3 pairs a round)
//   box    Starts with the letter: touch every picture whose word starts with it
//   inside Letter inside the word (Tamil): touch every picture whose word has it inside, not at the start
//   find   Find the picture: hear a word, touch its picture
// Words: every item's word and its "more" words (it.words, made in app.js) that have a picture.
// Play.start(host, section, gameId, { exit, again }) returns { destroy } (the router calls it).
(function () {
  'use strict';
  const { el, bi } = U;

  const GAMES = [
    { id: 'match', icon: '🔗', title: 'gameMatch' },
    { id: 'box',    icon: '🟧⬜⬜', title: 'gameBox' },
    { id: 'inside', icon: '⬜🟧⬜', title: 'gameInside' },   // only where words have letters inside (not English)
    { id: 'find',  icon: '🔎', title: 'gameFind' },
  ];

  // words with a picture (painted or drawn); a word without one waits until it is painted.
  // A word used twice (இலை for இ and for ல) is kept once, with its first letter.
  function words(section) {
    const seen = new Set();
    return section.items.flatMap((it) => it.words || []).filter((w) => {
      if (!U.pictureSrc(w.picture) || seen.has(w.word)) return false;
      seen.add(w.word); return true;
    });
  }
  // Two separate collections, never mixed in one game: words that START with a letter, words with it INSIDE.
  // A letter's own words count in any form (ஞாயிறு for ஞ, இலை for ல: content.js decides); other words
  // only when they really have the letter (ட in ஓடம், not டு in ஆடு)
  const place = (w, it) => U.letterIn(w.word, it.letter, w.item === it || w.word === it.word);
  const isStart = (w, it) => place(w, it) === 'start';
  const isInside = (w, it) => place(w, it) === 'has';
  const games = (section) => GAMES.filter((g) => g.id !== 'inside' || section.script === 'ta');
  // could a child think word w goes with the letter of it? (never show it as a wrong picture)
  const near = (w, it) => !!U.letterIn(w.word, it.letter, true);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function start(host, section, gameId, hooks) {
    const t = U.timers();
    const game = GAMES.find((g) => g.id === gameId);
    const pool = words(section);
    const fits = gameId === 'inside' ? isInside : isStart;
    const letters = section.items.filter((it) => !it.like && pool.some((w) => fits(w, it)));
    const rounds = CONFIG.games.playRounds || 5;
    const level = U.levelNow(), size = level.play;   // how many pictures, and words under them or not
    const history = [];   // what each round asked, so ‹ shows the same round again
    const title = U.phrase(game.title);
    const body = el('div.game-body');
    const unfit = U.keepFit(body);
    const dots = el('div.round-dots');
    const go = (n) => { t.clear(); Sound.stop(); round = n; if (round >= rounds) finish(); else { showDots(); play(); } };
    const row = U.moveRow(dots, () => go(round - 1), () => go(round + 1));
    host.replaceChildren(el('div.game-screen', { style: { '--section': section.color } },
      U.topbar(bi(title.ta, title.en), () => hooks.exit(), true),
      row, body));
    let round = 0;
    const showDots = () => row.canGo(round > 0, true) || dots.replaceChildren(...Array.from({ length: rounds }, (_, i) => el('span.dot' + (i < round ? '.done' : i === round ? '.now' : ''))));
    const praise = () => Sound.say(round % 2 ? U.phrase('wonderful') : U.phrase('veryGood'), { show: false });
    const nextRound = () => go(round + 1);
    // round finished: the word is said to its end, then the praise, then a quiet moment to look (› goes on at once)
    const moveOn = (said) => t.afterVoice(said, 400, () => t.afterVoice(praise(), CONFIG.games.pauseSeconds * 1000, nextRound));
    const wobble = (b) => { b.classList.remove('wobble'); void b.offsetWidth; b.classList.add('wobble'); Sound.fx.soft(); };
    const picButton = (w, cls) => el('button.choice' + (cls || ''), { 'aria-label': w.word }, U.pictureAndWord(w.picture, w.word, section.color, level.words));
    const say = (list) => Sound.stop() || Sound.sayAll(list, { lang: section.onlyEnglish ? 'en' : undefined, show: false });

    function finish() {
      row.remove();
      const wrap = el('div.finish');
      celebrate(wrap, 0);
      const p = U.phrase('veryGood'), again = U.phrase('playAgain');
      wrap.append(el('div.finish-praise', null, bi(p.ta, p.en)),
        el('div.finish-buttons', null,
          el('button.btn-big.next', { onclick: () => hooks.again() }, bi(again.ta, again.en), el('span.arrow', null, '↻')),
          el('button.btn-big.secondary', { 'aria-label': 'Games', onclick: () => hooks.exit() }, '▦')));
      body.replaceChildren(wrap);
      Sound.say(p, { show: false });
    }

    // ---- Letters and pictures: 3 letters on the left, their pictures (shuffled) on the right
    function makeMatch() {
      // choose letters whose pictures fit only their own letter
      const chosen = [];
      for (const it of U.shuffle(letters)) {
        const own = U.shuffle(pool.filter((w) => fits(w, it)));
        const w = own.find((x) => !chosen.some((c) => near(x, c.it) || near(c.w, it)));
        if (w) chosen.push({ it, w });
        if (chosen.length === size.match) break;
      }
      return chosen;
    }
    function playMatch(chosen) {
      const p = U.phrase('matchHow');
      let sel = null, left = chosen.length;
      const pairOf = new Map();
      const letterBtns = chosen.map((c) => {
        const b = el('button.match-letter', { class: 'match-letter script-' + section.script }, c.it.letter);
        b.addEventListener('click', () => {
          if (b.disabled) return;
          letterBtns.forEach((x) => x.classList.remove('on'));
          b.classList.add('on'); sel = c;
          say([c.it.letterSound]);
        });
        pairOf.set(c, b);
        return b;
      });
      const picBtns = U.shuffle(chosen).map((c) => {
        const b = picButton(c.w);
        b.addEventListener('click', () => {
          if (b.disabled) return;
          if (!sel) { say([c.w.sound]); return; }
          if (sel !== c) { wobble(b); return; }
          const lb = pairOf.get(c);
          [lb, b].forEach((x) => { x.disabled = true; x.classList.remove('on'); x.classList.add('paired'); });
          sel = null; left--;
          Sound.fx.cheer();
          const said = say([c.it.letterSound, c.w.sound]);
          if (!left) moveOn(said);
        });
        return b;
      });
      body.replaceChildren(el('button.instruction.ask', { onclick: () => say([p]) }, bi(p.ta, p.en)),
        el('div.match', null, el('div.match-col', null, letterBtns), el('div.match-col.pics', null, picBtns)));
      say([p]);
    }

    // a found picture shows its word with the letter coloured (also in level 3, where the words are hidden)
    function showLetter(b, w, it) {
      const gs = U.graphemes(w.word), low = it.letter.toLowerCase();
      const exact = gs.map((g) => g.toLowerCase() === low || g === it.letter + '\u0BCD');
      const on = fits === isStart ? gs.map((g, i) => i === 0) : exact.some(Boolean) ? exact : gs.map((g) => g.startsWith(it.letter));
      const label = b.querySelector('.pic-label') || b.insertBefore(el('span', { class: 'pic-label script-' + section.script }), b.querySelector('.found-tick'));
      label.replaceChildren(...gs.map((g, i) => el(on[i] ? 'b.hit' : 'span', null, g)));
    }

    // ---- Starts with / inside: one letter, up to 6 pictures, touch every one that fits
    const boxed = new Set();   // letters already asked in this game
    function makeBox() {
      const fresh = letters.filter((it) => !boxed.has(it));
      const multi = fresh.filter((it) => pool.filter((w) => fits(w, it)).length >= 2);
      const it = pick(multi.length ? multi : fresh.length ? fresh : letters);
      boxed.add(it);
      const right = U.shuffle(pool.filter((w) => fits(w, it))).slice(0, size.box > 4 ? 3 : 2);
      const wrong = U.shuffle(pool.filter((w) => !near(w, it) && !right.some((r) => r.picture === w.picture)));
      const seen = new Set(right.map((w) => w.picture));
      const fill = [];
      for (const w of wrong) { if (!seen.has(w.picture)) { seen.add(w.picture); fill.push(w); } if (right.length + fill.length >= size.box) break; }
      return { it, right, fill };
    }
    function playBox({ it, right, fill }) {
      const has = gameId === 'inside';
      const p = U.phrase(has ? 'boxFindHas' : 'boxFind');
      const more = U.phrase(has ? 'moreHasText' : 'moreStartText', { letter: it.letter });
      const ask = el('div.instruction', null, bi(p.ta, p.en));
      let left = right.length;
      const grid = el('div.choices.box.k' + (right.length + fill.length), null, U.shuffle(right.concat(fill)).map((w) => {
        const b = picButton(w);
        b.addEventListener('click', () => {
          if (b.disabled) return;
          if (!right.includes(w)) { wobble(b); return; }
          b.disabled = true; b.classList.add('found');
          b.appendChild(el('span.found-tick', null, '✓'));
          showLetter(b, w, it);
          Sound.fx.cheer();
          left--;
          if (left) {   // "there is another word that starts with ஊ"
            ask.style.minHeight = ask.offsetHeight + 'px';   // the pictures stay where they are
            ask.replaceChildren(bi(more.ta, more.en));
            say([w.sound].concat(section.onlyEnglish ? [U.phrase('moreStill')] : [U.phrase('moreStill'), it.letterSound, U.phrase(has ? 'moreHas' : 'moreStart')]));
          } else moveOn(say([w.sound]));
        });
        return b;
      }));
      // [ஊ][ ][ ] = at the start, [ ][ட][ ] = inside
      const big = el('button.box-place', { 'aria-label': it.letter, onclick: () => say([p, it.letterSound]) },
        (has ? ['', it.letter, ''] : [it.letter, '', '']).map((c) => el('span', { class: (c ? 'box-letter' : 'box-empty') + ' script-' + section.script }, c)));
      body.replaceChildren(ask, big, grid);
      say([p, it.letterSound]);
    }

    // ---- Find the picture: the word is said (and shown); touch its picture among 3
    const used = new Set();
    function makeFind() {
      let fresh = pool.filter((w) => !used.has(w));
      if (!fresh.length) { used.clear(); fresh = pool; }
      const w = pick(fresh); used.add(w);
      const others = U.shuffle(pool.filter((o) => o.picture !== w.picture && o.word !== w.word));
      const opts = [w];
      for (const o of others) { if (!opts.some((x) => x.picture === o.picture)) opts.push(o); if (opts.length === size.find) break; }
      return { w, opts };
    }
    function playFind({ w, opts }) {
      const p = U.phrase('whereIs');
      let locked = false;
      const grid = el('div.choices.k' + opts.length, null, U.shuffle(opts).map((o) => {
        const b = picButton(o);
        b.addEventListener('click', () => {
          if (locked) return;
          if (o !== w) { wobble(b); return; }
          locked = true; b.classList.add('right'); Sound.fx.cheer();
          moveOn(say([w.sound]));
        });
        return b;
      }));
      const word = el('button.find-word', { class: 'find-word script-' + section.script, onclick: () => say([w.sound]) },
        el('span.speaker', null, '🔊'), ' ', w.word);
      body.replaceChildren(el('div.instruction', null, bi(p.ta, p.en)), word, grid);
      say([p, w.sound]);
    }

    const [make, draw] = { match: [makeMatch, playMatch], box: [makeBox, playBox], inside: [makeBox, playBox], find: [makeFind, playFind] }[gameId];
    const play = () => draw(history[round] = history[round] || make());
    showDots();
    t.after(250, play);
    return { destroy() { t.clear(); Sound.stop(); unfit(); } };
  }

  window.Play = { GAMES, games, words, isStart, isInside, start };
})();
