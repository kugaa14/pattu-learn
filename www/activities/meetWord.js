// Step 3 - Meet the word: big picture, the word below with its letter in colour (the first letter,
// or every written letter that has it: ங in சிங்கம்).
// Touching the picture says "அ... அம்மா".
registerActivity('meetWord', (function () {
  let t = null;
  return {
    skip(item) { return !item.word; },
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('tapPicture');
      const gs = U.graphemes(item.word);
      let spots = U.letterSpots(item.word, item.letter);
      if (!spots.some(Boolean)) spots = gs.map((g, i) => i === 0);
      let told = false;
      const listen = async () => {
        card.classList.remove('bounce'); void card.offsetWidth; card.classList.add('bounce');
        await Sound.sayAll([item.letterSound, item.wordSound], { lang: item.lang, show: false });
        if (!told) { told = true; done({}); }
      };
      const card = U.el('button.word-card', { onclick: listen, 'aria-label': item.word },
        U.picture(item.picture, item.word, item.color));
      const word = U.el('div.word-text', { class: 'word-text script-' + item.script },
        gs.map((g, i) => (spots[i] ? U.el('span.first', { style: { color: item.color } }, g) : U.el('span.rest', null, g))));
      screen.append(U.el('div.instruction', null, U.bi(p.ta, p.en)), U.el('div.meet', null, card, word));
      t.after(400, () => Sound.say(p, { show: false }));
    },
    stop() { if (t) t.clear(); },
  };
})());
