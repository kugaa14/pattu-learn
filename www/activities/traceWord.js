// Step 4 - Trace the word.
// Only letters the child has learned are traced (this letter, and letters finished earlier in the same
// section). The other letters are shown in grey and skipped.
//
// Two layouts:
//   wide screen (landscape, tablet): the whole word on one slate, traced left to right.
//   narrow screen (phone held upright): the whole word would be tiny, so the word is shown small in a strip
//     at the top (the current letter marked) and each learned letter is traced big, one after another.
registerActivity('traceWord', (function () {
  let slate = null, t = null;
  const letters = (item) => U.graphemes(item.word || '').filter((g) => /[\p{L}\p{N}\p{M}]/u.test(g));
  function learned(item) {
    const set = new Set([item.letter]);
    for (const o of item.section.items) if (Store.peek(o.id).done) set.add(o.letter);
    return set;
  }
  const narrow = (el) => { const r = el.getBoundingClientRect(); return r.width < r.height * 1.15; };

  return {
    skip(item) {
      if (item.section.id === 'numbers' || letters(item).length < 2) return true;
      const known = learned(item);
      return !letters(item).some((g) => known.has(g) && Trace.hasStrokes(g));   // nothing to trace yet
    },
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('traceWord');
      screen.appendChild(U.el('div.instruction', null, U.bi(p.ta, p.en)));
      const known = learned(item);
      const gs = letters(item);
      const traced = gs.map((g) => known.has(g) && Trace.hasStrokes(g));
      Sound.say(p, { show: false });
      const finish = (result) => {
        done({ stars: result.stars, saveAs: 'wordStars', match: result.match });
        t.after(900, () => Sound.say(item.wordSound, { lang: item.lang, show: false }));
      };

      const area = U.el('div.slate-area.wide');
      screen.appendChild(area);
      if (!narrow(area)) {
        // Tamil words are drawn as whole letters (e.g. ம் with its dot, மா); English letter by letter.
        slate = new Trace.Slate(area, { color: item.color, onDone: finish });
        slate.setTargets(gs.map((g, i) => Trace.targetFor(g, item.script, traced[i])), Trace.layoutRow);
        return;
      }

      // narrow screen: the word strip, then one big letter at a time
      const strip = U.el('div.word-strip', { class: 'word-strip script-' + item.script });
      const cells = gs.map((g, i) => U.el('span', { class: traced[i] ? 'todo' : 'skip' }, g));
      strip.append(...cells);
      screen.insertBefore(strip, area);
      const order = gs.map((g, i) => i).filter((i) => traced[i]);
      const results = [];
      const next = (n) => {
        if (slate) { slate.destroy(); slate = null; }
        cells.forEach((c, i) => c.classList.toggle('now', i === order[n]));
        if (n >= order.length) {
          const stars = Math.min(...results.map((r) => r.stars));
          const ms = results.map((r) => r.match).filter((m) => m != null);
          finish({ stars, match: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : null });
          return;
        }
        const i = order[n];
        cells[i].style.color = item.color;
        slate = new Trace.Slate(area, {
          color: item.color,
          onDone(result) {
            results.push(result);
            cells[i].classList.remove('todo'); cells[i].classList.add('done');
            t.after(n + 1 < order.length ? 700 : 0, () => next(n + 1));
          },
        });
        slate.setTargets([Trace.targetFor(gs[i], item.script, true)], Trace.layoutLetter);
      };
      next(0);
    },
    stop() { if (t) t.clear(); if (slate) slate.destroy(); slate = null; },
  };
})());
