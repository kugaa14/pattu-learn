// Sound: your recordings first; if a recording is missing, Chrome's speech voice;
// inside the Android app (no speech voice) the text is shown instead.
// Chimes and pops are made in code with the Web Audio API (no files).
(function () {
  'use strict';
  const missing = new Set();   // recordings we already know are missing
  let current = null;          // the <audio> playing now
  let gen = 0;                 // bumps on stop() so queued speech is dropped

  const soundOn = () => !window.Store || Store.state.settings.sound !== false;

  function playClip(path) {
    return new Promise((resolve) => {
      if (!path || missing.has(path)) return resolve(false);
      // audio/recorded.js lists the recordings that exist (made by: npm run checklist)
      if (window.RECORDED && !window.RECORDED.includes(path)) return resolve(false);
      const a = new Audio('audio/' + path + '.mp3');
      current = a;
      let settled = false;
      const end = (ok) => { if (!settled) { settled = true; resolve(ok); } };
      a.addEventListener('ended', () => end(true));
      a.addEventListener('pause', () => end(true));   // halted by stop()
      a.addEventListener('error', () => { missing.add(path); end(false); });
      a.play().catch(() => { end(false); });
    });
  }

  function voiceFor(lang) {
    if (!('speechSynthesis' in window)) return null;
    return speechSynthesis.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
  }

  function speakText(text, lang) {
    return new Promise((resolve) => {
      const voice = !U.isNative() && voiceFor(lang);
      if (!voice) return resolve(false);
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice; u.lang = voice.lang; u.rate = 0.85;
      u.onend = () => resolve(true);
      u.onerror = () => resolve(false);
      speechSynthesis.speak(u);
      setTimeout(() => resolve(true), 6000);   // never wait forever
    });
  }

  // say({ ta, en, audio, lang }, { lang: 'ta' | 'en', show: true }); lang: the option, else the phrase's own, else Tamil
  // Resolves when finished. Shows the words as text if nothing could be heard.
  async function say(p, opts) {
    opts = opts || {};
    const my = gen;
    halt();
    if (!soundOn()) { if (opts.show !== false) U.toast(p.ta, p.en); return; }
    const lang = opts.lang || p.lang || 'ta';
    if (await playClip(p.audio)) return;
    if (my !== gen) return;
    const heard = await speakText(lang === 'en' ? p.en : p.ta, lang);
    if (!heard && opts.show !== false && my === gen) U.toast(p.ta, p.en);
  }

  // Can this be heard here (a recording, or Chrome's voice for its language)? Practice shows the question if not.
  function canSay(p) {
    if (!soundOn() || !p) return false;
    if (p.audio && !missing.has(p.audio) && window.RECORDED && window.RECORDED.includes(p.audio)) return true;
    return !U.isNative() && !!voiceFor(p.lang || 'ta');
  }

  // Play a list of things one after another, e.g. letter then word.
  async function sayAll(list, opts) {
    const my = gen;
    for (const p of list) {
      if (my !== gen) return;
      await say(p, opts);
    }
  }

  // stop() cancels everything queued; halt() only silences what is playing now.
  function stop() { gen++; halt(); }
  function halt() {
    if (current) { try { current.pause(); } catch (e) { /* ignore */ } current = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  // ---- effects (Web Audio)
  let ctx = null;
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, vol) {
    const c = ac(); if (!c || !soundOn()) return;
    const t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  }
  const fx = {
    pop()    { tone(660, 0, 0.12, 'sine', 0.25); tone(990, 0.05, 0.1, 'sine', 0.15); },
    chime()  { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.5, 'triangle', 0.18)); },
    cheer()  { [784, 988, 1175].forEach((f, i) => tone(f, i * 0.08, 0.3, 'sine', 0.2)); },
    soft()   { tone(220, 0, 0.25, 'sine', 0.12); },   // gentle "not quite"
    tick()   { tone(880, 0, 0.06, 'square', 0.05); },
  };

  // Chrome loads its voice list late; ask early.
  if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }

  window.Sound = { say, sayAll, canSay, stop, playClip, fx, unlock: ac };
})();
