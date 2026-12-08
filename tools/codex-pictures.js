// Makes the painted pictures with the Codex CLI (ChatGPT image generation), in the style of
// pictures-png/_style.png (the squirrel-and-crow picture), with a transparent background.
//   node tools/codex-pictures.js                 every picture that has no pictures-png/<name>.png yet
//   node tools/codex-pictures.js lion sun        only these (again, even if they exist: to redo a bad one)
//   options: --parallel 4  (Codex runs at once)   --batch 6  (pictures per Codex run)
//            --wait  one run at a time; on "usage limit" sleep until the time ChatGPT gives, then go on
//                    (leave it running for days; stop with Ctrl+C, start again any time)
// Needs: codex (npm i -g @openai/codex), logged in with ChatGPT (codex login). It uses your ChatGPT plan.
// Afterwards: npm run pictures (makes www/images/paint/*.webp).
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const W = require('./load-data')();
const { STYLE, SUBJECT } = require('./picture-subjects');
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'pictures-png');
const STYLE_PIC = path.join(SRC, '_style.png');
const LOGS = path.join(SRC, '_logs');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? Number(args.splice(i, 2)[1]) : d; };
const wait = args.includes('--wait'); if (wait) args.splice(args.indexOf('--wait'), 1);
const parallel = opt('--parallel', 4), batch = opt('--batch', 6);
if (!fs.existsSync(STYLE_PIC)) { console.log('Put the style picture at pictures-png/_style.png first.'); process.exit(1); }
fs.mkdirSync(LOGS, { recursive: true });

// every picture name the app uses
const names = new Set();
for (const s of W.CONTENT.sections) for (const it of s.items) {
  if (it.like) continue;
  for (const p of [it.picture, it.object].concat((it.more || []).map((w) => w.picture))) if (p) names.add(p.replace(/\.svg$/, ''));
}
const todo = args.length ? args : [...names].sort().filter((n) => !fs.existsSync(path.join(SRC, n + '.png')));
if (!todo.length) { console.log('Every picture is made already.'); process.exit(0); }

function prompt(list) {
  return [
    'Use your image generation tool to make ' + list.length + ' separate pictures for a children\'s learning app,',
    'one image per picture (never several subjects in one image), and save each as a PNG file.',
    '',
    'Style for EVERY picture: copy the painting style of the attached reference picture exactly. ' + STYLE,
    'Use the reference ONLY for its style, not for its content or layout. All pictures must look like one set.',
    'Whole subject visible, centred, filling about 80% of the square.',
    '',
    'Pictures (file name: subject):',
    ...list.map((n) => '- pictures-png/' + n + '.png: ' + (SUBJECT[n] || 'a ' + n.replace(/_/g, ' '))),
    '',
    'Save each final image at exactly that path in the current folder (if the tool saves it elsewhere, copy it there),',
    'as a 1024x1024 PNG with an alpha channel and fully transparent corners (check it with Python/Pillow).',
    'If the background is not transparent, generate that picture again. Do nothing else; do not change any other file.',
  ].join('\n');
}

function run(list, i) {
  return new Promise((done) => {
    const log = fs.createWriteStream(path.join(LOGS, 'batch-' + i + '.log'));
    // shell: codex is a .cmd/.ps1 on Windows; quote the paths (this folder may have spaces)
    const q = (x) => '"' + x + '"';
    const p = spawn('codex exec --skip-git-repo-check -s workspace-write -C ' + q(ROOT) + ' -i ' + q(STYLE_PIC) + ' -',
      { cwd: ROOT, shell: true });
    p.stdout.pipe(log); p.stderr.pipe(log);
    p.stdin.end(prompt(list));
    p.on('close', (code) => {
      const made = list.filter((n) => fs.existsSync(path.join(SRC, n + '.png')));
      console.log('batch ' + i + ' (exit ' + code + '): ' + made.length + '/' + list.length + ' made' +
        (made.length < list.length ? ', missing: ' + list.filter((n) => !made.includes(n)).join(' ') : ''));
      done({ made: made.length, log: path.join(LOGS, 'batch-' + i + '.log') });
    });
  });
}

// "try again at 1:03 PM." or "try again at Dec 8th, 2026 2:11 AM." -> Date (null if not found)
function resetTime(text) {
  const m = /try again at ([^.\n]+)/.exec(text);
  if (!m) return null;
  const t = m[1].replace(/(\d)(st|nd|rd|th)/, '$1').trim();
  let d = new Date(t);
  if (isNaN(d)) { d = new Date(new Date().toDateString() + ' ' + t); if (d < Date.now()) d.setDate(d.getDate() + 1); }
  return isNaN(d) ? null : d;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const missing = () => [...names].sort().filter((n) => !fs.existsSync(path.join(SRC, n + '.png')));

if (wait) (async () => {
  let n = 0, fails = 0, list;
  while ((list = (args.length ? args.filter((x) => !fs.existsSync(path.join(SRC, x + '.png'))) : missing()).slice(0, batch)).length) {
    const r = await run(list, ++n);
    const until = resetTime(fs.readFileSync(r.log, 'utf8').split('usage limit').slice(1).join(''));
    if (until) {
      console.log(new Date().toLocaleString() + ': usage limit, waiting until ' + until.toLocaleString());
      await sleep(Math.max(60e3, until - Date.now() + 3 * 60e3)); fails = 0;
    } else if (!r.made) {
      if (++fails >= 5) { console.log('5 runs in a row made nothing (see pictures-png/_logs). Stopping.'); process.exit(1); }
      await sleep(10 * 60e3);
    } else fails = 0;
  }
  console.log('Done. Check the pictures, then: npm run pictures');
})(); else (async () => {
  const batches = [];
  for (let i = 0; i < todo.length; i += batch) batches.push(todo.slice(i, i + batch));
  console.log(todo.length + ' pictures in ' + batches.length + ' Codex runs, ' + parallel + ' at a time');
  let next = 0;
  const worker = async () => { while (next < batches.length) { const i = next++; await run(batches[i], i + 1); } };
  await Promise.all(Array.from({ length: Math.min(parallel, batches.length) }, worker));
  console.log('Done. Check the pictures, then: npm run pictures');
})();
