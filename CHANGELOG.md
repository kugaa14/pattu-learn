# Changelog

Each release: date, version, what changed. Android `versionCode` goes up by 1 every release.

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
