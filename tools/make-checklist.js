// Writes audio-recording-checklist.csv (every sound file the app can play)
// and www/audio/recorded.js (which of them are recorded already).
//   node tools/make-checklist.js
// Columns: file, Tamil, English, type, recorded (yes/no: is the file already in www/audio?)
const fs = require('fs');
const path = require('path');
const W = require('./load-data')();
const AUDIO = path.join(__dirname, '..', 'www', 'audio');
const rows = [];
// same as U.letterIn(word, letter, true) in www/js/util.js for a letter's own word: 'start', 'has' or null
const letterIn = (word, letter) => {
  const w = String(word).toLowerCase(), l = String(letter).toLowerCase();
  if (w.startsWith(l)) return 'start';
  return !/[a-z0-9]/.test(l) && w.includes(l) ? 'has' : null;
};
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
const add = (file, ta, en, type) => {
  if (!file || rows.some((r) => r[0] === file)) return;
  rows.push([file + '.mp3', ta, en, type, fs.existsSync(path.join(AUDIO, file + '.mp3')) ? 'yes' : 'no']);
};

for (const s of W.CONTENT.sections) {
  if (W.CONFIG.sections[s.id] && W.CONFIG.sections[s.id].on === false) continue;
  for (const it of s.items) {
    if (it.like) continue;   // a small letter uses the recordings of its capital
    if (s.id === 'numbers') add('numbers/' + it.key, W.COUNT_WORDS.ta[+it.letter], W.COUNT_WORDS.en[+it.letter], 'number');
    else add(s.id + '/' + it.key, it.letter, it.letter, 'letter');
    if (it.word && s.id !== 'numbers') add(s.id + '/word-' + it.key, it.word, it.en || it.word, 'word');
    (it.more || []).forEach((w, i) => add(s.id + '/word-' + it.key + '-' + (i + 2), w.word, w.en || w.word, 'word (Play)'));
  }
}
// Practice riddles (data/skills.js)
for (const [sec, list] of Object.entries(W.SKILL_DATA.riddles)) {
  for (const [pic, text] of Object.entries(list)) add(sec + '/riddle-' + pic, sec === 'english' ? '' : text, sec === 'english' ? text : pic, 'riddle');
}
// Phrases in Tamil, and (file en/...) in English for the English section, which is English only.
// addP(file, ta, en, type, tamil, english): tamil/english = which recordings are needed
const addP = (file, ta, en, type, tamil, english) => {
  if (tamil) add(file, ta, en, type);
  if (english) add('en/' + file, '', en, 'english ' + type);
};
const enOn = W.CONTENT.sections.some((s) => s.onlyEnglish && !(W.CONFIG.sections[s.id] && W.CONFIG.sections[s.id].on === false));
for (const [id, p] of Object.entries(W.PHRASES)) {
  if (!p.audio) continue;
  const type = p.instruction ? 'instruction' : 'phrase';
  if (p.per === 'n') for (const n of p.list) addP(fill(p.audio, { n }), fill(p.ta, { n }), fill(p.en, { n }), 'instruction', true, enOn);
  else if (p.per === 'item') {
    for (const s of W.CONTENT.sections) for (const it of s.items) {
      if (!it.word || it.like || s.id === 'numbers') continue;
      if (p.when && p.when !== (letterIn(it.word, it.letter) || 'start')) continue;
      const v = { letter: it.letter, key: it.key, section: s.id };
      addP(fill(p.audio, v), fill(p.ta, v), fill(p.en, v), 'instruction', !s.onlyEnglish, !!s.onlyEnglish);
    }
  } else addP(p.audio, p.ta, p.en, type, true, enOn && id !== 'whoPlaying');
}
W.COUNT_WORDS.ta.forEach((ta, n) => add('numbers/count-' + n, ta, W.COUNT_WORDS.en[n], 'counting'));

const csv = (v) => /[",\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
const out = ['file,tamil,english,type,recorded'].concat(rows.map((r) => r.map(csv).join(','))).join('\n') + '\n';
fs.writeFileSync(path.join(__dirname, '..', 'audio-recording-checklist.csv'), '﻿' + out);   // BOM: Excel opens Tamil correctly
// www/audio/recorded.js: the list of recordings the app may play (so it never asks for a missing file)
const recorded = rows.filter((r) => r[4] === 'yes').map((r) => r[0].replace(/\.mp3$/, ''));
fs.writeFileSync(path.join(AUDIO, 'recorded.js'),
  '// Made by: npm run checklist  (run it again after adding or removing recordings)\n' +
  'window.RECORDED = ' + JSON.stringify(recorded, null, 1) + ';\n');
console.log('audio-recording-checklist.csv: ' + rows.length + ' clips, ' + rows.filter((r) => r[4] === 'yes').length + ' recorded');
// listen.html: double-click it to hear every recording next to its words (to check the pronunciation)
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;');
fs.writeFileSync(path.join(__dirname, '..', 'listen.html'), `<!DOCTYPE html><html lang="ta"><meta charset="utf-8"><title>Pattu Learn: listen</title>
<meta name="viewport" content="width=device-width">
<style>body{font:20px sans-serif;max-width:860px;margin:20px auto;padding:0 12px}button{font:inherit;min-height:48px;margin:4px;padding:6px 14px;border:1px solid #999;border-radius:10px;background:#fff}button.bad{background:#ffd0c8}textarea{width:100%;height:120px;font:15px monospace}</style>
<h1>Check the recordings</h1><p>Touch a word to hear it. If it is said wrongly, touch it with the right mouse button (or hold it): it turns red and is added to the list at the bottom.</p>
${[...new Set(rows.map((r) => r[3]))].map((t) => [t, rows.filter((r) => r[3] === t && r[4] === 'yes')]).filter(([, l]) => l.length).map(([t, l]) => `<h2>${t}</h2>` + l.map((r) => `<button data-f="${r[0]}">${esc(r[1] || r[2])}</button>`).join('')).join('\n')}
<h2>Said wrongly</h2><textarea readonly></textarea>
<script>const a=new Audio();document.onclick=e=>{const f=e.target.dataset.f;if(f){a.src='www/audio/'+f;a.play()}};
document.oncontextmenu=e=>{if(e.target.dataset.f){e.preventDefault();e.target.classList.toggle('bad');document.querySelector('textarea').value=[...document.querySelectorAll('.bad')].map(b=>b.dataset.f+'  '+b.textContent).join('\\n')}}</script></html>
`);
