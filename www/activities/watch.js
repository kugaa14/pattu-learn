// Step 1 - Watch: the letter appears and the child hears it.
// (Phase 2 adds the animated stroke demonstration with numbered start badges.)
registerActivity('watch', (function () {
  let t = null;
  return {
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('watch');
      const big = U.el('div.watch-letter', { style: { color: item.color }, onclick: () => Sound.say(item.letterSound, { lang: item.lang }) },
        U.el('span', { class: 'glyph script-' + item.script }, item.letter));
      screen.append(U.el('div.instruction', null, U.bi(p.ta, p.en)), big);
      t.after(300, async () => {
        await Sound.say(p, { show: false });
        await Sound.say(item.letterSound, { lang: item.lang });
        t.after(700, () => done({}));
      });
    },
    stop() { if (t) t.clear(); },
  };
})());
