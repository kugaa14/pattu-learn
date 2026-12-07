// Numbers - Count objects: touch each picture, the voice counts 1, 2, 3...
registerActivity('countObjects', (function () {
  let t = null;
  return {
    skip(item) { return item.count == null; },
    start(screen, item, options, done) {
      t = U.timers();
      const lang = CONFIG.countLanguage || 'ta';
      const n = item.count;
      const words = window.COUNT_WORDS;
      const sayNumber = (k) => Sound.say({ ta: words.ta[k], en: words.en[k], audio: 'numbers/count-' + k }, { lang, show: false });
      const p = U.phrase(n === 0 ? 'zeroNothing' : 'countTap');
      const big = U.el('div.count-number', { style: { color: item.color } }, '');
      const field = U.el('div.count-field');
      screen.append(U.el('div.instruction', null, U.bi(p.ta, p.en)), big, field);
      if (n === 0) {
        field.appendChild(U.el('div.empty-plate'));
        big.textContent = '0';
        t.after(300, async () => { await Sound.say(p, { show: false }); await sayNumber(0); t.after(600, () => done({})); });
        return;
      }
      let counted = 0;
      for (let i = 0; i < n; i++) {
        const b = U.el('button.count-item', { 'aria-label': String(i + 1) }, U.picture(item.object, '', item.color));
        b.addEventListener('click', () => {
          if (b.classList.contains('counted')) return;
          counted++;
          b.classList.add('counted');
          b.appendChild(U.el('span.badge', null, String(counted)));
          big.textContent = String(counted);
          Sound.fx.pop();
          sayNumber(counted);
          if (counted === n) t.after(900, async () => { await sayNumber(n); done({}); });
        });
        field.appendChild(b);
      }
      t.after(300, () => Sound.say(p, { show: false }));
    },
    stop() { if (t) t.clear(); },
  };
})());
