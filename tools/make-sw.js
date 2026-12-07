// Writes www/sw.js, the service worker that keeps the web version (PWA) working offline.
//   npm run sw            (after ANY change in www/: new picture, recording, code, data)
//   node tools/make-sw.js --check    only checks that www/sw.js is up to date (used by npm test)
// It lists every file in www/ so the browser saves all of them on the first visit, and names the cache after
// a fingerprint of all the files: when anything changes, phones download the new files on their next visit.
// The Android app does not use it (app.js registers it only on the website).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const WWW = path.join(__dirname, '..', 'www');
const OUT = path.join(WWW, 'sw.js');

function listFiles(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue;
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) out.push(...listFiles(full));
    else out.push(full);
  }
  return out;
}

function build() {
  const files = listFiles(WWW).filter((f) => f !== OUT && !/\.md$/i.test(f));
  const hash = crypto.createHash('sha256');
  const urls = files.map((f) => {
    const rel = path.relative(WWW, f).split(path.sep).join('/');
    let data = fs.readFileSync(f);   // text files: ignore Windows/Linux line endings (same fingerprint everywhere)
    if (/\.(js|css|html|svg|json|webmanifest|txt)$/i.test(f)) data = Buffer.from(data.toString('utf8').split('\r\n').join('\n'));
    hash.update(rel); hash.update(data);
    return rel.split('/').map(encodeURIComponent).join('/');
  });
  const version = hash.digest('hex').slice(0, 12);
  return `// Made by tools/make-sw.js: do not edit by hand. After any change in www/ run: npm run sw
// Saves every app file on the first visit, then the app works without internet.
const CACHE = 'pattu-learn-${version}';
const FILES = ${JSON.stringify(urls, null, 0).replace(/","/g, '",\n  "').replace('["', '[\n  "').replace('"]', '",\n]')};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {   // delete the files of older versions
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pattu-learn-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })
    .then((hit) => hit || (req.mode === 'navigate' ? c.match('index.html') : undefined))
    .then((hit) => hit || fetch(req))));
});
`;
}

const text = build();
if (process.argv.includes('--check')) {
  const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
  if (old !== text) { console.error('www/sw.js is out of date: run  npm run sw'); process.exit(1); }
  console.log('sw.js: OK (up to date)');
} else {
  fs.writeFileSync(OUT, text);
  console.log('www/sw.js written: ' + (text.match(/^  "/gm) || []).length + ' files');
}
