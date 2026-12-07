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
    strokes.js          stroke-order data per letter (grid: baseline y=70, 100 units = 1.2 em)
  js/
    util.js             U.el (DOM helper), U.phrase, U.bi (Tamil+English label), U.graphemes, U.toast, U.picture, U.timers
    storage.js          Store: one saved object, dataVersion + migrate(), Preferences or localStorage
    sound.js            Sound.say (recording -> Chrome voice -> text), Sound.fx (Web Audio chimes/pops)
    stroke-core.js      StrokeCore: stroke smoothing (Catmull-Rom) and the Tracer rules (order, direction,
                        lifted finger, off-track, stars). No DOM, tested in Node.
    trace.js            Trace.Slate (4 canvases + finger input + demo animation), StrokeTarget (guided; the
                        track is the font glyph, the child's own line is shown: colour inside the letter,
                        grey outside), TextTarget (shown, not traced), FreeTarget (only without stroke data)
    player.js           registerActivity(), lesson Player (dots row, Next button, saving, finish screen)
    parent.js           Parent: the lock (hold 3 s = parental gate), the parent area, dialogs, WhatsApp link
    app.js              start-up, screens (who's playing, home, section grid, lesson, parent), hash router
  activities/           one file per step type (see interface below)
  fonts/  images/pictures/  audio/{tamil,english,numbers,phrases}/  audio/recorded.js (generated)
reference/              Tamil tracing PDFs (source of truth for stroke order) + their stroke data JSON
tools/                  serve.js (local server, also serves /tools/), stroke-maker.html (draw/preview strokes),
                        make-strokes.js (ONE-TIME: built strokes.js; --force overwrites), make-english.js
                        (rewrites only A-Z, a-z, 0-9 in strokes.js), make-checklist.js, load-data.js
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

## Children, parent area, WhatsApp (Phase 4)
- Up to `CONFIG.maxProfiles` children; each has an `AVATARS` animal and an optional first name (max 20 chars).
  `Store.addProfile / updateProfile / removeProfile / resetProgress / useProfile / setSetting`. The last child
  cannot be removed. Removing a child deletes their progress (the parent's choice, after a confirm box).
- Start-up: more than one child → `#/who` ("Who's playing?"); otherwise straight to home.
- Parent area `#/parent` opens only through `Parent.lockButton` (hold `parentHoldSeconds`); `gateOpen` in app.js
  is cleared on any other route, so a reload or the back button never reopens it without the hold.
- WhatsApp: `https://wa.me/<WHATSAPP_NUMBER>?text=<WHATSAPP_MESSAGE>` with `window.open(url, '_system')` in the
  app. The number is always shown under the button too (WhatsApp not installed). Placeholder number = "not set".
  Phase 6: check on a phone that the link leaves to WhatsApp (or the browser), without any extra plugin.
- `PRIVACY.md` (Tamil + English) and `privacyShort` in phrases.js must stay true: the app collects/sends nothing.

## Stroke data and tracing rules
- `STROKES[letter] = [stroke, ...]` in writing order; stroke = points `[x, y]` start→end; one point = a dot
  (tap it); a repeated point = sharp corner. Same grid as the font (1 unit = 12 font units at size 1000,
  x from the pen position, baseline y = 70), so a traced letter lines up with the font in a word.
- On screen the paths are fitted to the font (`fitStrokes` in trace.js): each point moves sideways onto the
  middle of the glyph, sharp turns (> 55°) become corners. So strokes.js only needs the right order,
  direction, start and end; small position errors are corrected. The tracer uses the fitted paths.
- Tamil came from `reference/stroke_data.json` (the data behind the Tamil tracing PDFs in `reference/`).
  English (A-Z, a-z, 0-9): `tools/make-english.js`, fitted to Lexend Bold (the English font). Capitals and
  digits in a unit box mapped onto each glyph's measured box; small letters in font units (school print order;
  stem first, then the arch for b h m n p r; bowl first, then the stem for a d g q; i/j dot last). Lexend has
  school a and g, a serif I (3 strokes), a J with a top bar (2) and a 1 with a foot (2). Changing the English
  font = measure the new glyph boxes, edit BOX/constants there, re-run it, check the contact sheet.
  Fix single letters with `tools/stroke-maker.html` and paste into `strokes.js`; do not re-run make-strokes.
- Tracer rules: touch within ~1 track width of the blinking point to start; progress only moves forward and
  only up to a short look-ahead (no skipping); lifting keeps progress and the stop point blinks; touching
  the end of the current stroke = "otherEnd" hint (+1 mistake); touching a later stroke's start =
  "wrongOrder" (+1 mistake); elsewhere = "startAtDot" (no mistake); going far off = "stayOnLine"
  (+1 mistake per wander). Stars from `CONFIG.stars` (never 0).
- Shape match: **OFF for now** (`CONFIG.match.on = false`; needs a better method). While off: no percentage,
  no free finish, no "try again" restart, stars from the tracer rules only. When on:
- Shape match (`StrokeCore.shapeScore`, `CONFIG.match`): the child's drawing and the letter are both scaled
  into the same box (so size/position do not matter), then recall (letter drawn) and precision (drawing on
  the letter) give a 0–100 score, cut down for scribbles (far more line than the letter). Shown after
  tracing. On every finger lift the slate checks it: score >= `pass` and every stroke/dot >= 80% covered =
  letter finished freely (stars from the score). A whole letter's worth of non-matching line = "try again"
  with the percentage, that letter restarts (+1 mistake). Guided finish: stars = min(rules, match stars).
- traceWord traces only letters the child has learned (this item's letter + letters of finished items in
  the section) that have stroke data; the rest of the word is grey and skipped. On every screen one box
  (`.word-box`): the word at its top (current letter boxed), one big letter slate below, one at a time.

## Sound
`Sound.say({ta, en, audio})`: plays `www/audio/<audio>.mp3` if listed in `www/audio/recorded.js`; otherwise Chrome's
speech voice for that language; otherwise (Android app, or no voice) shows the words in a bubble.
Never add a TTS plugin. File names: letter `audio/<section>/<key>.mp3`, word `audio/<section>/word-<key>.mp3`,
phrases as in phrases.js, counting `audio/numbers/count-<n>.mp3`.
After adding/removing recordings or phrases: `npm run checklist` (rewrites `audio-recording-checklist.csv`
and `www/audio/recorded.js`).

## Small letters (`like`)
A small-letter item `{ key: 'small-a', group: 'lower', letter: 'a', like: 'a' }` takes word, picture and
game from the capital with key 'a' (prepareContent in app.js), shows the word in small letters ("apple"),
and uses the capital's recordings (`it.soundKey`). The recording checklist skips `like` items.
The picture game treats A and a as the same first letter.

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
- `tests/trace-engine.js` simulates correct, wobbly, reversed, wrong-order, lifted-finger, skipping and
  off-track tracing on every letter in strokes.js and checks hints and stars. Add a case when fixing a bug.
- Stroke maker: `npm run serve`, then http://localhost:8080/tools/stroke-maker.html ("All letters" = contact sheet).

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
2. Stroke engine + `tools/stroke-maker.html`, Tamil stroke data from `reference/`. **Done (0.2.0)**
   (also English A–Z capitals and 0–9 strokes, lesson back button, word tracing of learned letters only)
3. Full 5-step flow for Tamil vowels (guided tracing, flat SVG pictures). **Done (0.3.0)**
   (also: shape-match percentage, centre lines fitted to the font)
4. Profiles, parent area, WhatsApp, PRIVACY.md. **Done (0.4.0)**
5. English (A–Z, a–z) and numbers in the same flow. **Done (0.5.0)** (26 English pictures in the flat style;
   0.5.1: English font Lexend)
6. Android: Capacitor, icon, splash, offline test, signed .aab.
