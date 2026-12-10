// Step 5 - Find the picture that starts with the letter (3 rounds by default); for a letter that is only
// inside its word (ங in சிங்கம்): the picture that has the letter.
// Right answer: bounce and cheer. Wrong answer: a gentle wobble, no penalty.
// Options: { rounds: 3, choices: 3 }
registerActivity('findPicture', (function () {
  let t = null;
  // wrong pictures: words without the letter anywhere (A and a are the same letter: Apple / apple)
  function wrongChoices(item, n) {
    const others = item.section.items.filter((o) => o !== item && o.word && !o.like && o.picture !== item.picture && !U.letterIn(o.word, item.letter, true));
    const chosen = (item.game || []).map((k) => others.find((o) => o.key === k)).filter(Boolean);
    // pictures first (a word still waiting for its picture is a coloured card with the word)
    const rest = U.shuffle(others.filter((o) => !chosen.includes(o))).sort((x, y) => !U.pictureSrc(x.picture) - !U.pictureSrc(y.picture));
    return chosen.concat(rest).slice(0, n);
  }
  return {
    skip(item) { return !item.word || item.section.items.length < 3; },
    start(screen, item, options, done) {
      t = U.timers();
      const rounds = options.rounds || CONFIG.games.findPictureRounds;
      const nChoices = options.choices || CONFIG.games.findPictureChoices;
      const has = U.letterIn(item.word, item.letter, true) === 'has';
      const p = U.phrase(has ? 'findPictureHas' : 'findPicture', { letter: item.letter, key: item.soundKey || item.key, section: item.section.id });
      const ask = U.el('button.instruction.ask', { onclick: () => Sound.say(p, { show: false }) }, U.bi(p.ta, p.en));
      const roundDots = U.el('div.round-dots');
      const grid = U.el('div.choices');
      screen.append(ask, roundDots, grid);   // round dots at the top: the Next button covers the bottom
      let round = 0;
      const play = () => {
        roundDots.replaceChildren(...Array.from({ length: rounds }, (_, i) => U.el('span.dot' + (i < round ? '.done' : i === round ? '.now' : ''))));
        const opts = U.shuffle([item].concat(wrongChoices(item, nChoices - 1)));
        let locked = false;
        grid.replaceChildren(...opts.map((o) => {
          const b = U.el('button.choice', { 'aria-label': o.word }, U.pictureAndWord(o.picture, o.word, o.color, U.levelNow().words));
          b.addEventListener('click', () => {
            if (locked) return;
            if (o === item) {
              locked = true;
              b.classList.add('right');
              Sound.fx.cheer();
              const said = Sound.say(round % 2 ? U.phrase('wonderful') : U.phrase('veryGood'), { show: false });
              round++;
              if (round >= rounds) t.afterVoice(said, 900, () => done({}));
              else t.afterVoice(said, CONFIG.games.pauseSeconds * 1000, play);
            } else {
              b.classList.remove('wobble'); void b.offsetWidth; b.classList.add('wobble');
              Sound.fx.soft();
            }
          });
          return b;
        }));
        Sound.say(p, { show: false });   // the words are already on screen
      };
      t.after(300, play);
    },
    stop() { if (t) t.clear(); },
  };
})());
