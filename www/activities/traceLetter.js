// Step 2 - Trace the letter with stroke order and direction (stroke-core.js does the checking).
// The start point blinks, an arrow shows the way, wrong starts get a gentle hint.
registerActivity('traceLetter', (function () {
  let slate = null, t = null;
  return {
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('traceLetter');
      screen.appendChild(U.el('div.instruction', null, U.bi(p.ta, p.en)));
      const area = U.el('div.slate-area');
      screen.appendChild(area);
      Sound.say(p, { show: false });
      slate = new Trace.Slate(area, {
        color: item.color,
        onDone(result) {
          done({ stars: result.stars, saveAs: 'stars', match: result.match });
          t.after(900, () => Sound.say(item.letterSound, { lang: item.lang, show: false }));
        },
      });
      slate.setTargets([Trace.targetFor(item.letter, item.script, true)], Trace.layoutLetter);
    },
    stop() { if (t) t.clear(); if (slate) slate.destroy(); slate = null; },
  };
})());
