// App start-up and screens: home -> section (letter grid) -> lesson (player).
// Screens are chosen by the address hash, so Android's back button works:
//   #/home    #/s/tamil    #/l/tamil/a
(function () {
  'use strict';
  const { el, bi } = U;
  const root = () => document.getElementById('app');
  let player = null;

  // Give every item what the screens and activities need (id, colour, sounds...).
  function prepareContent() {
    const sections = CONTENT.sections.filter((s) => CONFIG.sections[s.id] && CONFIG.sections[s.id].on !== false);
    for (const s of sections) {
      s.color = CONFIG.sections[s.id].color;
      for (const it of s.items) {
        it.id = s.id + '-' + it.key;
        it.section = s;
        it.color = s.color;
        it.script = s.script;
        if (s.id === 'numbers') {
          it.lang = CONFIG.countLanguage || 'ta';
          const n = Number(it.letter);
          it.letterSound = { ta: COUNT_WORDS.ta[n], en: COUNT_WORDS.en[n], audio: 'numbers/' + it.key };
        } else {
          it.lang = s.script === 'en' ? 'en' : 'ta';
          it.letterSound = { ta: it.letter, en: it.letter, audio: s.id + '/' + it.key };
        }
        it.wordSound = { ta: it.word, en: it.word, audio: s.id + '/word-' + it.key };
      }
    }
    return sections;
  }
  let SECTIONS = [];
  const findSection = (id) => SECTIONS.find((s) => s.id === id);

  function starsOf(section) {
    let got = 0;
    for (const it of section.items) got += Store.peek(it.id).stars || 0;
    return { got, max: section.items.length * 3 };
  }

  // ---------- screens
  function home() {
    const sections = SECTIONS.map((s) => {
      const st = starsOf(s);
      const sample = s.items.slice(0, 3).map((i) => i.letter).join(' ');
      return el('button.section-card', { style: { background: s.color }, onclick: () => go('#/s/' + s.id) },
        el('span.sample', { class: 'sample script-' + s.script }, sample),
        bi(s.title.ta, s.title.en),
        el('span.stars-count', null, '★ ' + st.got + ' / ' + st.max));
    });
    root().replaceChildren(el('div.home', null,
      el('h1.app-title', null, CONFIG.APP_NAME),
      el('div.sections', null, sections)));
  }

  function sectionScreen(id) {
    const s = findSection(id);
    if (!s) return go('#/home');
    const p = U.phrase('chooseLetter');
    const groups = s.groups.map((g) => el('div.group', null,
      el('h2.group-title', null, bi(g.title.ta, g.title.en)),
      el('div.grid', null, s.items.filter((it) => it.group === g.id).map((it) => {
        const pr = Store.peek(it.id);
        return el('button.tile' + (pr.done ? '.done' : ''), { style: { '--section': s.color }, onclick: () => go('#/l/' + s.id + '/' + it.key) },
          el('span', { class: 'tile-letter script-' + s.script }, it.letter),
          el('span.tile-stars', null, '★★★'.slice(0, pr.stars) + '☆☆☆'.slice(pr.stars)),
          pr.done ? el('span.tick', null, '✓') : null);
      }))));
    root().replaceChildren(el('div.section-screen', { style: { '--section': s.color } },
      el('div.topbar', null,
        el('button.btn-icon', { 'aria-label': 'Back', onclick: () => go('#/home') }, '⌂'),
        el('h1', null, bi(s.title.ta, s.title.en))),
      el('div.hint', null, bi(p.ta, p.en)),
      groups));
  }

  function lesson(sectionId, key) {
    const s = findSection(sectionId);
    const item = s && s.items.find((it) => it.key === key);
    if (!item) return go('#/home');
    const host = el('div');
    root().replaceChildren(host);
    const idx = s.items.indexOf(item);
    const nextItem = s.items[idx + 1];
    player = new Player(host, item, {
      exit: () => go('#/s/' + s.id),
      next: nextItem ? () => go('#/l/' + s.id + '/' + nextItem.key) : null,
    });
  }

  // ---------- router
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function route() {
    if (player) { player.destroy(); player = null; }
    Sound.stop();
    const parts = (location.hash || '#/home').slice(2).split('/');
    if (parts[0] === 's') sectionScreen(parts[1]);
    else if (parts[0] === 'l') lesson(parts[1], decodeURIComponent(parts[2] || ''));
    else home();
    window.scrollTo(0, 0);
  }

  async function boot() {
    document.title = CONFIG.APP_NAME;
    document.documentElement.style.setProperty('--bg', CONFIG.colors.background);
    document.documentElement.style.setProperty('--ink', CONFIG.colors.ink);
    // Wait for the bundled fonts, so letters are measured with the right shapes.
    try {
      await Promise.all([
        document.fonts.load('700 100px "Noto Sans Tamil"', 'அ'),
        document.fonts.load('700 100px "Andika"', 'A'),
        document.fonts.load('600 40px "Baloo Thambi 2"', 'அ'),
      ]);
    } catch (e) { console.warn('Font loading', e); }
    await Store.load();
    SECTIONS = prepareContent();
    document.addEventListener('pointerdown', () => Sound.unlock(), { once: true });
    window.addEventListener('hashchange', route);
    route();
  }

  window.App = { go, boot, get sections() { return SECTIONS; } };
  document.addEventListener('DOMContentLoaded', boot);
})();
