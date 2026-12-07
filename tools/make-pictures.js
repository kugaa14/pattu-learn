// Writes www/images/pictures.js (which painted and drawn pictures exist, for U.picture)
// and picture-prompts.md (one ChatGPT prompt per picture, all in the same painted style).
//   node tools/make-pictures.js           (npm run pictures)
//   node tools/make-pictures.js --check   (tests: fails when pictures.js is out of date)
const fs = require('fs');
const path = require('path');
const W = require('./load-data')();
const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'www', 'images');
const list = (dir, ext) => (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)).sort();
const painted = list(path.join(IMG, 'paint'), '.webp');
const drawn = list(path.join(IMG, 'pictures'), '.svg');
const js = '// Made by: npm run pictures  (run it again after adding or removing a picture)\n' +
  'window.PICTURES = ' + JSON.stringify({ painted, drawn }) + ';\n';
const jsFile = path.join(IMG, 'pictures.js');
if (process.argv.includes('--check')) {
  const now = fs.existsSync(jsFile) ? fs.readFileSync(jsFile, 'utf8').replace(/\r\n/g, '\n') : '';
  if (now !== js) { console.log('pictures: FAIL www/images/pictures.js is out of date: run  npm run pictures'); process.exit(1); }
  console.log('pictures: OK (' + painted.length + ' painted, ' + drawn.length + ' drawn)');
  process.exit(0);
}
fs.writeFileSync(jsFile, js);

// ---- the prompt sheet (style and subjects: tools/picture-subjects.js)
const { STYLE, SUBJECT } = require('./picture-subjects');
// every picture the app uses, with its words
const uses = new Map();
const use = (name, word) => {
  if (!name) return;
  const n = name.replace(/\.svg$/, '');
  if (!uses.has(n)) uses.set(n, new Set());
  if (word) uses.get(n).add(word);
};
for (const s of W.CONTENT.sections) for (const it of s.items) {
  if (it.like) continue;
  use(it.picture, it.word && (it.en ? it.word + ' (' + it.en + ')' : it.word));
  use(it.object, it.object ? it.object.replace(/\.svg$/, '') : '');
  for (const w of it.more || []) use(w.picture, w.word + ' (' + w.en + ')');
}
const names = [...uses.keys()].sort((a, b) => (painted.includes(a) - painted.includes(b)) || a.localeCompare(b));
const lines = [
  '# Picture prompts (painted style)',
  '',
  'Made by `npm run pictures`. One ChatGPT prompt per picture, all in the same style.',
  '',
  '## How to make the pictures',
  '1. Open ChatGPT (image making). Attach the style picture (the squirrel and crow) and say:',
  '   "Use this picture only for the painting style. I will ask for many pictures; keep exactly this style for all of them."',
  '2. For each picture below, paste its prompt. Make a few in the same chat, so the style stays the same.',
  '   If a picture comes out different (photo-like, writing on it, busy background), ask again.',
  '3. Save each one as PNG with the **file name** shown (e.g. `squirrel.png`) in the folder `pictures-png/`',
  '   (next to `www/`; it is not saved in git, keep your own copy).',
  '4. Run `npm run pictures` (needs Python with Pillow). It makes small `www/images/paint/<name>.webp` files and',
  '   updates this list. Then `npm run sw`, `npm test`, and check the pictures in the app.',
  '',
  '**Style (part of every prompt):** ' + STYLE,
  '',
  '| | File name | Word | Prompt |',
  '|---|---|---|---|',
];
for (const n of names) {
  const what = SUBJECT[n] || ('a ' + n.replace(/_/g, ' '));
  const done = painted.includes(n) ? '✓ done' : drawn.includes(n) ? 'drawn only' : '**needed**';
  lines.push(`| ${done} | \`${n}.png\` | ${[...uses.get(n)].join(', ')} | Paint ${what}. ${STYLE} |`);
}
fs.writeFileSync(path.join(ROOT, 'picture-prompts.md'), lines.join('\n') + '\n');
const need = names.filter((n) => !painted.includes(n));
console.log('www/images/pictures.js: ' + painted.length + ' painted, ' + drawn.length + ' drawn');
console.log('picture-prompts.md: ' + names.length + ' pictures, ' + need.length + ' still to paint' +
  (need.some((n) => !drawn.includes(n)) ? ' (' + need.filter((n) => !drawn.includes(n)).length + ' with no picture at all yet)' : ''));
