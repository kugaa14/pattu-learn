# Pattu Learn

An offline learning app for children aged 3–8: Tamil letters, English letters and numbers.
Children trace each letter with a finger, then meet a picture word that starts with it.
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
Netlify works too: `netlify.toml` tells it to publish the `www` folder with no build command.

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
Fonts: Noto Sans Tamil, Andika, Baloo Thambi 2, SIL Open Font License (`www/fonts/OFL-*.txt`).
