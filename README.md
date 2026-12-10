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
- Icons: `www/icons/` (made by `python tools/make-icons.py`, needs Pillow).
- On `localhost` the worker is off (so changes show at once); add `?sw=1` to the address to test it.

## Parent area and privacy
Hold the small lock on the home screen for 3 seconds. Put your WhatsApp number in `www/data/config.js`
(`WHATSAPP_NUMBER`). The app collects and sends no data: see [PRIVACY.md](PRIVACY.md).

## Android app
Coming in Phase 6 (Capacitor setup, icon, signed .aab, step-by-step for Windows).

## Folders
- `www/`: the app itself (`www/data/` is what you edit)
- `reference/`: the Tamil tracing PDFs (stroke order source)
- `tools/`, `tests/`: helpers for building and checking (not in the app)

## Licences
Fonts: Noto Sans Tamil, Lexend, Baloo Thambi 2, SIL Open Font License (`www/fonts/OFL-*.txt`).
