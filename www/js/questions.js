// Practice questions. Questions.make(skill, section, n) makes one question with about n answers.
// No screen here (js/practice.js draws it), so tests/questions.js can check thousands of questions in Node.
//
// A question: {
//   key      tells two questions apart (so the same one is not asked twice in a row)
//   kind     'choose' (one right answer) | 'all' (touch every right one) | 'build' (touch the letters in order)
//   ask      phrase id of the instruction (phrases.js)
//   show     what is shown above the answers, a list of:
//              { text } { picture } { shadow } { count: { picture, n, gone } } { blanks: ['அ', null, 'மா'] } { riddle } { sign }
//   say      sounds after the instruction;   hear: true = the sound IS the question (no sound: "ifSilent" is shown)
//   options  answers: { text } | { picture, label } | { count }, with ok: true on right ones, say = its sound
//   after    sounds when it is answered
// }
(function () {
  'use strict';
  const D = () => window.SKILL_DATA;
  const list = (s) => s.split(' ');
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  const name = (w) => U.picName(w.picture);
  const inSets = (sets, a, b) => sets.some((s) => { const l = list(s); return l.includes(a) && l.includes(b); });
  const alike = (sets, a, b) => inSets(sets, a, b) || inSets(sets, a.toUpperCase(), b.toUpperCase());

  // ---- letters and words of a section
  const lettersOf = (s, skill) => s.items.filter((it) => (skill.group ? it.group === skill.group : !it.like));
  const wordsOf = (s) => Play.words(s);
  const mixUp = (a, b) => a === b || inSets(D().mixUps, a, b);
  // n words whose pictures cannot be mixed up with each other or with the ones in "have"
  function others(pool, have, n, test) {
    const got = have.slice();
    for (const w of U.shuffle(pool)) {
      if (got.length - have.length >= n) break;
      if ((!test || test(w)) && !got.some((g) => g.word === w.word || mixUp(name(g), name(w)))) got.push(w);
    }
    return got.slice(have.length);
  }
  const L = (it, ok) => ({ text: it.letter, say: it.letterSound, ok: !!ok });
  const P = (w, ok, label) => ({ picture: w.picture, word: w.word, label: label ? w.word : null, say: w.sound, ok: !!ok });
  // letters to choose from: the right one and n - 1 others that pass the test
  function letterOptions(items, right, n, test) {
    const rest = U.shuffle(items.filter((o) => o.letter !== right.letter && (!test || test(o)))).slice(0, n - 1);
    return [L(right, true)].concat(rest.map((o) => L(o)));
  }
  // words to spell: one word only (no "Ice cream", "Yo-yo"). English in small letters
  const spell = (w, s) => U.graphemes(s.script === 'en' ? w.word.toLowerCase() : w.word);
  const spellable = (s, lo, hi) => wordsOf(s).filter((w) => !/[\s-]/.test(w.word) && spell(w, s).length >= lo && spell(w, s).length <= hi);

  // ---- numbers
  const numSound = (n) => (COUNT_WORDS.ta[n] ? { ta: COUNT_WORDS.ta[n], en: COUNT_WORDS.en[n], audio: 'numbers/count-' + n } : null);
  const N = (n, ok) => ({ text: String(n), say: numSound(n), ok: !!ok });
  // the right number and n - 1 near ones between lo and hi
  function numberOptions(right, n, lo, hi) {
    const near = [];
    for (let d = 1; near.length < n + 2 && d <= hi - lo; d++) for (const x of [right - d, right + d]) if (x >= lo && x <= hi) near.push(x);
    return [N(right, true)].concat(U.shuffle(near.slice(0, n + 1)).slice(0, n - 1).map((x) => N(x)));
  }
  function differentNumbers(n, lo, hi, gap) {
    const got = [];
    for (let tries = 0; got.length < n && tries < 500; tries++) {
      const x = rnd(lo, hi);
      if (got.every((g) => Math.abs(g - x) >= gap)) got.push(x);
    }
    return got;
  }
  const things = () => pick(list(D().countPictures));

  // ---- one function for every kind of question: (skill, section, n) => question without options order
  const MAKE = {
    same(k, s, n) {
      const items = lettersOf(s, k), it = pick(items);
      return { key: it.letter, ask: s.id === 'numbers' ? 'qSameNumber' : 'qSame', show: [{ text: it.letter }], after: [it.letterSound],
        options: letterOptions(items, it, n, (o) => k.level > 1 || !alike(D().lookAlike, o.letter, it.letter)) };
    },
    hear(k, s, n) {
      const items = lettersOf(s, k), it = pick(items);
      return { key: it.letter, ask: s.id === 'numbers' ? 'qHearNumber' : 'qHear', hear: true, show: [], say: [it.letterSound],
        ifSilent: { ask: s.id === 'numbers' ? 'qSameNumber' : 'qSame', show: [{ text: it.letter }] },
        options: letterOptions(items, it, n, (o) => !alike(D().soundAlike, o.letter, it.letter)) };
    },
    look(k, s, n) {
      const items = lettersOf(s, k), has = (c) => items.some((i) => i.letter === c);
      const set = pick(D().lookAlike.map(list).map((l) => l.filter(has)).filter((l) => l.length > 1));
      const it = items.find((i) => i.letter === pick(set)) || items.find((i) => i.letter === set[0]);
      const twins = U.shuffle(items.filter((o) => o !== it && alike(D().lookAlike, o.letter, it.letter)));
      const rest = U.shuffle(items.filter((o) => o !== it && !twins.includes(o)));
      return { key: it.letter, ask: 'qSame', show: [{ text: it.letter }], after: [it.letterSound],
        options: [L(it, true)].concat(twins.concat(rest).slice(0, n - 1).map((o) => L(o))) };
    },
    smallOf: (k, s, n) => caseOf(s, n, 'upper', 'lower', 'qSmall'),
    capitalOf: (k, s, n) => caseOf(s, n, 'lower', 'upper', 'qCapital'),
    next(k, s, n) {
      const items = lettersOf(s, k), i = rnd(0, items.length - 4), row = items.slice(i, i + (k.blank === 'mid' ? 4 : 3));
      const at = k.blank === 'mid' ? rnd(1, 2) : 2, it = row[at];
      return { key: it.letter, ask: k.blank === 'mid' ? 'qMissing' : 'qNext', show: [{ blanks: row.map((x, j) => (j === at ? null : x.letter)) }],
        after: [it.letterSound], options: letterOptions(items, it, n, (o) => !row.includes(o)) };
    },

    shadow(k, s, n) {
      const pool = wordsOf(s).filter((w) => list(D().shadows).includes(name(w))), w = pick(pool);
      return { key: w.word, ask: 'qShadow', show: [{ shadow: w.picture }], after: [w.sound],
        options: [P(w, true)].concat(others(pool, [w], n - 1).map((o) => P(o))) };
    },
    odd(k, s, n) {   // the same picture two or three times, and one other
      const w = pick(wordsOf(s)), o = others(wordsOf(s), [w], 1)[0];
      return { key: w.word, ask: 'qOdd', show: [], after: [w.sound], twins: true,
        options: [P(w, true)].concat(Array.from({ length: Math.max(2, n) }, () => P(o))) };
    },
    oddGroup(k, s, n) {
      const g = groupWords(s), [many, one] = pick([['animals', 'things'], ['animals', 'food'], ['food', 'things'], ['things', 'animals'], ['things', 'food']]);
      const w = pick(g[one]);
      return { key: w.word, ask: 'qOddGroup', show: [], after: [w.sound], options: [P(w, true)].concat(others(g[many], [w], 3).map((o) => P(o))) };
    },
    allGroup(k, s, n) {
      const g = groupWords(s), id = pick(['animals', 'food']);
      const right = others(g[id], [], rnd(2, 3)), wrong = others(g.things, right, 6 - right.length);
      return { key: id + right.map((w) => w.word).join(), kind: 'all', ask: D().groups[id].ask, show: [],
        options: right.map((w) => P(w, true)).concat(wrong.map((w) => P(w))) };
    },
    hearWord(k, s, n) {   // the word is written too, so it works without sound
      const pool = wordsOf(s), w = pick(pool);
      return { key: w.word, ask: 'whereIs', show: [{ text: w.word, speaker: true }], say: [w.sound],
        options: [P(w, true)].concat(others(pool, [w], n - 1).map((o) => P(o))) };
    },

    first(k, s, n) {   // the word is shown with its first letter missing
      const pool = wordsOf(s).filter((w) => U.letterIn(w.word, w.item.letter) === 'start' && U.graphemes(w.word).length > 1), w = pick(pool);
      const taken = wordsOf(s).filter((o) => name(o) === name(w));   // the river is ஆறு and நதி
      return { key: w.word, ask: 'qFirst', show: [{ picture: w.picture }, { blanks: [null].concat(U.graphemes(w.word).slice(1)) }], say: [w.sound],
        after: [w.item.letterSound, w.sound], options: letterOptions(lettersOf(s, k), w.item, n, (o) => !taken.some((t) => U.letterIn(t.word, o.letter, true) === 'start')) };
    },
    starts(k, s, n) {
      const pool = wordsOf(s), w = pick(pool.filter((x) => U.letterIn(x.word, x.item.letter) === 'start')), it = w.item;
      return { key: w.word, ask: 'qStarts', show: [{ blanks: [it.letter, '', ''] }], say: [it.letterSound], after: [it.letterSound, w.sound],
        options: [P(w, true)].concat(others(pool, [w], n - 1, (o) => notFor(pool, o, it.letter)).map((o) => P(o))) };
    },
    // the letter is inside the word, not at its start (ட in குடம்). Words that start with it are not shown at all
    inside(k, s, n) {
      const pool = wordsOf(s), all = pool.flatMap((w) => lettersOf(s, k).filter((i) => Play.isInside(w, i)).map((i) => ({ w, i }))), { w, i } = pick(all);
      return { key: i.letter + w.word, ask: 'qInside', show: [{ blanks: ['', i.letter, ''] }], say: [i.letterSound], after: [i.letterSound, w.sound],
        options: [P(w, true)].concat(others(pool, [w], n - 1, (o) => !pool.some((t) => name(t) === name(o) && U.letterIn(t.word, i.letter, true))).map((o) => P(o))) };
    },
    where(k, s) {
      const all = wordsOf(s).flatMap((w) => lettersOf(s, k).map((i) => {
        const gs = U.graphemes(w.word), at = gs.map((g, j) => (g.startsWith(i.letter) ? j : -1)).filter((j) => j >= 0);
        return { w, i, at: at[0], len: gs.length, ok: gs.length > 2 && at.length === 1 && !!U.letterIn(w.word, i.letter) };
      }).filter((x) => x.ok));
      const place = pick([0, 1, 2]), spot = (x) => (x.at === 0 ? 0 : x.at === x.len - 1 ? 2 : 1), x = pick(all.filter((y) => spot(y) === place));
      return { key: x.i.letter + x.w.word, ask: 'qWhere', show: [{ text: x.i.letter }, { text: x.w.word }], say: [x.i.letterSound, x.w.sound], fixed: true,
        options: ['முதலில்', 'நடுவில்', 'கடைசியில்'].map((t, j) => ({ text: t, ok: j === place })) };
    },
    sameStart(k, s, n) {
      const pool = wordsOf(s), ok = (x) => U.letterIn(x.word, x.item.letter) === 'start';
      const a = pick(pool.filter((x) => ok(x) && pool.some((y) => y !== x && y.item === x.item && ok(y) && !mixUp(name(x), name(y)))));
      const b = pick(pool.filter((y) => y !== a && y.item === a.item && ok(y) && !mixUp(name(a), name(y))));
      return { key: a.word + b.word, ask: 'qSameStart', show: [{ picture: a.picture, label: a.word }], say: [a.sound], after: [a.sound, b.sound],
        options: [P(b, true, true)].concat(others(pool, [b, a], n - 1, (o) => notFor(pool, o, a.item.letter)).map((o) => P(o, false, true))) };
    },
    read(k, s, n) {
      const pool = wordsOf(s), w = pick(pool);
      return { key: w.word, ask: 'qRead', show: [{ text: w.word }], after: [w.sound], options: [P(w, true)].concat(others(pool, [w], n - 1).map((o) => P(o))) };
    },
    write(k, s, n) {
      const pool = wordsOf(s), w = pick(pool), T = (x, ok) => ({ text: x.word, say: x.sound, ok: !!ok });
      return { key: w.word, ask: 'qWrite', show: [{ picture: w.picture }], after: [w.sound], options: [T(w, true)].concat(others(pool, [w], n - 1).map((o) => T(o))) };
    },
    missing(k, s, n) {
      const pool = spellable(s, 2, 7), w = pick(pool), gs = spell(w, s), at = k.at === 'last' ? gs.length - 1 : rnd(0, gs.length - 1);
      const all = [...new Set(pool.flatMap((o) => spell(o, s)))];
      const known = new Set(pool.map((o) => spell(o, s).join('')));
      const wrong = U.shuffle(all.filter((g) => g !== gs[at] && !known.has(gs.map((x, i) => (i === at ? g : x)).join('')))).slice(0, n - 1);
      return { key: w.word + at, ask: 'qMissing', show: [{ picture: w.picture }, { blanks: gs.map((g, i) => (i === at ? null : g)) }], say: [w.sound], after: [w.sound],
        options: [{ text: gs[at], ok: true }].concat(wrong.map((g) => ({ text: g }))) };
    },
    build(k, s) {
      const w = pick(spellable(s, k.min || 2, k.max || 5)), gs = spell(w, s);
      return { key: w.word, kind: 'build', ask: 'qBuild', show: [{ picture: w.picture }], say: [w.sound], after: [w.sound], word: gs,
        options: gs.map((g) => ({ text: g, ok: true })) };
    },
    letters(k, s, n) {
      const w = pick(spellable(s, 2, 7)), c = spell(w, s).length;
      return { key: w.word, ask: 'qLetters', show: [{ text: w.word }], say: [w.sound], after: [numSound(c)], options: numberOptions(c, n, 1, 8) };
    },
    riddle(k, s, n) {
      const R = D().riddles[s.id], pool = wordsOf(s), w = pick(pool.filter((x) => R[name(x)])), text = R[name(w)];
      return { key: w.word, ask: 'qRiddle', show: [{ riddle: text }], say: [{ ta: text, en: text, audio: s.id + '/riddle-' + name(w) }], after: [w.sound],
        options: [P(w, true)].concat(others(pool.filter((x) => R[name(x)]), [w], n - 1).map((o) => P(o))) };
    },

    count(k, s, n) {
      const c = rnd(k.min, k.max);
      return { key: 'c' + c, ask: 'qCount', show: [{ count: { picture: things(), n: c } }], after: [numSound(c)], options: numberOptions(c, n, Math.max(1, k.min - 2), k.max) };
    },
    makeCount(k, s, n) {
      const c = rnd(k.min, k.max), p = things();
      return { key: 'm' + c, ask: 'qMakeCount', show: [{ text: String(c) }], say: [numSound(c)], after: [numSound(c)],
        options: numberOptions(c, Math.min(n, 3), k.min, k.max).map((o) => ({ count: { picture: p, n: +o.text }, ok: o.ok })) };
    },
    more: (k, s, n) => compare(k, n, 'qMore', Math.max),
    fewer: (k, s, n) => compare(k, n, 'qFewer', Math.min),
    nextNumber(k, s, n) {
      const len = k.blank === 'mid' ? 4 : 3, a = rnd(k.min, k.max - len + 1), at = k.blank === 'mid' ? rnd(1, 2) : 2, r = a + at;
      const row = Array.from({ length: len }, (_, i) => a + i);
      return { key: 'n' + r, ask: k.blank === 'mid' ? 'qMissingNumber' : 'qNextNumber', show: [{ blanks: row.map((x, i) => (i === at ? null : String(x))) }],
        after: [numSound(r)], options: numberOptions(r, n, k.min, k.max) };
    },
    biggest: (k, s, n) => extreme(k, n, 'qBiggest', Math.max),
    smallest: (k, s, n) => extreme(k, n, 'qSmallest', Math.min),
    add(k, s, n) {
      const sum = rnd(2, k.max), a = rnd(1, sum - 1), b = sum - a, p = things();
      const part = (x) => (k.pictures ? { count: { picture: p, n: x } } : { text: String(x) });
      return { key: a + '+' + b, ask: 'qAdd', show: [part(a), { sign: '+' }, part(b)], after: [numSound(sum)], options: numberOptions(sum, n, 1, k.max) };
    },
    take(k, s, n) {
      const a = rnd(2, k.max), b = rnd(1, a - 1), left = a - b;
      return { key: a + '-' + b, ask: 'qTake', after: [numSound(left)], options: numberOptions(left, n, 0, k.max),
        show: k.pictures ? [{ count: { picture: things(), n: a, gone: b } }] : [{ text: String(a) }, { sign: '−' }, { text: String(b) }] };
    },
    numberWord(k, s, n) {
      const c = rnd(0, 10);
      return { key: 'w' + c, ask: 'qNumberWord', show: [{ text: COUNT_WORDS.ta[c], script: 'ta' }], say: [numSound(c)], after: [numSound(c)], options: numberOptions(c, n, 0, 10) };
    },
    mix(k, s, n) {
      return MAKE_ONE(pick(SKILLS[s.id].filter((x) => x.level === k.level && x.make !== 'mix')), s, n);
    },
  };

  function caseOf(s, n, from, to, ask) {
    const it = pick(s.items.filter((i) => i.group === from)), items = s.items.filter((i) => i.group === to);
    const right = items.find((i) => i.letter.toLowerCase() === it.letter.toLowerCase());
    return { key: it.letter, ask, show: [{ text: it.letter }], say: [it.letterSound], after: [it.letterSound], options: letterOptions(items, right, n) };
  }
  // word o (or another word with the same picture) must not start with the letter
  const notFor = (pool, o, letter) => !pool.some((t) => name(t) === name(o) && U.letterIn(t.word, letter, true) === 'start');
  function groupWords(s) {
    const out = {};
    for (const id in D().groups) out[id] = wordsOf(s).filter((w) => list(D().groups[id].pictures).includes(name(w)));
    return out;
  }
  function compare(k, n, ask, best) {
    const nums = differentNumbers(k.level === 1 ? 2 : Math.min(n, 3), k.min, k.max, k.level === 1 ? 2 : 1), p = things(), r = best(...nums);
    return { key: nums.join(), ask, show: [], after: [numSound(r)], options: nums.map((x) => ({ count: { picture: p, n: x }, ok: x === r })) };
  }
  function extreme(k, n, ask, best) {
    const nums = differentNumbers(n, k.min, k.max, 1), r = best(...nums);
    return { key: nums.join(), ask, show: [], after: [numSound(r)], options: nums.map((x) => N(x, x === r)) };
  }

  function MAKE_ONE(skill, section, n) {
    const q = Object.assign({ kind: 'choose', say: [], after: [], make: skill.make }, MAKE[skill.make](skill, section, n));
    q.say = q.say.filter(Boolean); q.after = q.after.filter(Boolean);
    if (!q.fixed) q.options = U.shuffle(q.options);   // fixed: first, middle, last stay in that order
    if (q.kind === 'build') {   // not already in the right order
      for (let i = 0; i < 20 && q.options.map((o) => o.text).join('') === q.word.join(''); i++) q.options = U.shuffle(q.options);
    }
    return q;
  }

  window.Questions = { mixUp: (a, b) => mixUp(U.picName(a.picture), U.picName(b.picture)), make: MAKE_ONE, kinds: Object.keys(MAKE) };
})();
