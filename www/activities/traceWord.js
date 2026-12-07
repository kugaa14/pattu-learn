// Step 4 - Trace the word.
// Only letters the child has learned are traced (this letter, and letters finished earlier in the same
// section). The other letters are shown in grey and skipped.
//
// The word is shown in a strip at the top (the current letter boxed, finished letters coloured, letters not
// learned yet grey) and each learned letter is traced big below, one after another, left to right.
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
      const known = learned(item);
      const gs = letters(item);
      const traced = gs.map((g) => known.has(g) && Trace.hasStrokes(g));
      Sound.say(p, { show: false });
      const finish = (result) => {
        done({ stars: result.stars, saveAs: 'wordStars', match: result.match });
        t.after(900, () => Sound.say(item.wordSound, { lang: item.lang, show: false }));
      };

      // Tamil words are split into whole letters (e.g. ம் with its dot, மா); English letter by letter.
      // one box: the word at the top, the big letter to trace below it
      const box = U.el('div.word-box');
      const area = U.el('div.slate-area');
      box.appendChild(area);
      screen.appendChild(box);
      const strip = U.el('div.word-strip', { class: 'word-strip script-' + item.script });
      const cells = gs.map((g, i) => U.el('span', { class: traced[i] ? 'todo' : 'skip' }, g));
      // the strip keeps the gaps of a two-word name ("Ice cream"); only letters get a cell to trace
      let k = 0;
      for (const g of U.graphemes(item.word || '')) {
        if (/[\p{L}\p{N}\p{M}]/u.test(g)) strip.append(cells[k++]);
        else strip.append(U.el('span.gap', null, ' '));
      }
      box.insertBefore(strip, area);
      const order = gs.map((g, i) => i).filter((i) => traced[i]);
      const results = [];
      const next = (n) => {
        if (slate) { slate.destroy(); slate = null; }
        cells.forEach((c, i) => c.classList.toggle('now', i === order[n]));
        if (n >= order.length) {
          // finished: the whole word big in the box (the traced letters in colour), never an empty box
          const all = U.graphemes(item.word || '');
          const big = U.el('div.word-done', { class: 'word-done script-' + item.script }, all.map((g) => {
            const k = gs.indexOf(g);
            return U.el('span', { style: { color: traced[k] ? item.color : null } }, g === ' ' ? ' ' : g);
          }));
          strip.style.visibility = 'hidden';
          area.replaceChildren(big);
          const fit = () => {   // as big as the box allows
            const w = area.clientWidth, h = area.clientHeight;
            big.style.fontSize = Math.max(40, Math.min(h * 0.62, (w * 0.92) / (all.length * 0.62))) + 'px';
          };
          fit();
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
