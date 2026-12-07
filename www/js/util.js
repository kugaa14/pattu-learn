// Small helpers shared by every screen and activity.
(function () {
  'use strict';

  // el('div.card', { onclick: fn, style: '...' }, child, child...)
  function el(tag, attrs, ...kids) {
    const [name, ...classes] = tag.split('.');
    const node = document.createElement(name || 'div');
    if (classes.length) node.className = classes.join(' ');
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
        else if (k === 'html') node.innerHTML = v;
        else node.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      node.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
    }
    return node;
  }

  // Fill {n}, {letter}... in a phrase string.
  function fill(text, vars) {
    return String(text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
  }

  // English lessons are in English only (labels, hints and spoken instructions): setOnly('en').
  // setOnly(null) = the usual Tamil + English. The router sets it for every screen.
  let only = null;
  function setOnly(lang) {
    only = lang || null;
    document.documentElement.classList.toggle('only-en', only === 'en');
  }

  // A phrase from phrases.js with its placeholders filled: { ta, en, audio }.
  // English only: both lines are the English words, said in English (recording en/<audio>).
  function phrase(id, vars) {
    const p = window.PHRASES[id];
    if (!p) { console.warn('Missing phrase', id); return { ta: id, en: id, audio: null }; }
    if (only === 'en') {
      const en = fill(p.en, vars);
      return { ta: en, en, audio: p.audio ? 'en/' + fill(p.audio, vars) : null, lang: 'en' };
    }
    return { ta: fill(p.ta, vars), en: fill(p.en, vars), audio: p.audio ? fill(p.audio, vars) : null };
  }

  // Two-line label: Tamil big, English small (English only: just the English, big).
  function bi(ta, en, cls) {
    if (only === 'en') return el('span.bi' + (cls ? '.' + cls : ''), null, el('span.ta', null, en || ta));
    return el('span.bi' + (cls ? '.' + cls : ''), null, el('span.ta', null, ta), en ? el('span.en', null, en) : null);
  }

  // Split text into letters as a reader sees them (Tamil consonant + vowel sign = one letter).
  function graphemes(text) {
    if (window.Intl && Intl.Segmenter) {
      return Array.from(new Intl.Segmenter('ta', { granularity: 'grapheme' }).segment(text), (s) => s.segment);
    }
    // Fallback for old WebViews: attach Tamil vowel signs / pulli (U+0BBE–U+0BCD, U+0BD7) to the letter before.
    const out = [];
    for (const ch of text) {
      if (/[ா-்ௗ]/.test(ch) && out.length) out[out.length - 1] += ch;
      else out.push(ch);
    }
    return out;
  }

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Short text bubble at the bottom (used for hints, and when a recording is missing in the app).
  let toastTimer = 0;
  function toast(ta, en, ms) {
    let box = document.getElementById('toast');
    if (!box) { box = el('div', { id: 'toast', role: 'status' }); document.body.appendChild(box); }
    box.replaceChildren(bi(ta, en));
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.remove('show'), ms || 2600);
  }

  function hideToast() {
    const box = document.getElementById('toast');
    if (box) box.classList.remove('show');
  }

  // Picture for an item: the SVG file, or a coloured placeholder card with the word.
  function picture(file, word, color) {
    if (file) return el('img.pic', { src: 'images/pictures/' + file, alt: word || '', draggable: 'false' });
    return el('div.pic.placeholder', { style: { background: color || '#ddd' } }, el('span', null, word || '?'));
  }

  // Run fn after ms, but let the caller cancel all pending timers at once (activities' stop()).
  function timers() {
    const ids = new Set();
    return {
      after(ms, fn) { const id = setTimeout(() => { ids.delete(id); fn(); }, ms); ids.add(id); return id; },
      clear() { ids.forEach(clearTimeout); ids.clear(); },
    };
  }

  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  window.U = { el, fill, phrase, bi, setOnly, graphemes, shuffle, reducedMotion, toast, hideToast, picture, timers, isNative };
})();
