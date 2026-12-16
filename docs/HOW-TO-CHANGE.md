# How to change Pattu Learn

Most changes are made in the files in **`www/data/`**. You can open them in Notepad (or VS Code).
Keep the commas, quotes and brackets exactly as they are. After a change:

1. Open a terminal in the project folder and run `npm run sw` (updates the list of files the web version saves
   for offline use), then `npm test`. It tells you if something is missing.
2. Run `npm run serve` and open **http://localhost:8080** in Chrome to try it.
3. Save the change in git: `git add -A` then `git commit -m "what I changed"`.

If anything breaks, `git checkout -- www/data/content.js` (for example) brings back the last saved version.

---

## Add a letter or word
Open `www/data/content.js`. Find the section and copy one line, for example:
```js
{ key: 'aa', group: 'uyir', letter: 'ஆ', word: 'ஆடு', en: 'goat', picture: 'goat.svg' },
```
Change it:
- `key`: a short name in English letters, different from the others in the section (it names the sound files).
- `letter`: the letter to trace. `word`: the picture word. `en`: the English meaning (for you).
- `picture`: the picture's name, for example `'squirrel'` (see "Pictures" below). Until a picture with that
  name exists, the app shows a coloured card with the word. (`'goat.svg'` also works: that drawn file must exist.)
- Optional `more: [{ word: 'அணில்', en: 'squirrel', picture: 'squirrel' }, ...]`: more words for this letter.
  Learn uses only `word`; Play uses all of them. Their recordings are `word-<key>-2.mp3`, `word-<key>-3.mp3` ...
- Optional `game: ['i', 'oo']`: the keys of the wrong pictures in "find the picture".
- A word does not have to start with its letter: சிங்கம் for ங. Then the app colours the letter inside the
  word and asks for "the picture that has ங" instead of "starts with". In the games, another word counts for a
  letter only if the letter is written on its own (ட in ஓடம்) or with ் (ட் in ஒட்டகம்), not with a vowel sign
  (டு in ஆடு is not ட).

Then run `npm run checklist` to add the new recordings to `audio-recording-checklist.csv`.

**Small English letters** are one short line each, for example
`{ key: 'small-a', group: 'lower', letter: 'a', like: 'a' }`. `like: 'a'` means: the same word, picture and
recordings as the capital letter with key `'a'` (the word is shown in small letters: "apple"). So to change the
word or picture of A and a, change only the capital's line.

## Pictures: painted and drawn
Every word can have two pictures with the same name:
- **painted** (soft watercolour, made with ChatGPT): `www/images/paint/<name>.webp`
- **drawn** (simple flat SVG): `www/images/pictures/<name>.svg`
The parent area (Pictures: Painted / Simple) chooses which one comes first; the other is used when the first is
missing. After adding or removing any picture run **`npm run pictures`** (the app only shows pictures in its list,
`www/images/pictures.js`; `npm test` fails when the list is out of date).

### Make the painted pictures with ChatGPT
1. `npm run pictures` also writes **`picture-prompts.md`**: every picture name, its words, and a ready prompt.
   Every prompt has the same style text (taken from the squirrel-and-crow picture), so all pictures match.
2. In ChatGPT attach the squirrel-and-crow picture and say: "Use this picture only for the painting style.
   I will ask for many pictures; keep exactly this style for all of them." Then paste the prompts one by one.
3. Save each picture as PNG with its file name (`squirrel.png`) in the folder **`pictures-png/`** (next to `www/`;
   it is not saved in git, so keep a copy). Ask again if one looks different (photo-like, writing, busy background).
4. Run `npm run pictures` (needs Python with Pillow: `pip install pillow`). It makes 512 x 512 WebP files
   (about 30-60 KB each) in `www/images/paint/`. Then `npm run sw` and `npm test`.
To change the style for all pictures, change `STYLE` in `tools/make-pictures.js`; to change what one picture shows,
its line in `SUBJECT` there.

### Drawn pictures (SVG)
Put the SVG in `www/images/pictures/` with the picture's name, then `npm run pictures`.
All drawn pictures share one style, so new ones should match it:
- a square `viewBox="0 0 120 120"`, the thing filling most of the square;
- flat colours from the same set (red `#E8463A`, orange `#F28C28`, yellow `#FFC83D`, green `#5DB85C`,
  blue `#2F7DE1`, brown `#C08A43`, cream `#FFF3DC`, skin `#B97A50`) and a dark outline (`#2B2240`, 3 wide,
  round corners);
- the whole thing (a whole animal, not only its head), easy to tell apart from the other pictures;
- no text inside the picture, a white or transparent background, kind faces.
Open one of them (for example `mother.svg` or `zebra.svg`) in a text editor and copy its style.

## Change or add a recording
Record an MP3 and save it with the name shown in `audio-recording-checklist.csv`, for example
`www/audio/tamil/aa.mp3` (the letter ஆ) or `www/audio/tamil/word-aa.mp3` (the word ஆடு).
Then run **`npm run checklist`**: the app only plays recordings that are in its list.
The English section is in English only (no Tamil words or voice), so its instructions are recorded in English:
the files that start with `en/` (for example `www/audio/en/phrases/watch.mp3`). To show Tamil there again, remove
`onlyEnglish: true` from the English section in `www/data/content.js`.
Until a recording exists, Chrome uses its own voice, and the Android app shows the words on screen.

**Check how the words are said:** double-click `listen.html` (in the project folder). Touch a word to hear it; right-click
a word that is said wrongly, and it is added to a list at the bottom of the page.

**Many recordings in one go:** record (or make with ElevenLabs) one long MP3 with a clear pause after each word. Write
the file names in the same order in a text file, one per line (`tamil/word-a`). Then run
`python tools/cut-voice.py my-recording.mp3 my-list.txt` and `npm run checklist`. It needs ffmpeg.

## Levels and Practice
Every child has a level (parent area → Change): Seed 3–4, Plant 5–6, Tree 7–8. All of this is in `www/data/skills.js`:
- `LEVELS`: questions in a set, how many answers to choose from, how many pictures in the games, and `words: true`
  (the word is written under each picture).
- `SKILLS`: the list of skills per section. Remove a line to remove a skill; change `level` to move it.
- `SKILL_DATA`: letters that look alike, riddles, groups of pictures.
Run `npm test` after a change: it makes thousands of questions and checks them.

## Play
Home has three paths: **Learn** (the letters and lessons), **Practice** (skills with stars) and **Play** (games, no stars
saved). Games: *Letters and pictures* (touch a letter, then its picture), *Starts with the letter* and, in Tamil,
*Letter inside the word* (touch every picture that fits), and *Find the picture* (hear a word, touch its picture). They use
every word (`word` and `more`) that has a picture. Rounds per game: `config.js` → `games.playRounds`.
Too fast or too slow between rounds: `games.pauseSeconds` (2 = two quiet seconds after the voice; also in Practice).

## Change the order of steps
Open `www/data/flow.js`:
```js
default: ['watch', 'traceLetter', 'meetWord', 'traceWord', { step: 'findPicture', rounds: 3 }],
```
Move the names around, remove one, or change `rounds: 3` to `rounds: 5`.
Steps: `watch`, `traceLetter`, `meetWord`, `traceWord`, `findPicture`, `countObjects`.

One letter can have its own steps: add `flow: ['watch', 'traceLetter']` to its line in `content.js`.

## Switch a step off everywhere
Open `www/data/config.js`, find `steps:` and change `traceWord: true` to `traceWord: false`.

## Switch a section off
In `config.js`, `sections:` → change `english: { on: true, ...}` to `on: false`.

## Change wording
Open `www/data/phrases.js`. Each phrase has Tamil (`ta`), English (`en`) and its sound file (`audio`):
```js
stayOnLine: { ta: 'கோட்டின் மேலே வரையுங்கள்', en: 'Stay on the line', audio: 'phrases/stay-on-line', instruction: true },
```
Change the words between the quotes. **Always use the respectful form (-ங்கள்)** for instructions.
`npm test` will complain if an instruction is missing it. If you change the words, record the sound again.

## Fix the stroke order of a letter
1. Run `npm run serve` and open **http://localhost:8080/tools/stroke-maker.html**.
2. Type the letter, choose the font (Tamil or English), press **Preview** and **▶ Play demo** to check it.
   **All letters** shows every letter at once with its numbered starts and arrows.
3. To change it: press **Draw new strokes** and draw each stroke with your finger or mouse, in order and
   in the right direction (one stroke per touch; a quick tap makes a dot). Press ▶ to check.
4. Copy the line from the box under the letter into `www/data/strokes.js`, replacing that letter's line.
5. Run `npm test`.

You do not need to draw exactly in the middle of the letter: the app moves the dashed line onto the
middle of the font letter by itself. What matters is the order, the direction, and where each stroke
starts and ends.

## The match percentage
**Switched off for now** (`on: false` in `www/data/config.js`, `match`): it is not accurate enough yet.
While it is off, no percentage is shown and a letter is finished only by following the dots.
Put `on: true` to use it again.

After tracing, the child sees how well their drawing matches the letter (for example 87%). The size and
place do not matter: a big letter or one drawn a little to the side still matches. A child who draws the
whole letter well without following the dots also finishes it. Change the rules in `www/data/config.js`,
`match`: `tolerance` (bigger = easier), `pass` (the % needed to finish a letter drawn freely), `stars3`
and `stars2` (the % needed for 3 or 2 stars).

## Which letters are traced in a word
When a child traces a word, only the letters they have already learned are traced (the letter of this
lesson, and letters they finished before in the same section). The other letters are shown in grey.
So in "Goat" a child who has learned only G traces G; later lessons add more.

## Make tracing easier or harder
`config.js` → `tracing:`. `easy` and `normal` each have:
- `trackWidth`: how wide the letter track is (letters are about 60–90 units tall),
- `offTrack`: how far from the dashed line still counts as on the track (bigger = easier),
- `coverage`: only for a letter without stroke data: how much must be coloured in.

`defaultDifficulty: 'normal'` is used until a parent chooses Easy or Normal in the parent area.

## Change the stars
`config.js` → `stars:`. A child always gets at least 1 star.

## Change colours or the app name
`config.js` → `colors:`, `sections:` (one colour per section) and `APP_NAME`.
`colors:` also has the tracing colours (`slate` the white page, `track` the grey letter to trace, `trackEdge`,
`trackTodo` letters still to come, `hint` the soft orange "try here" ring) and `parent` (the parent area's grey-blue).
`colors:` also has the accents: `accent` (purple), `accentDeep` (the Practice card, chosen video chips, the start
screen's name), `star` (stars) and `fruits` (four colours along the bottom of the game cards; the red one is the video seek bar).

## Pattu, the silkworm
Pattu is drawn in code (`www/js/pattu.js`, its movements in `www/css/pattu.css`), so it can crawl, nod, sway its
antennae and blink. When the app starts, Pattu crawls in on a silk thread and the name appears; a tap skips it.
`config.js` → `splash: { on: true, seconds: 2.8 }`: `on: false` = no start screen, `seconds` = how long it stays.
The words under the name are `pattuHello` in `phrases.js`. On the home screen a small Pattu sits beside the name
(a tap makes it hop). Phones set to "reduce motion" see Pattu standing still.
For the app name also change `appName` in `capacitor.config.json` and `name` in `www/manifest.webmanifest`.

## The parent area
On the home screen, **press and hold the small lock (top right) for 3 seconds**. A quick tap only shows a hint, so
children cannot open it by accident. Inside: children (add up to 4, change name and animal, start over, remove),
sound on/off, tracing Easy/Normal, Contact us on WhatsApp, and about and privacy.
- Hold time: `config.js` → `parentHoldSeconds`.
- Most children per phone: `config.js` → `maxProfiles` (4).
- Animal pictures: `config.js` → `AVATARS` (a name and an emoji each; keep the existing names, saved children use them).
- With more than one child, the app asks "யார் விளையாடுகிறீர்கள்? · Who's playing?" when it starts. On the home
  screen, the child's animal at the top left changes the child.

## Videos and screen time
- Add videos: README.md, section "Videos (Watch & Learn)": edit `video-sources.json`, then `npm run videos`, `npm run sw`, `npm test`.
- Tamil titles for videos: `video-overrides.json` (`"title_ta"`). Hide a video: its ID in `"blocked"`.
- Shorts or wide videos from a channel: its `/shorts` or `/videos` link in `video-sources.json`. A video in the wrong
  kind: `"shape": "short"` or `"wide"` in `video-overrides.json`.
- Switch the video page off: `config.js` → `videos: { on: false }`. Screen time off: `screenTime: { on: false }`.
- Limits, warning time, the extra minutes a playing video gets: `config.js` → `screenTime`.
- Quick test of screen time: parent area, hold the version line 3 s (test mode, 1-minute limits).

## Your WhatsApp number
`config.js` → `WHATSAPP_NUMBER`: your number with the country code, digits only, no `+` or spaces
(for example `94771234567`). While it is still `94XXXXXXXXX`, the button says the number is not set yet.
`WHATSAPP_MESSAGE` is the ready-made message; the parent can change it in WhatsApp before sending.
Keep the parents' list private and delete a number when asked: see `PRIVACY.md`.
