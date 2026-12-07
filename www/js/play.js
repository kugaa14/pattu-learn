// Play: three picture games for a section. No stars are saved here; every round is cheered.
//   match  Letters and pictures: touch a letter, then its picture (3 pairs a round)
//   box    Picture box: touch every picture that starts with (or has) the letter
//   find   Find the picture: hear a word, touch its picture
// Words: every item's word and its "more" words (it.words, made in app.js) that have a picture.
// Play.start(host, section, gameId, { exit, again }) returns { destroy } (the router calls it).
(function () {
  'use strict';
  const { el, bi } = U;

  const GAMES = [
    { id: 'match', icon: '🔗', title: 'gameMatch' },
    { id: 'box',   icon: '🧺', title: 'gameBox' },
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
  // how the letter of an item is found in its own word: 'start' or 'has' (ங in சிங்கம்)
  const mode = (it) => U.letterIn(it.word, it.letter, true) || 'start';
  // does word w belong with the letter of item it? Its own words always (content.js says so); other words
  // only when they really have the letter (ட in ஓடம், not டு in ஆடு), in that letter's mode
  const fits = (w, it) => {
    if (w.item === it) return true;
    const m = U.letterIn(w.word, it.letter);
    return mode(it) === 'start' ? m === 'start' : !!m;
  };
  // could a child think word w goes with the letter of it? (never show it as a wrong picture)
  const near = (w, it) => fits(w, it) || !!U.letterIn(w.word, it.letter, true);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function start(host, section, gameId, hooks) {
    const t = U.timers();
    const game = GAMES.find((g) => g.id === gameId);
    const pool = words(section);
    const letters = section.items.filter((it) => !it.like && pool.some((w) => w.item === it));
    const rounds = CONFIG.games.playRounds || 5;
    const title = U.phrase(game.title);
    const body = el('div.game-body');
    const dots = el('div.round-dots');
    host.replaceChildren(el('div.game-screen', { style: { '--section': section.color } },
      el('div.topbar', null,
        el('button.btn-icon', { 'aria-label': 'Back', onclick: () => hooks.exit() }, '⌂'),
        el('h1', null, bi(title.ta, title.en))),
      dots, body));
    let round = 0;
    const showDots = () => dots.replaceChildren(...Array.from({ length: rounds }, (_, i) => el('span.dot' + (i < round ? '.done' : i === round ? '.now' : ''))));
    const praise = () => Sound.say(round % 2 ? U.phrase('wonderful') : U.phrase('veryGood'), { show: false });
    const nextRound = () => { round++; if (round >= rounds) finish(); else { showDots(); play(); } };
    const wobble = (b) => { b.classList.remove('wobble'); void b.offsetWidth; b.classList.add('wobble'); Sound.fx.soft(); };
    const picButton = (w, cls) => el('button.choice' + (cls || ''), { 'aria-label': w.word }, U.picture(w.picture, w.word, section.color));
    const say = (list) => Sound.sayAll(list, { lang: section.onlyEnglish ? 'en' : undefined, show: false });

    function finish() {
      dots.replaceChildren();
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
    function playMatch() {
      // choose letters whose pictures fit only their own letter
      const chosen = [];
      for (const it of U.shuffle(letters)) {
        const own = U.shuffle(pool.filter((w) => w.item === it || fits(w, it)));
        const w = own.find((x) => !chosen.some((c) => near(x, c.it) || near(c.w, it)));
        if (w) chosen.push({ it, w });
        if (chosen.length === 3) break;
      }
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
          say([c.it.letterSound, c.w.sound]);
          if (!left) t.after(1400, () => { praise(); t.after(900, nextRound); });
        });
        return b;
      });
      body.replaceChildren(el('button.instruction.ask', { onclick: () => say([p]) }, bi(p.ta, p.en)),
        el('div.match', null, el('div.match-col', null, letterBtns), el('div.match-col.pics', null, picBtns)));
      say([p]);
    }

    // ---- Picture box: one letter, 6 pictures, touch every one that fits
    const boxed = new Set();   // letters already asked in this game
    function playBox() {
      const fresh = letters.filter((it) => !boxed.has(it));
      const multi = fresh.filter((it) => pool.filter((w) => fits(w, it)).length >= 2);
      const it = pick(multi.length ? multi : fresh.length ? fresh : letters);
      boxed.add(it);
      const right = U.shuffle(pool.filter((w) => fits(w, it))).slice(0, 3);
      const wrong = U.shuffle(pool.filter((w) => !near(w, it) && !right.some((r) => r.picture === w.picture)));
      const seen = new Set(right.map((w) => w.picture));
      const fill = [];
      for (const w of wrong) { if (!seen.has(w.picture)) { seen.add(w.picture); fill.push(w); } if (right.length + fill.length >= 6) break; }
      const p = U.phrase(mode(it) === 'has' ? 'boxFindHas' : 'boxFind');
      let left = right.length;
      const grid = el('div.choices.box', null, U.shuffle(right.concat(fill)).map((w) => {
        const b = picButton(w);
        b.addEventListener('click', () => {
          if (b.disabled) return;
          if (!right.includes(w)) { wobble(b); return; }
          b.disabled = true; b.classList.add('found');
          b.appendChild(el('span.found-tick', null, '✓'));
          Sound.fx.cheer(); say([w.sound]);
          if (!--left) t.after(1200, () => { praise(); t.after(900, nextRound); });
        });
        return b;
      }));
      const big = el('button.box-letter', { class: 'box-letter script-' + section.script, onclick: () => say([p, it.letterSound]) }, it.letter);
      body.replaceChildren(el('div.instruction', null, bi(p.ta, p.en)), big, grid);
      say([p, it.letterSound]);
    }

    // ---- Find the picture: the word is said (and shown); touch its picture among 3
    const used = new Set();
    function playFind() {
      let fresh = pool.filter((w) => !used.has(w));
      if (!fresh.length) { used.clear(); fresh = pool; }
      const w = pick(fresh); used.add(w);
      const others = U.shuffle(pool.filter((o) => o.picture !== w.picture && o.word !== w.word));
      const opts = [w];
      for (const o of others) { if (!opts.some((x) => x.picture === o.picture)) opts.push(o); if (opts.length === 3) break; }
      const p = U.phrase('whereIs');
      let locked = false;
      const grid = el('div.choices', null, U.shuffle(opts).map((o) => {
        const b = picButton(o);
        b.addEventListener('click', () => {
          if (locked) return;
          if (o !== w) { wobble(b); return; }
          locked = true; b.classList.add('right'); Sound.fx.cheer();
          t.after(600, praise); t.after(1700, nextRound);
        });
        return b;
      }));
      const word = el('button.find-word', { class: 'find-word script-' + section.script, onclick: () => say([w.sound]) },
        el('span.speaker', null, '🔊'), ' ', w.word);
      body.replaceChildren(el('div.instruction', null, bi(p.ta, p.en)), word, grid);
      say([p, w.sound]);
    }

    const play = { match: playMatch, box: playBox, find: playFind }[gameId];
    showDots();
    t.after(250, play);
    return { destroy() { t.clear(); Sound.stop(); } };
  }

  window.Play = { GAMES, words, start };
})();
