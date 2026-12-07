// Step 2 - Trace the letter.
// Phase 1: free tracing (colour in the letter). Phase 2 adds stroke order and direction.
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
          done({ stars: result.stars, saveAs: 'stars' });
          t.after(900, () => Sound.say(item.letterSound, { lang: item.lang }));
        },
      });
      slate.setTargets([new Trace.FreeTarget(item.letter, item.script)], Trace.layoutRow);
    },
    stop() { if (t) t.clear(); if (slate) slate.destroy(); slate = null; },
  };
})());
