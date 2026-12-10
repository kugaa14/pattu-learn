// Practice: makes many questions for every skill and checks that each one is fair:
// one right answer, no answer shown twice, enough answers, every phrase there, pictures exist.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const WWW = path.join(__dirname, '..', 'www');
const window = {};
Object.assign(window, { window, console, Intl, document: { addEventListener() {} }, setTimeout, clearTimeout });
const ctx = vm.createContext(window);
for (const f of ['data/config', 'data/flow', 'data/phrases', 'data/content', 'data/skills', 'images/pictures', 'js/util', 'js/play', 'js/questions', 'js/app']) {
  vm.runInContext(fs.readFileSync(path.join(WWW, f + '.js'), 'utf8'), ctx, { filename: f });
}
const { SKILLS, LEVELS, SKILL_DATA, PHRASES, Questions, U } = window;
const sections = window.App.prepareContent();
const errors = new Set();
const err = (m) => errors.add(m);
const names = new Set(sections.flatMap((s) => s.items.flatMap((i) => [i].concat(i.more || []).flatMap((w) => [w.picture, i.object])).filter(Boolean).map(U.picName)));
const lists = SKILL_DATA.mixUps.concat(SKILL_DATA.shadows, SKILL_DATA.countPictures, Object.values(SKILL_DATA.groups).map((g) => g.pictures), Object.values(SKILL_DATA.riddles).map((r) => Object.keys(r).join(' ')));
for (const n of lists.join(' ').split(' ')) if (!names.has(n)) err(`skills.js: picture "${n}" is not in content.js`);
// starts with / inside are separate: never the same word for the same letter, and the known cases
const ta = sections.find((s) => s.id === 'tamil'), W = (w) => window.Play.words(ta).find((x) => x.word === w), I = (l) => ta.items.find((i) => i.letter === l);
for (const w of window.Play.words(ta)) for (const i of ta.items) if (window.Play.isStart(w, i) && window.Play.isInside(w, i)) err(`${w.word} is in both collections of ${i.letter}`);
for (const [w, l, start, inside] of [['ஊஞ்சல்', 'ஊ', true, false], ['குடம்', 'ட', false, true], ['ஆடு', 'ட', false, false], ['மரம்', 'ம', true, false], ['மரம்', 'ர', false, true], ['இலை', 'ல', false, true], ['இலை', 'இ', true, false]]) {
  if (window.Play.isStart(W(w), I(l)) !== start || window.Play.isInside(W(w), I(l)) !== inside) err(`${w} / ${l}: wrong collection`);
}
let total = 0;
for (const s of sections) {
  const ids = new Set();
  for (const L of LEVELS) if (!(SKILLS[s.id] || []).some((k) => k.level === L.level)) err(`${s.id}: no skills for level ${L.level}`);
  for (const k of SKILLS[s.id]) {
    const where = `${s.id}/${k.id}`;
    if (ids.has(k.id) || !/^[a-z0-9-]+$/.test(k.id)) err(`${where}: id used twice or not lowercase letters, digits, -`);
    ids.add(k.id);
    if (!k.ta || !k.en || !k.icon) err(`${where}: needs icon, ta and en`);
    if (!Questions.kinds.includes(k.make)) { err(`${where}: unknown kind "${k.make}"`); continue; }
    const level = LEVELS.find((l) => l.level === k.level);
    if (!level) { err(`${where}: unknown level ${k.level}`); continue; }
    const keys = new Set();
    for (let n = level.choices[0]; n <= level.choices[1]; n++) for (let i = 0; i < 300; i++) {
      let q;
      try { q = Questions.make(k, s, n); } catch (e) { err(`${where}: ${e.stack.split('\n').slice(0, 2).join(' ')}`); break; }
      total++; keys.add(q.make + q.key);
      const id = (o) => (o.count ? 'n' + o.count.n : o.picture || o.text);
      const right = q.options.filter((o) => o.ok).length, shown = q.options.map(id);
      if (!PHRASES[q.ask]) err(`${where}: no phrase ${q.ask}`);
      if (shown.some((x) => x == null)) err(`${where}: an empty answer`);
      for (const o of q.options) if (o.picture && !U.pictureSrc(o.picture)) err(`${where}: no picture for ${o.picture}`);
      if (q.kind === 'build') { if (q.options.map((o) => o.text).sort().join() !== q.word.slice().sort().join()) err(`${where}: wrong letters for ${q.key}`); continue; }
      if (q.kind === 'choose' && right !== 1) err(`${where}: ${right} right answers (${q.key}: ${shown})`);
      if (q.kind === 'all' && (right < 2 || right === q.options.length)) err(`${where}: ${right} right answers of ${q.options.length}`);
      if (!q.twins && new Set(shown).size !== shown.length) err(`${where}: an answer is shown twice (${q.key}: ${shown})`);
      if (q.options.length < Math.min(n, 2)) err(`${where}: only ${q.options.length} answers (${q.key})`);
      if (k.level > 1 && q.kind === 'choose' && q.options.length < 3) err(`${where}: only ${q.options.length} answers (${q.key})`);
    }
    if (keys.size < 4) err(`${where}: only ${keys.size} different questions`);
  }
}
if (errors.size) { console.log('questions: FAIL\n  ' + [...errors].slice(0, 30).join('\n  ')); process.exit(1); }
console.log('questions: OK (' + Object.values(SKILLS).flat().length + ' skills, ' + total + ' questions)');
