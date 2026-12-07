// Made by tools/make-sw.js: do not edit by hand. After any change in www/ run: npm run sw
// Saves every app file on the first visit, then the app works without internet.
const CACHE = 'pattu-learn-81c3b6d90b10';
const FILES = [
  "activities/countObjects.js",
  "activities/findPicture.js",
  "activities/meetWord.js",
  "activities/traceLetter.js",
  "activities/traceWord.js",
  "activities/watch.js",
  "audio/recorded.js",
  "css/app.css",
  "data/config.js",
  "data/content.js",
  "data/flow.js",
  "data/phrases.js",
  "data/strokes.js",
  "fonts/BalooThambi2.ttf",
  "fonts/Lexend-Bold.ttf",
  "fonts/Lexend-Regular.ttf",
  "fonts/NotoSansTamil-Bold.ttf",
  "fonts/NotoSansTamil-Regular.ttf",
  "fonts/OFL-BalooThambi2.txt",
  "fonts/OFL-Lexend.txt",
  "fonts/OFL-NotoSansTamil.txt",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "images/pictures/apple.svg",
  "images/pictures/avvai.svg",
  "images/pictures/banana.svg",
  "images/pictures/boat.svg",
  "images/pictures/camel.svg",
  "images/pictures/cow.svg",
  "images/pictures/dog.svg",
  "images/pictures/egg.svg",
  "images/pictures/fish.svg",
  "images/pictures/flower.svg",
  "images/pictures/fly.svg",
  "images/pictures/goat.svg",
  "images/pictures/hand.svg",
  "images/pictures/hen.svg",
  "images/pictures/icecream.svg",
  "images/pictures/jackfruit.svg",
  "images/pictures/kite.svg",
  "images/pictures/ladder.svg",
  "images/pictures/leaf.svg",
  "images/pictures/lotus.svg",
  "images/pictures/mango.svg",
  "images/pictures/mother.svg",
  "images/pictures/mouse.svg",
  "images/pictures/needle.svg",
  "images/pictures/nest.svg",
  "images/pictures/orange.svg",
  "images/pictures/pot_full.svg",
  "images/pictures/queen.svg",
  "images/pictures/rabbit.svg",
  "images/pictures/salt.svg",
  "images/pictures/star.svg",
  "images/pictures/tuktuk.svg",
  "images/pictures/umbrella.svg",
  "images/pictures/van.svg",
  "images/pictures/watch.svg",
  "images/pictures/xylophone.svg",
  "images/pictures/yoyo.svg",
  "images/pictures/zebra.svg",
  "images/pictures.js",
  "index.html",
  "js/app.js",
  "js/parent.js",
  "js/play.js",
  "js/player.js",
  "js/sound.js",
  "js/storage.js",
  "js/stroke-core.js",
  "js/trace.js",
  "js/util.js",
  "manifest.webmanifest",
];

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
