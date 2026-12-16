# Changelog

Each release: date, version, what changed. Android `versionCode` goes up by 1 every release.

## 0.9.0 (versionCode 24) - 2026-12-12
- **Pattu the silkworm:** a start screen where Pattu crawls in on a silk thread, then "Pattu Learn" and
  "பட்டுடன் கற்போம்" appear (about 3 seconds, a tap skips it; `CONFIG.splash`). A small Pattu beside the name on the
  home screen nods and blinks, and hops when tapped. Drawn in code, no picture file; still for "reduce motion".
- **Home cards match:** each has an icon in a round badge (✏️ Learn, the level's plant for Practice, 🧩 Play,
  📺 Watch), the same title size on every card, and new colours (orange, purple, green, blue, softly shaded). On phones
  they are wide rows (icon beside the words) so every title fits on one line; tablets and computers keep big tiles.
  Cards side by side anywhere (sections, skills, games) now share one title size.
- **Khan Academy Kids videos:** 22 wide (stories read aloud, feelings, Camp Khan Kids) and 9 Shorts; their adverts,
  talks for parents and Spanish videos are left out (new source options `skip` and `only`).
- **Which channels:** each video now keeps its channel name; `npm run videos` lists the channels and writes
  `VIDEO-CHANNELS.md`; the parent area's Videos tab shows "Channels the videos come from" with counts.
- **Tracing page:** white, with the letter to trace in light grey (`#D9D4CC`), so the child's coloured line stands out;
  the navy dashed path and arrows stay. A wrong touch shows a soft orange ring (was red).
- **Parent area in grey-blue** (`#5C6B7A` and a pale grey-blue page) so it looks grown-up and children are not drawn
  to it; the children's yellow comes back on leaving.
- **Updates show at once (web version):** the installed app looks for a new version each time it comes to the front
  and reloads itself into it on a menu screen (never during a lesson, game, question, video or the parent area).
  Before, a change showed only on the second opening.
- **App icon:** Pattu the silkworm's face on the yellow square (was a coral அ); `python tools/make-icons.py` draws it
  with the same shapes and colours as the Pattu in the app.
- **Pictures first:** home card icons are the biggest thing on each card (about 62 px on phones, sized by the screen
  height so a small phone still shows all four cards), a bigger Pattu beside the name, a bigger child picture at the top,
  video tab icons 32 px.
- **Same look on every screen:** every page title has one size and the dark blue colour (the Watch title was orange and
  smaller). Section colours are now orange (Tamil), blue (English) and green (Numbers), the home cards' family, and the
  section cards have the same soft shade. The screen-time chart and the confetti use the same colours.
- **New accent colours** (`CONFIG.colors`): purple for the Practice card, chosen video chips and the start screen name,
  banana yellow stars, fruit colours along the game cards, apple red seek bar. Background, text and section colours stay.
- **Watch & Learn, two kinds of video:** Shorts (tall, swipe up and down) and wide videos (a player with "up next" below;
  turning the phone fills the screen, ⛶ does it too and turns the video when the phone stays upright). A new list page:
  subject and language chips in one row, a row of Shorts, big video cards with their length, tabs at the bottom
  (Videos first, Shorts, Favourites). No words over a playing video: a tap shows the title, play/pause and the seek bar
  for 4 seconds. `npm run videos` marks each video short or wide (channel `/shorts` and `/videos` links) and can leave out
  long ones (`maxMinutes`). A wide video opens full screen and sideways; in full screen a tap also shows a row of
  other videos to choose from. Smaller page title. 29 wide videos added (english_jar, Viji for Littles), and 13 Animanimals cartoons (a playlist).
- **Fixes:** every video starts from the beginning; the "Go to the home screen" button on the rest screen works
  again (the lock's ring was lying over it); holding the lock shows a big lock with a green ring filling in the middle of the
  screen (the finger hides the small lock in the corner), with "hold for 3 seconds".
- **Tracing 4, 6, 9:** 9 is one smooth line as in the worksheets (from where the bowl meets the tail, left along
  the bottom, round, then straight down the tail; no corner, spike or flat piece); 6 goes down, round the bowl and closes on its left stroke (no end sticking out); 4's
  crossbar is straight where it meets the slanted line. `node tools/make-english.js 4 6 9` rewrites only those.
- **Seek bar:** under each video, drag to go forward or back (shows 0:12 / 0:27); the video keeps playing.
- **Two daily limits together:** Time limits has "Whole app" and "Videos only" (both can be set); the video limit
  can never be more than the whole-app one (it is lowered with it). The old "the limit is for" switch is gone: a saved
  "videos only" limit becomes the videos-only limit.
- **Time limits:** − and + change the minutes by 1 (hold to keep changing); the slider moves by 1 minute too.
- **Parent area:** white cards, smaller Tamil text, tabs that slide sideways on small phones.
- **Watch & Learn:** a fourth home card with YouTube videos chosen by the parent (`video-sources.json`, `npm run videos`):
  big filter tiles (Tamil, English, Numbers, Shapes, Rhymes, Favourites; language), a Shorts-style feed (swipe up/down,
  9:16, starts muted with "tap for sound", plays the next one by itself), replay and favourite buttons. The YouTube
  player cannot be tapped through and cannot open YouTube; nothing else may leave the app either (js/safety.js).
- **Screen time** in the parent area: daily limit (whole app or videos only), separate video limit, breaks, allowed hours,
  YouTube on/off, ages; today's minutes and the last 7 days. Gentle warning, break / rest / bedtime screens; only a
  grown-up opens them again (hold the lock, then a sum). Test mode: hold the version line in the parent area 3 s.
- Both can be switched off in `config.js` (`videos.on`, `screenTime.on`). Privacy policy updated for YouTube.
- Videos: Shorts from Lucas & Friends, English Jar, English Funs and Viji for Littles (`/shorts` links take only Shorts).
- Top tiles renamed "Tamil letters" / "English letters" (the second row is the spoken language). Videos are mixed
  each time the app starts: channels take turns, so one channel's videos do not all come together.
- Parent area in tabs (Children · Screen time · Videos · Settings · About) with today at a glance on top.
- WhatsApp number set: +94 74 391 1193.
- Time limits: each shows its value; tapping it opens a dialog with − / slider / + (5-minute steps), Set, Update, Turn off.
- Instagram reels were left out on purpose (Instagram is for ages 13+; a risk for Google Play's Families rules).

## 0.8.1 (versionCode 23) - 2026-12-11
- 47 painted pictures for the new consonant words: they are now in the games. Still to paint: கள்ளி, பாடசாலை.

## 0.8.0 (versionCode 22) - 2026-12-11
- 55 more words for the 18 Tamil consonants (2-4 each), with Tamil recordings. 6 have a picture already (பட்டம், நட்சத்திரம்,
  பசு, நாய், வாழைப்பழம், மீன்); the other 49 come into the games when their picture is added (`picture-prompts.md`).
- Pictures that could be mixed up (ripe and green mango, boat and ship...) are no longer shown together in the games either.

## 0.7.1 (versionCode 21) - 2026-12-11
- Games and questions no longer rush on: the word and the praise are said to the end, then there are 2 quiet seconds
  to look at the right answer (`config.js` → `games.pauseSeconds`). › goes on at once.

## 0.7.0 (versionCode 20) - 2026-12-10
Levels, Practice, and a Tamil voice.
- **Levels:** every child has a level: 🌱 Seed (3–4), 🌿 Plant (5–6), 🌳 Tree (7–8). Set it in the parent area.
- **Practice** (third button on the home screen): 70 skills in Tamil, English and numbers, by level. Questions get
  a little harder after 3 right answers and easier after a mistake. Up to 3 stars per skill; progress per child
  in the parent area.
- **Starts with / inside are separate** in Tamil: two games and two skills, each with its own instruction and a
  picture of where the letter is (first box, or middle box). New skill: is the letter first, in the middle or last?
- Levels 1 and 2 show the word under every picture. After a right picture, the game says when there is another one.
- ‹ and › in games and questions: go back, or go on without finishing. › in lessons too.
- **Tamil voice:** 204 recordings (letters, words, numbers, instructions, riddles), made with ElevenLabs.
  `listen.html` plays them all, to check the pronunciation. `tools/cut-voice.py` cuts one long recording into files.
- Clear buttons at the top: ← goes one screen back, 🏠 (right) goes to the first screen.
- Long words on cards (கண்டுபிடியுங்கள்) get smaller until they fit.
- Games and questions measure the screen, so everything fits and the pictures are as big as possible.

## 0.6.2 (versionCode 19) - 2026-12-10
- Painted pictures for every word (70), with a transparent background. The simple drawn pictures stay: parent area,
  Pictures: Simple. Number 6 counts lotus flowers.
- `npm run pictures` now cuts each picture to its subject and centres it, so all are the same size, and removes haze.

## 0.6.1 (versionCode 18) - 2026-12-08
- Letter matching is stricter: a word has a Tamil letter only when the letter is written on its own (ட in குடம்,
  ஓடம்) or with pulli (ட் in ஒட்டகம்), not with a vowel sign (டு in ஆடு is not ட). Each letter's own words
  in content.js (இலை for ல) still count. Such words are never shown as wrong pictures either.
- Picture tools: `node tools/codex-pictures.js` makes the painted pictures with the Codex CLI (transparent
  background, style from `pictures-png/_style.png`); `npm run pictures` keeps the transparency.

## 0.6.0 (versionCode 17) - 2026-12-07
Two paths: Learn and Play. Tamil consonants. Painted pictures.
- Home: two big buttons, **Learn** (the sections, letters and lessons as before) and **Play**.
- Play: choose Tamil or English, then a game: *Letters and pictures* (touch a letter, then its picture),
  *Picture box* (touch every picture that starts with, or has, the letter), *Find the picture* (hear a word,
  touch its picture). 5 rounds, cheering, "Play again". No stars are saved.
- Tamil: 18 consonants (க ங ச ஞ ட ண த ந ப ம ய ர ல வ ழ ள ற ன) with their words, and more words for the
  vowels (`more` in content.js: அணில், அரிசி, ஆமை, ஆறு ...). Learn uses one word per letter; Play uses all.
- A word that only has its letter inside (சிங்கம் for ங): the letter is coloured inside the word, and the
  picture game asks for "the picture that has ங".
- Pictures: painted (watercolour, made with ChatGPT) or simple drawn SVGs, chosen in the parent area.
  `npm run pictures` turns ChatGPT PNGs (`pictures-png/`) into small WebP files and writes `picture-prompts.md`
  (one prompt per picture, all in the same style). Words without a picture yet show a coloured card.
- New recordings in the checklist: the new words, the Play instructions, "the picture that has ...".

## 0.5.8 (versionCode 16) - 2026-12-07
Better on big screens (web version) and every screen size.
- Letter grid: tiles keep one size and the grid sits in the middle (at most 13 a row: A-M, N-Z); a short last
  row is centred.
- The Next button never covers the letter: on a phone or tablet held upright there is room for it under the
  letter; on wide screens and phones turned sideways it sits in the bottom right corner.
- Trace the word: when it is finished the whole word is shown big (the traced letters in colour) instead of an
  empty box.

## 0.5.7 (versionCode 15) - 2026-12-07
Pictures: one style for all.
- Redrawn: zebra (the whole animal, not only the head), camel (thicker legs and neck, a red saddle cloth),
  jackfruit (with a cut piece showing the yellow fruit inside), queen (a blue gown, red cape and sceptre, so she
  does not look like the mother).
- I is now "Ice cream" (new picture), as in the English tracing workbook; "Ink" is removed.
- Trace the word: a two-word name keeps its gap in the word at the top ("Ice cream").
- HOW-TO-CHANGE: the picture style rules (colours, outline, whole objects).

## 0.5.6 (versionCode 14) - 2026-12-07
The English section is in English only.
- In the English letter list and English lessons, every label, hint and spoken instruction is English only
  ("Watch carefully", "Trace the letter", "Next", hints, praise). Tamil and Numbers stay Tamil + English.
- Set per section: `onlyEnglish: true` in content.js.
- English instruction recordings are new rows in the checklist (files `en/...`); until they are recorded,
  Chrome says them with an English voice.

## 0.5.5 (versionCode 13) - 2026-12-07
Small a, d, g, q: the "c" meets the stem smoothly.
- The bowl is measured from Lexend Bold (it is a little taller than before), so the line is in the middle all round.
- The "c" starts and ends where the bowl runs into the stem, and is carried on in its own direction until it
  touches the middle of the stem: no gap, and no round end sticking out of the stem.

## 0.5.4 (versionCode 12) - 2026-12-07
Every finished letter now looks like the real letter (checked on all 93 letters, drawn as the child sees them).
- Straight strokes (stems, bars, slants) stay one straight line in the middle of the letter (the stem of a was bent).
- Straight strokes that meet, meet exactly: the points of A, M, N, V, W; k and K; the bars of E, F, H, T.
- a, d, g, q: the "c" now runs all the way to the stem at the top and the bottom.
- Stroke ends stay just inside the letter: ends that went past it are cut back (Tamil அ, ஆ, ஈ), ends that
  stopped short are carried on to the end of the letter.
- 9: the tail curves down to the left like the Lexend 9.

## 0.5.3 (versionCode 11) - 2026-12-07
English stroke order now follows the English tracing workbook (English writing.pdf).
- a, d, g, q: first a "c" (from the top right, round to the bottom), then the stem.
- One stroke per straight line, numbered as in the workbook: B (3), G (2: curve, then the bar to the left),
  K and k (3), L (2), M (4), V and v (2: down, then up), W and w (4: down, up, down, up), Y (3), Z and z (3).
- Where two strokes start at the same place, the number of the next stroke is drawn on top.
- All 93 letters checked again: a correct trace gets 3 stars with no mistakes.

## 0.5.2 (versionCode 10) - 2026-12-07
Tracing lines that left parts of a letter out, checked on every letter.
- Closed loops (O, o, 0, the bowl of Q and of a d g q) were squashed to one point when the line was fitted to
  the font; they now run all the way round.
- Small a, d, g, q: the bowl is a full circle, so the top next to the stem is traced too.
- Lexend shapes: 3 has a flat top (bar, slant, bowl); W's middle goes up to the top.
- The dashed line is now exactly in the middle between the two outline edges, as a smooth curve (it used to
  wobble in thick round parts, e.g. the bowl of a). Where two parts join, it keeps the shape of the stroke data.
- Tamil க, ங, த: short strokes had been turned into tap-dots by the one-time generator; they are strokes again
  (taken from the reference data). Only ஃ keeps its three dots.
- Checked every letter (all 93): the middle of the letter is covered, the line stays on the letter, and a
  correct trace gets 3 stars.
- Web version is now an installable app (PWA) that works offline: app icons (அ on yellow), `www/sw.js` saves
  all files on the first visit (`npm run sw`; `npm test` checks it is up to date; GitHub/Netlify re-make it).
  Not used inside the Android app.

## 0.5.1 (versionCode 9) - 2026-12-07
English font changed to Lexend (SIL OFL), a clear, child-friendly print font; Andika removed.
- All English stroke data (A–Z, a–z, 0–9) regenerated for Lexend by `tools/make-english.js` (replaces
  make-lowercase.js). Lexend's I has bars (3 strokes), J has a top bar and 1 has a foot (2 strokes each).
- Checked every English letter and digit: the line sits inside the letter and a correct trace gets 3 stars.

## 0.5.0 (versionCode 8) - 2026-12-07
Phase 5: English small letters and new English pictures.
- Small letters a–z in the English section (a new "சிறிய எழுத்துகள் · Small letters" group), with the same
  5-step flow. Stroke order is school print order, fitted to the Andika font (school-style a and g). Every small
  letter was checked: the line sits inside the letter and a correct trace gets 3 stars.
- A small letter shares its capital's word, picture and recordings (`like: 'a'` in content.js); its word is shown
  in small letters ("apple"), so word tracing can trace small letters the child has learned.
- 26 pictures in the flat colour style: 12 new (apple, dog, ink, nest, orange, queen, rabbit, van, watch,
  xylophone, yo-yo, zebra) and 14 redrawn (banana, cow, egg, fish, hen, jackfruit, kite, lotus, mango, pot, star,
  tuk-tuk, umbrella, flower). Every English letter now has a picture; the counting game uses the new ones.
- Numbers 0–9 keep their flow: watch, trace, count the objects.

## 0.4.0 (versionCode 7) - 2026-12-07
Phase 4: children, parent area, WhatsApp contact, privacy page.
- Up to 4 children on one phone, each with an animal picture, an optional first name and their own progress.
  With more than one child the app asks "யார் விளையாடுகிறீர்கள்? · Who's playing?" at the start; the animal at the
  top of the home screen changes the child.
- Parent area: hold the small lock for 3 seconds (a quick tap only shows a hint). Add, change, start over or remove
  a child; sound on/off; tracing Easy/Normal; Contact us on WhatsApp; about and privacy.
- WhatsApp: opens a ready-made message to `WHATSAPP_NUMBER` (still the placeholder); the number is shown too in case
  WhatsApp is not installed. The note says the number is only used to share new lessons.
- New `PRIVACY.md` (Tamil + English): no data collected, progress only on the phone, WhatsApp optional and started by
  the parent; owner's duties under Sri Lanka's Personal Data Protection Act (from 1 January 2027).

## 0.3.0 (versionCode 6) - 2026-12-07
Phase 3: the 5-step flow for the Tamil vowels.
- Shape match switched off for now (`CONFIG.match.on`): no percentage after tracing; letters finish by
  following the dots; stars from the tracing rules. A better matching method will come later.
- After a step, the stars take the place of the instruction at the top, so they never cover the letter;
  on a sideways phone the Next button sits in the bottom-right corner.
- New flat colour pictures in one style for all 12 vowel words: அம்மா (mother), ஆடு (goat), இலை (leaf),
  ஈ (fly), உப்பு (salt), ஊசி (needle), எலி (mouse), ஏணி (ladder), ஐந்து (an open hand, five fingers),
  ஒட்டகம் (camel), ஓடம் (sailing boat), ஔவை (an old woman with a walking stick).
  The goat, leaf and boat replace the old black-and-white drawings (English Goat and number 7 use them too).
- Trace the word: a soft coloured box shows which letter to trace now.
- Find the picture: the round dots sit under the instruction (the Next button covered them); the spoken
  instruction no longer also pops up as a text bubble over the same words.
- Trace the word on a phone held upright: the word is shown in a strip at the top (current letter boxed,
  finished letters coloured) and each learned letter is traced big, one after another. Wide screens
  (landscape, tablets on their side) still trace the whole word on one line. Word stars = the lowest letter's.
- Stars and the match percentage sit in the middle of the screen (they covered the instruction on phones).
- Smaller numbered dots on small letters (word tracing on a phone).

## 0.2.3 (versionCode 5) - 2026-12-07
- Shape match: after tracing, the child's own drawing is compared with the letter and the result shows a
  percentage ("பொருத்தம் 87% / Match 87%"). Size and position do not matter: a big ஆ, a small one or one
  drawn a little to the side still matches (`StrokeCore.shapeScore`, settings in `CONFIG.match`).
- A child who draws the whole letter without following the dots now finishes it when the match is at least
  70% and every stroke and dot of the letter is drawn; stars come from the match (90% = 3, 80% = 2).
  A whole letter's worth of scribble that does not match says the percentage and "try again".
- Following the dots: stars as before, but never more than the match deserves.
- Fixed: the line could sit near the inside edge of a curve (e.g. the bottom of அ). The centre line was
  sometimes fitted before the Tamil font had loaded and then kept; now it is kept only once the font is
  loaded (the stroke maker also loads the fonts first). Checked on all 67 letters: the line is in the middle.
- In wide places where parts of a letter join (e.g. beside the loop of அ) the line keeps the shape of the
  stroke data and only keeps half a stroke width from every edge, instead of hugging one side.
- Round loops (அ, ஆ, இ, எ, ஒ ...): the start point sits on the returning line, so the dashed circle is closed
  at the number 1.
- Sharp corners (M, W, ஈ) are placed where the two centred sides meet.
- Smoother paths and dot movement in every letter: curves use centripetal Catmull-Rom (no bulge where a
  short and a long segment meet, e.g. the bend at the bottom of ஊ); the fitted centre line drops pixel
  wiggles (only the points that matter are kept). The Watch demo draws the same thin line as the child,
  without per-frame clipping (smoother on cheap phones); the child's line is clipped once per frame.
- Numbered start dots are drawn above the coloured line, so the line never hides a number.
- The child's line is thinner (about a third of the letter's stroke), so touching the start dot makes a
  small dot where the finger is, not a big blob.
- When the finger is lifted mid-stroke, the "carry on here" point is a small white ring with a smaller glow,
  not an orange blob in the ink colour (it looked like ink spreading outside the letter).
- An old hint no longer covers the result; turning the phone after finishing keeps the letter finished.

## 0.2.2 (versionCode 4) - 2026-12-07
- The dashed line now runs down the middle of the font letter, with sharp corners where the font has them
  (e.g. ஈ). The app fits the stroke data to the font glyph when a letter is shown (`fitStrokes` in trace.js);
  order, start points and directions still come from strokes.js.
- Find the picture: the three cards fit on a narrow phone (the ஆடு picture was squeezed to a dot).

## 0.2.1 (versionCode 3) - 2026-12-07
- The tracing track is now the real letter from the font (Noto Sans Tamil / Andika), with smooth edges,
  exactly like the printed tracing pages; the dashed line, numbers and arrows sit on top.
- The child sees their own line: coloured inside the letter, grey only where it goes outside.
  (Before, the app painted a perfect fill instead of the child's line.)
- ஃ is shown whole; English I is one down stroke (Andika's I has no bars).

## 0.2.0 (versionCode 2) - 2026-12-07
Phase 2: guided tracing with stroke order (fixes "finished before it was traced" and scribbles getting 3 stars).
- New stroke engine (`www/js/stroke-core.js`): follow each stroke in order and direction; progress only moves
  forward; lifting the finger keeps progress and the stop point blinks; hints for wrong stroke, wrong end,
  wrong place and going off the line; stars by the rules in config.js.
- The letter shows a wide track with a dashed centre line, numbered start dots and arrows, like the PDFs.
- Watch step: an animated dot demonstrates the strokes in order (touch to replay).
- Stroke data for 31 Tamil letters (12 vowels, ஃ, 18 consonants) converted from the tracing PDFs' data;
  English A–Z capitals and numbers 0–9 in school print order. ஃ's dots are tapped.
- Word tracing: only letters the child has learned are traced; the others are grey.
- Word tracing on every screen: one box with the word at its top and one big letter to trace below.
  The word keeps its normal letter spacing; only the letter being written gets space around its box.
- Lesson end screen: the stars sit above the letter (they covered it on phones); fits a sideways phone.
- Back button (‹) in lessons: goes to the previous step.
- Letter and word sounds no longer pop up as text over the screen when no voice is available.
- `tools/stroke-maker.html`: preview, contact sheet of all letters, and drawing new strokes.
- Tests: simulated tracing of every letter (correct, reversed, wrong order, lifted finger, off track).

## 0.1.0 (versionCode 1) - 2026-12-07
Phase 1: the project structure.
- New project built from scratch (no earlier prototype was found).
- `www/` with `data/` (config, flow, content, phrases, strokes), `activities/` (one file per step), `js/` engine,
  bundled fonts (Noto Sans Tamil, Andika, Baloo Thambi 2), pictures, audio folders.
- Lesson player runs the steps from `flow.js`, with a row of dots, Next button, stars and confetti.
- Activities, first versions: watch, traceLetter (free tracing), meetWord, traceWord (free tracing),
  findPicture (3 rounds), countObjects.
- Content: 12 Tamil vowels, English A–Z, numbers 0–9.
- Progress saved per child and letter, with `dataVersion` and migration.
- Sound: recordings, else Chrome's voice, else the words on screen; chimes and pops made in code.
- `audio-recording-checklist.csv` made from the data (`npm run checklist`).
- Tests: data checks, respectful-Tamil check, storage migration (`npm test`).
- Docs: CLAUDE.md, docs/HOW-TO-CHANGE.md, README.md.
