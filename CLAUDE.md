# Pattu Learn: notes for Claude Code

Read this first in every session. Keep it up to date whenever the structure changes.

## What the app is
An offline Android app (Capacitor) for children aged 3–8 in the Northern Province of Sri Lanka. They learn
Tamil letters, English letters and numbers by tracing with a finger, then meet a picture word that starts with
that letter. It is maintained by one teacher with a very low budget: keep everything simple, free and readable.

## Hard rules
1. **Plain HTML, CSS, JavaScript.** No framework, no build step, no npm packages in the app. Canvas for tracing.
   Web files live in `www/`. Scripts are classic `<script>` tags (not modules) so `file://` and old WebViews work.
2. **Offline.** Every font, picture and sound is inside `www/`. Never load anything from the internet
   (index.html has a CSP that blocks it). Fonts are bundled in `www/fonts/` (all SIL OFL).
3. **No backend, login, accounts, analytics, ads or third-party SDKs.** The only Capacitor plugin allowed is
   `@capacitor/preferences`.
4. **Child-safe (Google Play Families).** Nothing a child can tap may leave the app, except through the parent
   area (parental gate: hold the lock 3 s), e.g. the WhatsApp contact button.
5. **Cheap phones:** Android 8+, 2 GB RAM, portrait and landscape, tablets. Keep canvas work light, small images,
   devicePixelRatio capped at 2.
6. **Tamil first, English second** in every label. Spoken instructions over text.
7. **Respectful Tamil everywhere:** instructions use the -ங்கள் form (தொடுங்கள், தொடங்குங்கள், வரையுங்கள்,
   கேளுங்கள், மீண்டும் முயலுங்கள்). Never தொடு / வரை. Praise: மிகவும் நன்று!, அருமை!
   `tests/check-data.js` checks every phrase marked `instruction: true`.
8. App name "Pattu Learn" lives in `www/data/config.js` (`APP_NAME`), `capacitor.config.json` (`appName`),
   `www/manifest.webmanifest` and README.
9. Never flash faster than 3 times a second; respect `prefers-reduced-motion`. Touch targets ≥ 56 px.

## Folder map
```
www/
  index.html            loads every script in order (data -> engine -> activities -> app)
  css/app.css           all styles, @font-face for the bundled fonts
  data/                 EDITABLE DATA (the teacher changes these)
    config.js           app name, WhatsApp number, colours, sections on/off, steps on/off,
                        tracing difficulty, star rules, game rounds
    flow.js             the learning flow (list of steps) per section
    content.js          sections, letters, words, pictures, game sets
    phrases.js          every spoken/written phrase (ta, en, audio file) + COUNT_WORDS
    strokes.js          stroke-order data (0–100 grid), Phase 2
  js/
    util.js             U.el (DOM helper), U.phrase, U.bi (Tamil+English label), U.graphemes, U.toast, U.picture, U.timers
    storage.js          Store: one saved object, dataVersion + migrate(), Preferences or localStorage
    sound.js            Sound.say (recording -> Chrome voice -> text), Sound.fx (Web Audio chimes/pops)
    trace.js            Trace.Slate (canvas + finger input), Trace.FreeTarget (coverage tracing), Trace.stars
    player.js           registerActivity(), lesson Player (dots row, Next button, saving, finish screen)
    app.js              start-up, screens (home, section grid, lesson), hash router
  activities/           one file per step type (see interface below)
  fonts/  images/pictures/  audio/{tamil,english,numbers,phrases}/  audio/recorded.js (generated)
reference/              Tamil tracing PDFs (source of truth for stroke order) + their stroke data JSON
tools/                  serve.js (local server), make-checklist.js, load-data.js (not shipped)
tests/                  node tests: npm test
docs/HOW-TO-CHANGE.md   the teacher's guide (simple English)
```

## Activity interface
Each step type is one file in `www/activities/`, loaded by a `<script>` tag in `index.html`:
```js
registerActivity('findPicture', {
  start(screen, item, options, done) { /* build UI in screen; call done({ stars, saveAs }) once */ },
  stop() { /* clear timers (U.timers) and listeners; the player calls this when leaving the step */ },
  skip(item, options) { /* optional: true = this step makes no sense for this item */ },
});
```
- `item` = a content entry plus: `id` ('tamil-a'), `section`, `color`, `script` ('ta'|'en'), `lang`,
  `letterSound`, `wordSound` (objects `{ ta, en, audio }` for `Sound.say`).
- `options` = the step's options from the flow (`{ step: 'findPicture', rounds: 3 }`).
- `done({ stars: 1..3, saveAs: 'stars' | 'wordStars' })` saves best stars; `done({})` for no score.
  The player then celebrates (chime, confetti, stars) and shows the Next button.

## How the flow works
`FLOW` in `data/flow.js` maps a name to a list of steps. A section uses `flow: 'default'`; an item may override
with `flow: [...]` or `flow: 'numbers'`. A step is a name or `{ step: name, ...options }`. The player
(`Player.stepsFor`) drops steps switched off in `CONFIG.steps`, unknown steps (console warning), and steps whose
`skip()` returns true. Reordering, removing or adding a step = data change only.

## Saved progress
`Store.state = { dataVersion, profiles[], currentProfile, settings, progress[profileId][itemId] }`,
item progress = `{ done, stars, wordStars, attempts }`. One key: `pattu-learn-state`.
**If you change the format:** raise `DATA_VERSION` in `js/storage.js`, add a migration step in `migrate()`,
and add a case to `tests/storage-migrate.js`. Never delete old progress.

## Sound
`Sound.say({ta, en, audio})`: plays `www/audio/<audio>.mp3` if listed in `www/audio/recorded.js`; otherwise Chrome's
speech voice for that language; otherwise (Android app, or no voice) shows the words in a bubble.
Never add a TTS plugin. File names: letter `audio/<section>/<key>.mp3`, word `audio/<section>/word-<key>.mp3`,
phrases as in phrases.js, counting `audio/numbers/count-<n>.mp3`.
After adding/removing recordings or phrases: `npm run checklist` (rewrites `audio-recording-checklist.csv`
and `www/audio/recorded.js`).

## How to add things
- **Letter/word:** add an item to the section in `data/content.js` (unique lowercase `key`), picture in
  `www/images/pictures/`, stroke data in `data/strokes.js`, then `npm run checklist` and `npm test`.
- **Activity type:** new `www/activities/<name>.js` with `registerActivity('<name>', …)`, add the `<script>` tag in
  `index.html`, add `<name>: true` to `CONFIG.steps`, phrases to `phrases.js`, list it in `flow.js`.
  `tests/check-data.js` fails if any of these is missing.
- **Section:** add to `content.js` sections and `CONFIG.sections` (colour, on).
- **Phrase:** add to `phrases.js` (ta, en, audio; `instruction: true` if it asks the child to do something).

## Testing
- `npm test` (Node only, no install): data checks, respectful-Tamil check, storage migration.
- `npm run serve` then open http://localhost:8080 in Chrome; use DevTools device mode (phone sizes, both
  orientations). Check the console has no errors.
- Tracing tests that simulate correct / reversed / wrong-order / lifted-finger tracing come with the stroke engine (Phase 2).

## Android build
Phase 6 (not set up yet): Capacitor + `@capacitor/preferences`, app icon/splash, signed `.aab`; steps go in README.md.
Bump `versionCode`/`versionName` and `CONFIG.VERSION`/`package.json` version for every release; update CHANGELOG.md.

## Working style
- Change data files rather than code where possible.
- Short English comments; readable code.
- After each change: `npm test`, check in Chrome, update this file, `docs/HOW-TO-CHANGE.md`, `CHANGELOG.md`,
  then commit with git with a clear message.

## Build phases (status)
1. Restructure, storage, lesson player, flow.js, fonts, docs, git. **Done (0.1.0)**
2. Stroke engine + `tools/stroke-maker.html`, Tamil stroke data from `reference/`.
3. Full 5-step flow for Tamil vowels (guided tracing, flat SVG pictures).
4. Profiles, parent area, WhatsApp, PRIVACY.md.
5. English (A–Z, a–z) and numbers in the same flow.
6. Android: Capacitor, icon, splash, offline test, signed .aab.
