// Step 3 - Meet the word: big picture, the word below with its first letter in colour.
// Touching the picture says "அ... அம்மா".
registerActivity('meetWord', (function () {
  let t = null;
  return {
    skip(item) { return !item.word; },
    start(screen, item, options, done) {
      t = U.timers();
      const p = U.phrase('tapPicture');
      const first = item.highlight || (item.word.startsWith(item.letter) ? item.letter : U.graphemes(item.word)[0]);
      const rest = item.word.slice(first.length);
      let told = false;
      const listen = async () => {
        card.classList.remove('bounce'); void card.offsetWidth; card.classList.add('bounce');
        await Sound.sayAll([item.letterSound, item.wordSound], { lang: item.lang, show: false });
        if (!told) { told = true; done({}); }
      };
      const card = U.el('button.word-card', { onclick: listen, 'aria-label': item.word },
        U.picture(item.picture, item.word, item.color));
      const word = U.el('div.word-text', { class: 'word-text script-' + item.script },
        U.el('span.first', { style: { color: item.color } }, first), U.el('span.rest', null, rest));
      screen.append(U.el('div.instruction', null, U.bi(p.ta, p.en)), U.el('div.meet', null, card, word));
      t.after(400, () => Sound.say(p, { show: false }));
    },
    stop() { if (t) t.clear(); },
  };
})());
