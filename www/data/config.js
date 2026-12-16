// Pattu Learn: everything you may want to tune lives here.
// After changing this file, reload the app (Chrome) or rebuild (Android).
window.CONFIG = {
  // App name: used on the home screen and page title.
  // (Also change "appName" in capacitor.config.json and "name" in www/manifest.webmanifest.)
  APP_NAME: 'Pattu Learn',
  VERSION: '0.9.0',

  // Your WhatsApp number in international format, digits only (94 = Sri Lanka).
  WHATSAPP_NUMBER: '94743911193',
  // The ready-made message the parent sends (they can change it in WhatsApp before sending).
  WHATSAPP_MESSAGE: 'வணக்கம்! Pattu Learn பெற்றோர் பட்டியலில் என்னைச் சேர்க்கவும். பெயர்: ___\n' +
                    "Hello! Please add me to the Pattu Learn parents' list. Name: ___",

  // Children on one device (each has their own progress), and their animal pictures.
  maxProfiles: 4,
  AVATARS: { elephant: '🐘', cat: '🐱', dog: '🐶', rabbit: '🐰', fish: '🐟', turtle: '🐢', monkey: '🐒', chick: '🐥' },

  // Parent area: hold the lock this many seconds to open it (parental gate).
  parentHoldSeconds: 3,

  // Sections: switch one off with on: false. Colours are used for cards and the drawing ink.
  sections: {
    tamil:   { on: true, color: '#E8590C' },   // orange   (the same family as the home cards)
    english: { on: true, color: '#1C7ED6' },   // blue
    numbers: { on: true, color: '#2B9348' },   // green
  },

  // Switch a step off everywhere (it is skipped in every flow), e.g. traceWord: false
  steps: {
    watch: true, traceLetter: true, meetWord: true, traceWord: true,
    findPicture: true, countObjects: true,
  },

  colors: {
    background: '#FFE27A',   // sunny yellow
    ink: '#1B2F6B',          // deep blue text
    // tracing: a white page, the letter to trace in light grey (the child's coloured line stands out on it)
    slate: '#FFFFFF',
    track: '#D9D4CC',        // the guide letter
    trackEdge: '#C4BDB1',    // its edge, a little darker
    trackTodo: '#ECE8E2',    // letters of the word still to come
    hint: '#FFA94D',         // "try here": a soft orange ring, never red
    parent: '#5C6B7A',       // the parent area: muted grey-blue, so it looks grown-up
    // accents (from the colourful reel the owner liked): purple, stars, and fruit colours for the game cards
    accent: '#7858F8',       // purple: big titles
    accentDeep: '#5B3FD9',   // darker purple: under white text (easy to read)
    star: '#F8B000',         // banana yellow: stars
    fruits: ['#F89000', '#70A058', '#48A8D8', '#E02020'],   // orange, leaf green, sky blue, apple red
  },

  // Start screen: Pattu the silkworm crawls in (js/pattu.js). on: false = no start screen.
  splash: { on: true, seconds: 2.8 },

  // Tracing difficulty. The parent area chooses which one is used.
  tracing: {
    defaultDifficulty: 'normal',
    easy:   { trackWidth: 15, offTrack: 1.9, coverage: 0.55, brush: 1.0 },
    normal: { trackWidth: 11, offTrack: 1.5, coverage: 0.70, brush: 0.85 },
    // trackWidth = width of the letter track (grid units; the letters are about 60-90 units tall)
    // offTrack   = how far from the centre line still counts as on the track (x half the track width)
    // coverage   = only for a letter with no stroke data yet: how much must be coloured in
    // brush      = (no longer used)
  },

  // Star rules (1 to 3 stars, never 0).
  stars: {
    offTrackLose1: 0.20,      // more than 20% of the drawing off the track: lose 1 star
    offTrackLose2: 0.40,      // more than 40% off the track: lose 1 more
    mistakesLose2: 3,         // 3 or more mistakes: lose 1 more
  },

  // Shape match: the child's drawing is compared with the letter (size and position do not matter)
  // and gets a percentage. Shown after tracing. A child who draws the whole letter well without
  // following the dots still finishes the letter if the match is at least `pass`.
  // OFF for now (on: false): no percentage, letters finish only by following the dots.
  match: {
    on: false,                // true = use the shape match
    tolerance: 0.05,          // how close counts as "on the letter" (part of the letter's size; bigger = easier)
    pass: 70,                 // % needed to finish a letter drawn freely
    stars3: 90,               // % for 3 stars (free drawing), 80 for 2, otherwise 1
    stars2: 80,
  },

  games: {
    findPictureRounds: 3,
    findPictureChoices: 3,
    playRounds: 5,            // rounds in each Play game
    pauseSeconds: 2,          // quiet time to look at the right answer (after the voice) before the next one
  },

  // "Watch & Learn" (YouTube videos, needs the internet) and screen time. false = the feature is gone from the app:
  // no home card, no route, no parent panel. The list of videos: video-sources.json, then  npm run videos.
  videos: { on: true },
  screenTime: {
    on: true,
    warnMinutes: 2,        // gentle warning before the time is up
    graceMinutes: 3,       // a video that is playing may finish, at most this much longer
    activeSeconds: 60,     // time counts while a video plays, or for this long after the last touch
    dailyChoices: [0, 15, 30, 45, 60, 90],    // minutes, 0 = off (the parent can also set another number)
    sessionChoices: [0, 10, 15, 20, 30],
    breakChoices: [5, 10],
  },

  // Language used to count objects aloud in the Numbers section: 'ta' or 'en'.
  countLanguage: 'ta',
};
