# Pattu Learn

An offline learning app for children aged 3–8: Tamil letters, English letters and numbers.
Children trace each letter with a finger, then meet a picture word that starts with it (Learn),
practise 70 skills in three levels (Practice), and play picture games with all the words (Play).
No internet, no accounts, no ads, no data collected.

## Try it on your computer
You need **Node.js** (free, from nodejs.org). In this folder:
```
npm run serve
```
then open **http://localhost:8080** in Chrome. To see it like a phone: press F12, then the phone icon (device mode).

## Check for mistakes
```
npm test
```

## Recordings
`audio-recording-checklist.csv` lists every sound the app needs (open it in Excel). Save MP3s with those names in
`www/audio/`, then run `npm run checklist`.

## Changing things
See **docs/HOW-TO-CHANGE.md**. For Claude Code, see **CLAUDE.md**.

## Online version (GitHub Pages)
Every push to `master` publishes `www/` to https://kugaa14.github.io/pattu-learn/
(`.github/workflows/pages.yml`). One-time setup: on GitHub, Settings → Pages → Source: **GitHub Actions**.
Progress there is saved in that browser only.
Netlify works too: `netlify.toml` tells it to publish the `www` folder (its only build step is `node tools/make-sw.js`).

### Install it like an app (PWA), works offline
Open the online version in **Chrome on Android**, wait a few seconds, then menu ⋮ → **Install app** (or "Add to
Home screen"). On the first visit the app saves all its files (about 8 MB), so it then works with no internet.
iPhone: Safari → Share → Add to Home Screen.
- `www/sw.js` (the service worker) is made by `npm run sw` from the files in `www/`; `npm test` fails if it is out
  of date, and GitHub/Netlify re-make it when publishing. A new version reaches phones on their next online visit.
- Icons: `www/icons/`, Pattu the silkworm's face (made by `python tools/make-icons.py`, needs Pillow).
- On `localhost` the worker is off (so changes show at once); add `?sw=1` to the address to test it.

## Videos (Watch & Learn)
The video page plays YouTube videos that **you** choose. They are listed in `video-sources.json` (next to `www/`).
After every change run `npm run videos`, then `npm run sw` and `npm test`. The app only reads `www/data/videos.js`.
Entries with `"sample": true` are examples with fake IDs and are skipped.

**One YouTube video (or Short)**
1. Copy the link (Share > Copy link). Any form works: `watch?v=`, `youtu.be/`, `/shorts/`.
2. In `video-sources.json` add `{ "type": "youtube-video", "url": "<link>", "subject": "rhymes", "language": "ta", "ageMin": 3, "ageMax": 6 }`.
3. Run `npm run videos`.

**A playlist**
1. Open the playlist and copy its link (it has `list=PL...`).
2. Add `{ "type": "youtube-playlist", "url": "<link>", "subject": "...", "language": "...", "ageMin": 3, "ageMax": 8 }`.
3. Run `npm run videos`. Without an API key you get the latest ~15 videos (see below for all).

**A channel**
1. Copy the channel link (`youtube.com/@name`) or its ID (`UC...`).
2. Add `{ "type": "youtube-channel", "url": "<link>", "subject": "...", "language": "...", "max": 30 }`.
   Only the channel's Shorts: use its `/shorts` link (or add `"shorts": true`). Only its ordinary (wide) videos: its
   `/videos` link (or `"shorts": false`). Add `"maxMinutes": 15` to leave out long videos (needs the API key below).
   `"skip": "Spanish|Webinar"` leaves out videos whose title has one of those words; `"only": ["<id>", ...]` keeps just those videos.
   **Which channels are in the app?** Every `npm run videos` prints the channels with their number of videos and writes
   `VIDEO-CHANNELS.md` (each channel, every video title with its link and ID). Parents see the channel list in the
   parent area > Videos.
3. Run `npm run videos`. If the script cannot find the channel's ID it says so: then put the `UC...` ID as the url
   (YouTube: the channel's About > Share channel > Copy channel ID). Live streams are left out (add `"live": true` to keep them).

- **Two kinds of video.** Shorts (tall, 9:16) play in a swipe feed; wide videos (16:9) play in a player with "up next" below,
  and fill the screen when the phone is turned (or with the ⛶ button). `npm run videos` finds out which kind each video is;
  put `"shape": "short"` or `"shape": "wide"` on a source or in `video-overrides.json` if it is wrong.
- `"guess": true` on a playlist or channel: subject and language are guessed from each title (count → numbers, ABC/phonics →
  english-letters, song → rhymes, Tamil letters in the title → Tamil). `"items"` still wins.
- `subject`: tamil-letters, english-letters, numbers, shapes, colours, rhymes or other. `language`: ta, en or both.
  Inside a playlist or channel, change single videos with `"items": { "<video ID>": { "subject": "colours" } }`.
- **Your own changes** (Tamil titles, subject fixes) go in `video-overrides.json`; `npm run videos` never changes that file.
  `"blocked": ["<video ID or link>"]` hides a video for good.
- **All videos of a playlist or channel (optional):** copy `.env.example` to `.env` and put a free YouTube Data API key in it
  (Google Cloud Console > new project > enable "YouTube Data API v3" > Credentials > Create API key). `.env` is never saved in git.
- Watch every video yourself before adding it: the app only stops children from leaving to YouTube, it does not judge the content.

## Screen time
In the parent area: a daily limit for the whole app and one for videos only (both can be set; the video limit is never
more than the whole-app one), play time before a break, break length, allowed hours, YouTube on/off and the ages of the videos. Today's minutes and the last 7 days are shown there too.
A child who reaches a limit sees a calm rest screen; only a grown-up can open it again (hold the lock 3 s, then a sum).
**Quick test:** in the parent area hold the version line ("Pattu Learn · ...") for 3 seconds: test mode adds 1- and 2-minute
limits and a 1-minute break, warns 30 s before the end and lets a playing video run on for only 30 s. Hold it again to switch it off.

**Remove these features:** set `videos: { on: false }` and/or `screenTime: { on: false }` in `www/data/config.js`.
To take them out completely: `git revert` the merge commit "Watch & Learn and screen time".

## Parent area and privacy
Hold the small lock on the home screen for 3 seconds. Put your WhatsApp number in `www/data/config.js`
(`WHATSAPP_NUMBER`). The app collects and sends no data (the video page plays videos from YouTube): see [PRIVACY.md](PRIVACY.md).

## Android app
Coming in Phase 6 (Capacitor setup, icon, signed .aab, step-by-step for Windows).

## Folders
- `www/`: the app itself (`www/data/` is what you edit)
- `reference/`: the Tamil tracing PDFs (stroke order source)
- `tools/`, `tests/`: helpers for building and checking (not in the app)

## Licences
Fonts: Noto Sans Tamil, Lexend, Baloo Thambi 2, SIL Open Font License (`www/fonts/OFL-*.txt`).
