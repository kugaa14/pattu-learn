// Step 1 - Watch: an animated dot shows the strokes in order, with numbered start dots.
// The child hears the letter. Touching the slate plays the demonstration again.
registerActivity('watch', (function () {
  let t = null, slate = null;
  return {
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('watch');
      const area = U.el('div.slate-area');
      screen.append(U.el('div.instruction', null, U.bi(p.ta, p.en)), area);
      let finished = false;
      if (!Trace.hasStrokes(item.letter)) {   // no stroke data yet: just show the letter
        area.appendChild(U.el('div.watch-letter', { style: { color: item.color } }, U.el('span', { class: 'glyph script-' + item.script }, item.letter)));
        t.after(300, async () => { await Sound.say(item.letterSound, { lang: item.lang, show: false }); t.after(600, () => done({})); });
        return;
      }
      slate = new Trace.Slate(area, { color: item.color, demo: true });
      slate.setTargets([new Trace.StrokeTarget(item.letter, item.script)], Trace.layoutLetter);
      const play = () => slate.playDemo(async () => {
        await Sound.say(item.letterSound, { lang: item.lang, show: false });
        if (!finished) { finished = true; t.after(400, () => done({})); }
      });
      area.addEventListener('click', () => { if (finished) play(); });
      t.after(300, async () => { await Sound.say(p, { show: false }); play(); });
    },
    stop() { if (t) t.clear(); if (slate) slate.destroy(); slate = null; },
  };
})());
