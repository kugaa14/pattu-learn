// Practice: learner levels and short skills (data/skills.js), questions from js/questions.js.
//   Practice.list(host, section, level, hooks)   the skills of one section, one level at a time
//   Practice.start(host, section, skill, hooks)  one set of questions; returns { destroy } (the router calls it)
// It fits itself to the child: 3 right in a row = one more answer to choose from; a mistake = one less.
// A question that went wrong comes back once at the end. Stars = how many were right at the first try (never 0).
(function () {
  'use strict';
  const { el, bi } = U;
  const ph = (id, vars) => { const p = U.phrase(id, vars); return bi(p.ta, p.en); };
  const idOf = (s, k) => 'skill-' + s.id + '-' + k.id;   // where its stars are saved (Store progress)
  const skillsOf = (s, level) => (SKILLS[s.id] || []).filter((k) => !level || k.level === level);
  const starsOf = (s, k) => Store.peek(idOf(s, k)).stars || 0;
  const MASTERED = 2;   // stars that count as "can do it"

  // stars of a section (and level) for the child playing now, or for another child (parent area)
  function score(s, level, profileId) {
    const ks = skillsOf(s, level), all = profileId ? Store.state.progress[profileId] || {} : null;
    const got = ks.reduce((n, k) => n + (all ? (all[idOf(s, k)] || {}).stars || 0 : starsOf(s, k)), 0);
    return { got, max: ks.length * 3 };
  }
  // the skill to try next: the first one not mastered yet, from the child's level upwards
  function nextSkill(s) {
    return skillsOf(s).filter((k) => k.level >= Store.level()).sort((a, b) => a.level - b.level).find((k) => starsOf(s, k) < MASTERED) || null;
  }

  // ---------- the skills of a section
  function list(host, s, level, hooks) {
    const next = nextSkill(s);
    const now = level || (next ? next.level : LEVELS[LEVELS.length - 1].level);
    const tabs = LEVELS.map((L) => {
      const sc = score(s, L.level);
      return el('button.level-tab' + (L.level === now ? '.on' : ''), { 'aria-pressed': L.level === now ? 'true' : 'false', onclick: () => hooks.level(L.level) },
        el('span.level-icon', null, L.icon), bi(L.ta, L.en), el('span.level-stars', null, '★ ' + sc.got + '/' + sc.max));
    });
    const cards = skillsOf(s, now).map((k) => {
      const st = starsOf(s, k);
      return el('button.skill-card' + (k === next ? '.next' : '') + (st >= MASTERED ? '.done' : ''), { onclick: () => hooks.open(k) },
        k === next ? el('span.skill-next', null, ph('tryNext')) : null,
        el('span.skill-icon', null, k.icon),
        el('span.skill-title', null, bi(k.ta, k.en)),
        el('span.tile-stars', { 'aria-label': st + ' / 3' }, '★★★'.slice(0, st) + '☆☆☆'.slice(st)));
    });
    host.replaceChildren(el('div.section-screen', { style: { '--section': s.color } },
      U.topbar(bi(s.title.ta, s.title.en), hooks.exit, true),
      el('div.level-tabs', null, tabs),
      el('div.skills', null, cards)));
  }

  // ---------- drawing: things above the answers, and the answers
  const scriptOf = (t) => (/[஀-௿]/.test(t) ? 'ta' : 'en');
  const text = (t, cls) => el('span', { class: cls + ' script-' + scriptOf(t) }, t);
  function countBox(c, s) {   // n small pictures; gone = how many are crossed out
    return el('span.count-box' + (c.n > 4 ? '' : '.few'), null, Array.from({ length: c.n }, (_, i) =>
      el('span.count-pic' + (i >= c.n - (c.gone || 0) ? '.gone' : ''), null, U.picture(c.picture, '', s.color))));
  }
  function shown(x, s, again) {
    if (x.picture) return el('button.q-pic', { onclick: again, 'aria-label': 'Listen' }, U.picture(x.picture, x.label || '', s.color), x.label ? text(x.label, 'pic-label') : null);
    if (x.shadow) return el('span.q-pic.shadow', null, U.picture(x.shadow, '', '#333'));
    if (x.count) return countBox(x.count, s);
    if (x.sign) return el('span.q-sign', null, x.sign);
    if (x.riddle) return el('button', { class: 'q-riddle script-' + scriptOf(x.riddle), onclick: again }, '🔊 ', x.riddle);
    if (x.blanks) return el('span.q-blanks', null, x.blanks.map((b) => (b == null ? el('span.blank', null, '?') : text(b, 'cell'))));
    return el('button.q-text' + (U.graphemes(x.text).length > 2 ? '.long' : ''), { onclick: again }, x.speaker ? el('span.speaker', null, '🔊 ') : null, text(x.text, 't'));
  }
  function answer(o, s, showWords) {
    if (o.count) return el('button.choice.q-count', { 'aria-label': String(o.count.n) }, countBox(o.count, s));
    if (o.picture) return el('button.choice', { 'aria-label': o.word }, U.pictureAndWord(o.picture, o.word, s.color, o.label || showWords));
    return el('button.q-letter' + (U.graphemes(o.text).length > 2 ? '.word' : ''), null, text(o.text, 't'));
  }

  // ---------- one set of questions
  function start(host, s, skill, hooks) {
    const t = U.timers();
    const L = LEVELS.find((x) => x.level === skill.level);
    const lang = s.id === 'numbers' ? CONFIG.countLanguage || 'ta' : s.script === 'en' ? 'en' : 'ta';
    const total = L.questions;
    const seen = new Set(), again = [], history = [], results = [];   // results: right at the first try? for each question
    let n = L.choices[0], streak = 0, asked = 0, at = -1, over = false;
    // ‹ shows an earlier question again (only to practise); › goes on: a question not answered counts as "not yet"
    const dots = el('div.round-dots'), row = U.moveRow(dots, () => { t.clear(); at--; ask(history[at], true); }, () => {
      t.clear();
      if (at === results.length && at < total) { results.push(false); streak = 0; n = Math.max(L.choices[0], n - 1); }
      next();
    });
    const body = el('div.game-body.q-body'), unfit = U.keepFit(body);
    host.replaceChildren(el('div.game-screen', { style: { '--section': s.color } },
      U.topbar(bi(skill.ta, skill.en), hooks.exit, true),
      row, body));
    // letters and words are said in the section's language; numbers in CONFIG.countLanguage; instructions know their own
    const own = (p) => Object.assign({ lang }, p);
    const play = (sounds) => { Sound.stop(); return Sound.sayAll(sounds, { show: false }); };
    const drawDots = () => dots.replaceChildren(...Array.from({ length: total }, (_, i) =>
      el('span.dot' + (results[i] === true ? '.done' : results[i] === false ? '.later' : '') + (i === at ? '.now' : ''))));

    function next() {
      if (over) return;
      at++;
      if (at < history.length) ask(history[at], at < results.length);
      else if (asked < total) {
        let q;
        for (let i = 0; i < 20; i++) { q = Questions.make(skill, s, n); if (!seen.has(q.make + q.key)) break; }
        seen.add(q.make + q.key); asked++; history.push(q);
        ask(q, false);
      } else if (again.length) {
        at = total;
        const q = again.shift();
        ask(Object.assign({}, q, { options: q.fixed ? q.options : U.shuffle(q.options) }), true);
      } else finish();
    }

    function ask(q, repeat) {
      const original = q;
      // a question you must hear, on a phone that cannot say it: show it instead
      if (q.hear && !Sound.canSay(own(q.say[0]))) q = Object.assign({}, q, q.ifSilent, { hear: false });
      const p = U.phrase(q.ask), say = q.say.map(own), after = q.after.map(own);
      const repeatSound = () => play(say.length ? say : [p]);
      const tell = () => play([p].concat(say));
      let wrong = 0, left = q.options.filter((o) => o.ok).length, done = false, built = 0;
      const show = q.show.map((x) => shown(x, s, repeatSound));
      if (q.hear) show.push(el('button.q-hear', { 'aria-label': 'Listen again', onclick: repeatSound }, '🔊'));
      const slots = q.kind === 'build' ? el('div.q-blanks.slots', null, q.word.map(() => el('span.blank'))) : null;
      const fillBox = (box, txt) => { box.textContent = txt; box.className = 'cell filled script-' + scriptOf(txt); };
      const isRight = (o, b) => !b.disabled && (q.kind === 'build' ? o.text === q.word[built] : !!o.ok);

      const right = () => {
        done = true;
        if (!repeat) {
          results.push(!wrong);
          if (!wrong) { if (++streak % 3 === 0) n = Math.min(L.choices[1], n + 1); }
          else { streak = 0; n = Math.max(L.choices[0], n - 1); again.push(original); }
        }
        drawDots();
        Sound.fx.cheer();
        if (!slots) body.querySelectorAll('.q-blanks .blank').forEach((b) => fillBox(b, q.options.find((o) => o.ok).text));
        t.afterVoice(play(after.length ? after : [U.phrase(asked % 2 ? 'veryGood' : 'wonderful')]), CONFIG.games.pauseSeconds * 1000, next);
      };
      const miss = (b) => {
        wrong++;
        b.classList.remove('wobble'); void b.offsetWidth; b.classList.add('wobble');
        Sound.fx.soft();
        if (q.kind !== 'build') { b.disabled = true; b.classList.add('out'); }   // one less to choose from
        if (wrong >= 2) showWay();
      };
      const showWay = () => buttons.forEach((x, i) => x.classList.toggle('hint', isRight(q.options[i], x)));

      const buttons = q.options.map((o) => {
        const b = answer(o, s, L.words);
        b.addEventListener('click', () => {
          if (done || b.disabled) return;
          if (!isRight(o, b)) return miss(b);
          buttons.forEach((x) => x.classList.remove('hint'));
          if (q.kind === 'choose') { b.classList.add('right'); return right(); }
          b.disabled = true;
          Sound.fx.pop();
          if (q.kind === 'all') {
            b.classList.add('found');
            b.appendChild(el('span.found-tick', null, '✓'));
            if (left > 1) play((o.say ? [own(o.say)] : []).concat(U.phrase('moreLeft')));
          } else {
            b.classList.add('used');
            fillBox(slots.children[built++], o.text);
          }
          if (!--left) { done = true; t.after(450, right); }
        });
        return b;
      });
      const kind = q.options[0].count ? 'counts' : q.options[0].picture ? 'pics' : 'texts';
      const above = show.length || slots;
      body.replaceChildren(
        el('button.instruction.ask', { onclick: tell }, bi(p.ta, p.en)),
        el('div.q-main' + (above ? '' : '.only-answers'), null,
          above ? el('div.q-show', null, show, slots) : null,
          el('div.q-options.' + kind + '.k' + buttons.length, null, buttons)));
      row.canGo(at > 0 && at < total, true);
      drawDots();
      tell();
    }

    function finish() {
      over = true;
      const share = results.filter(Boolean).length / total, stars = share >= 0.8 ? 3 : share >= 0.6 ? 2 : 1;
      const id = idOf(s, skill);
      Store.countAttempt(id);
      Store.record(id, { stars, saveAs: 'stars' });
      if (stars >= MASTERED) Store.markDone(id);
      row.remove();
      const wrap = el('div.finish');
      celebrate(wrap, stars);
      wrap.appendChild(wrap.querySelector('.stars-big'));   // in the flow, above the words
      const p = U.phrase(stars === 3 ? 'wonderful' : 'veryGood'), nx = nextSkill(s), go = U.phrase('next');
      wrap.append(el('div.finish-praise', null, bi(p.ta, p.en)),
        el('div.finish-buttons', null,
          nx && nx !== skill ? el('button.btn-big.next', { onclick: () => hooks.open(nx) }, bi(go.ta, go.en), el('span.arrow', null, '➜')) : null,
          el('button.btn-big.secondary', { 'aria-label': 'Again', onclick: hooks.again }, '↻'),
          el('button.btn-big.secondary', { 'aria-label': 'Activities', onclick: hooks.exit }, '▦')));
      body.replaceChildren(wrap);
      play([p]);
    }

    row.canGo(false, false);
    drawDots();
    t.after(250, next);
    return { destroy() { over = true; t.clear(); Sound.stop(); unfit(); } };
  }

  window.Practice = { list, start, score, nextSkill };
})();
