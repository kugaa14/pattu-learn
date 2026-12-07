// Step 4 - Trace the word, letter by letter, left to right, on one wide slate.
// Phase 1: every letter is free-traced. (Phase 3: the first letter uses stroke order.)
registerActivity('traceWord', (function () {
  let slate = null, t = null;
  return {
    skip(item) { return !item.word || item.section.id === 'numbers'; },
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('traceWord');
      screen.appendChild(U.el('div.instruction', null, U.bi(p.ta, p.en)));
      const area = U.el('div.slate-area.wide');
      screen.appendChild(area);
      Sound.say(p, { show: false });
      const letters = U.graphemes(item.word).filter((g) => /[\p{L}\p{N}]/u.test(g));
      slate = new Trace.Slate(area, {
        color: item.color,
        onDone(result) {
          done({ stars: result.stars, saveAs: 'wordStars' });
          t.after(900, () => Sound.say(item.wordSound, { lang: item.lang }));
        },
      });
      slate.setTargets(letters.map((g) => new Trace.FreeTarget(g, item.script)), Trace.layoutRow);
    },
    stop() { if (t) t.clear(); if (slate) slate.destroy(); slate = null; },
  };
})());
