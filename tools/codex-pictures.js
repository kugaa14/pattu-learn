// Makes the painted pictures with the Codex CLI (ChatGPT image generation), in the style of
// pictures-png/_style.png (the squirrel-and-crow picture), with a transparent background.
//   node tools/codex-pictures.js                 every picture that has no pictures-png/<name>.png yet
//   node tools/codex-pictures.js lion sun        only these (again, even if they exist: to redo a bad one)
//   options: --parallel 4  (Codex runs at once)   --batch 6  (pictures per Codex run)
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
      done();
    });
  });
}

(async () => {
  const batches = [];
  for (let i = 0; i < todo.length; i += batch) batches.push(todo.slice(i, i + batch));
  console.log(todo.length + ' pictures in ' + batches.length + ' Codex runs, ' + parallel + ' at a time');
  let next = 0;
  const worker = async () => { while (next < batches.length) { const i = next++; await run(batches[i], i + 1); } };
  await Promise.all(Array.from({ length: Math.min(parallel, batches.length) }, worker));
  console.log('Done. Check the pictures, then: npm run pictures');
})();
