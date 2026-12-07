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
