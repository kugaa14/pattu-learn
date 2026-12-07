// Step 4 - Trace the word on one wide slate, left to right.
// Only letters the child has learned are traced (this letter, and letters finished earlier in
// the same section). The other letters are shown in grey and skipped.
registerActivity('traceWord', (function () {
  let slate = null, t = null;
  const letters = (item) => U.graphemes(item.word || '').filter((g) => /[\p{L}\p{N}\p{M}]/u.test(g));
  function learned(item) {
    const set = new Set([item.letter]);
    for (const o of item.section.items) if (Store.peek(o.id).done) set.add(o.letter);
    return set;
  }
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
      const area = U.el('div.slate-area.wide');
      screen.appendChild(area);
      Sound.say(p, { show: false });
      const known = learned(item);
      slate = new Trace.Slate(area, {
        color: item.color,
        onDone(result) {
          done({ stars: result.stars, saveAs: 'wordStars', match: result.match });
          t.after(900, () => Sound.say(item.wordSound, { lang: item.lang, show: false }));
        },
      });
      // Tamil words are drawn as whole letters (e.g. ம் with its dot, மா); English letter by letter.
      slate.setTargets(letters(item).map((g) => Trace.targetFor(g, item.script, known.has(g) && Trace.hasStrokes(g))), Trace.layoutRow);
    },
    stop() { if (t) t.clear(); if (slate) slate.destroy(); slate = null; },
  };
})());
