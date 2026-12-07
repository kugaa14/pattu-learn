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

// ---- the prompt sheet
// One style for every picture (taken from the squirrel-and-crow picture). Change it here, never per picture.
const STYLE = 'Soft watercolour children\'s storybook illustration with gentle hand-drawn brown pencil outlines, ' +
  'warm muted colours, soft shading and visible textured watercolour paper. Cute and friendly: animals and ' +
  'people have big glossy dark eyes with a white sparkle, rosy pink cheeks and a small happy smile. ' +
  'ONE subject only, shown whole, centred, filling about three quarters of the picture. ' +
  'Plain background: pale cream paper with a very light soft green watercolour wash behind the subject; ' +
  'no scenery, no other objects, no shadows of other things. No text, no letters, no numbers, no border, no frame. ' +
  'Square picture, 1024 x 1024.';
// What to paint. Missing name = "a <English word>". Keep them simple and Sri Lankan (Northern Province).
const SUBJECT = {
  mother: 'a kind smiling Tamil mother from Sri Lanka in a simple cotton saree, a small red pottu on her forehead, long plaited hair, waving one hand',
  goat: 'a small brown and white goat standing on all four legs',
  leaf: 'one green mango leaf with its veins and a short stalk',
  fly: 'a cute housefly seen from above, with clear wings',
  salt: 'a small clay bowl full of white salt crystals, a few crystals beside it',
  needle: 'a silver sewing needle with a red thread through its eye',
  mouse: 'a small grey rat sitting up, with round ears and a long tail',
  ladder: 'a wooden ladder standing upright',
  hand: 'an open child\'s hand, palm facing us, showing all five fingers clearly',
  camel: 'a friendly camel with one hump, standing, side view',
  boat: 'a small wooden fishing boat floating on a little patch of blue water',
  avvai: 'Avvaiyar, the old wise Tamil poetess: a kind grandmother with white hair in a bun, a plain white saree, holding a walking stick and a palm-leaf book, smiling',
  squirrel: 'a Sri Lankan palm squirrel with three light stripes on its back and a bushy tail, sitting up (like the squirrel in the reference picture)',
  rice: 'a clay bowl full of uncooked white rice grains, a few grains spilled beside it',
  tortoise: 'a tortoise walking, with a high domed brown shell, side view',
  river: 'a gentle river with soft blue water flowing between green grassy banks, a few smooth stones, painted as a small rounded scene',
  sweet: 'a small plate of Sri Lankan sweets: a round yellow laddu and a golden kokis',
  heart: 'a big shiny red heart shape (the love symbol)',
  body: 'a happy child standing with arms open wide, simple shorts and t-shirt, the whole body from head to feet',
  food: 'Sri Lankan rice and curry served on a green banana leaf',
  swing: 'a child sitting happily on a wooden swing that hangs from a tree branch by two ropes',
  spring: 'a small water spring bubbling up from rocks into a clear little pool, with a few ferns',
  ant: 'a cute red ant, side view, six legs',
  lemon: 'a yellow lemon with one green leaf, and half a lemon showing the inside',
  plough: 'a traditional wooden ox plough (the kind pulled by bullocks), shown alone on the ground, no animals',
  cardamom: 'a small heap of green cardamom pods, one pod open showing the small black seeds',
  five_people: 'five happy children of different heights standing in a row holding hands (exactly five)',
  light: 'a traditional brass oil lamp (kuthuvilakku) with one bright warm glowing flame',
  painting: 'a painting on a small wooden easel (the painting shows a sun over green hills), a brush and paint pots beside it',
  medicine: 'a small brown glass medicine bottle with a white label (no writing) and a spoon',
  sea: 'blue sea waves with white foam under a pale sky, a strip of yellow sand in front',
  lion: 'a friendly lion with a big golden mane, sitting',
  wheel: 'a wooden cart wheel with spokes and an iron rim',
  sun: 'a bright warm yellow sun with soft rays and a gentle smiling face',
  pot_full: 'a round clay water pot (kudam) with a narrow neck, water in it',
  money: 'a small pile of Sri Lankan rupee notes and a few coins (no readable writing)',
  head: 'a smiling child\'s head and shoulders, front view',
  peacock: 'a peacock with its long tail feathers fully open like a fan',
  yazh: 'a yazh, the ancient Tamil harp: a curved wooden harp with strings and a carved yali (lion-like) head at the top',
  tree: 'a big shady green tree with a brown trunk (like a neem tree)',
  field: 'a green paddy field with rows of young rice plants, painted as a small rounded scene',
  fruit: 'a few fruits together: a bunch of ripe yellow bananas and a mango',
  drum: 'a melam (thavil), the Tamil barrel drum, on a cloth strap, with two drumsticks',
  bird: 'a small brown myna bird with a yellow beak, standing',
  swan: 'a white swan swimming on a little patch of water',
  apple: 'a red apple with a leaf', banana: 'a bunch of ripe yellow bananas', cow: 'a friendly brown and white cow standing',
  dog: 'a friendly brown dog sitting', egg: 'one white hen\'s egg', fish: 'a colourful fish swimming',
  hen: 'a brown hen standing', icecream: 'an ice cream cone with a pink scoop', jackfruit: 'a whole green jackfruit and one piece cut open',
  kite: 'a colourful diamond-shaped kite with a tail of bows', lotus: 'a pink lotus flower on a green lotus leaf',
  mango: 'a ripe yellow-orange mango with a leaf', nest: 'a bird\'s nest with three small eggs in it', orange: 'an orange with a leaf',
  queen: 'a kind smiling queen with a golden crown and a long robe (a fairy-tale queen, not a real person)',
  rabbit: 'a white rabbit sitting', star: 'a yellow five-pointed star with a gentle smiling face',
  tuktuk: 'a Sri Lankan three-wheeler (tuk-tuk), side view', umbrella: 'an open colourful umbrella',
  van: 'a small blue van, side view', watch: 'a wristwatch with a round face and a strap (hands only, no numbers)',
  xylophone: 'a toy xylophone with rainbow bars and two sticks', yoyo: 'a red yo-yo on a string', zebra: 'a zebra standing, side view',
  flower: 'one red hibiscus flower with two leaves',
};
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
