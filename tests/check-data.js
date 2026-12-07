// Checks the data files: flow steps exist, content is complete, Tamil instructions are respectful.
const fs = require('fs');
const path = require('path');
const W = require('../tools/load-data')();
const errors = [];
const waiting = new Set();   // picture names with no painted or drawn file yet
const IMG = path.join(__dirname, '..', 'www', 'images');
const havePic = (n) => fs.existsSync(path.join(IMG, 'paint', n + '.webp')) || fs.existsSync(path.join(IMG, 'pictures', n + '.svg'));
const err = (m) => errors.push(m);
const ACT = path.join(__dirname, '..', 'www', 'activities');
const html = fs.readFileSync(path.join(__dirname, '..', 'www', 'index.html'), 'utf8');

// 1. every step named in a flow has an activity file that is loaded and registered
const stepName = (s) => (typeof s === 'string' ? s : s.step);
const allFlows = Object.values(W.FLOW).concat(W.CONTENT.sections.flatMap((s) => s.items.filter((i) => Array.isArray(i.flow)).map((i) => i.flow)));
for (const flow of allFlows) for (const s of flow) {
  const n = stepName(s);
  const file = path.join(ACT, n + '.js');
  if (!fs.existsSync(file)) err(`flow step "${n}" has no file www/activities/${n}.js`);
  else if (!fs.readFileSync(file, 'utf8').includes(`registerActivity('${n}'`)) err(`${n}.js does not call registerActivity('${n}', ...)`);
  if (!html.includes(`activities/${n}.js`)) err(`index.html does not load activities/${n}.js`);
  if (!(n in W.CONFIG.steps)) err(`config.js steps has no on/off switch for "${n}"`);
}
// 2. content
for (const s of W.CONTENT.sections) {
  if (!W.CONFIG.sections[s.id]) err(`section ${s.id} missing in config.js sections`);
  if (typeof s.flow === 'string' && !W.FLOW[s.flow]) err(`section ${s.id}: flow "${s.flow}" not in flow.js`);
  const keys = new Set();
  for (const it of s.items) {
    const where = `${s.id}/${it.key}`;
    if (!it.key || !/^[a-z0-9-]+$/.test(it.key)) err(`${where}: key must be lowercase English letters/digits`);
    if (keys.has(it.key)) err(`${where}: duplicate key`);
    keys.add(it.key);
    if (!it.letter) err(`${where}: no letter`);
    if (!s.groups.some((g) => g.id === it.group)) err(`${where}: group "${it.group}" not in section groups`);
    // 'name.svg' must exist; a plain name may wait for its painting (a coloured card until then)
    for (const f of [it.picture, it.object]) if (f && /\.svg$/.test(f) && !fs.existsSync(path.join(__dirname, '..', 'www', 'images', 'pictures', f))) err(`${where}: picture file ${f} missing`);
    for (const w of [it].concat(it.more || [])) {
      if (w.picture && !/^[a-z0-9_]+(\.svg)?$/.test(w.picture)) err(`${where}: picture name "${w.picture}": use lowercase letters, digits, _`);
      if (w.picture && !/\.svg$/.test(w.picture) && !havePic(w.picture)) waiting.add(w.picture);
    }
    if (it.more && !Array.isArray(it.more)) err(`${where}: more must be a list`);
    if (typeof it.flow === 'string' && !W.FLOW[it.flow]) err(`${where}: flow "${it.flow}" not in flow.js`);
    for (const g of it.game || []) if (!s.items.some((o) => o.key === g)) err(`${where}: game key "${g}" not found`);
    if (it.like && !s.items.some((o) => o.key === it.like && !o.like)) err(`${where}: like "${it.like}" is not another item's key`);
  }
}
// 3. respectful Tamil: every instruction has a -ங்கள் verb; never the short command forms
const SHORT = /(^|\s)(தொடு|வரை|கேள்|பார்|தொடங்கு|எழுது|முயல்|எண்ணு)(\s|$|[.!?])/;
for (const [id, p] of Object.entries(W.PHRASES)) {
  if (!p.ta || !p.en) err(`phrase ${id}: needs ta and en`);
  if (p.instruction && !/ங்கள்/.test(p.ta)) err(`phrase ${id}: Tamil instruction must use the respectful -ங்கள் form: "${p.ta}"`);
  if (SHORT.test(p.ta)) err(`phrase ${id}: short command form found: "${p.ta}"`);
}

if (errors.length) { console.log('check-data: FAIL\n  ' + errors.join('\n  ')); process.exit(1); }
if (waiting.size) console.log('check-data: ' + waiting.size + ' pictures still to paint or draw (see picture-prompts.md)');
console.log('check-data: OK (' + W.CONTENT.sections.reduce((n, s) => n + s.items.length, 0) + ' items, ' + Object.keys(W.PHRASES).length + ' phrases)');
