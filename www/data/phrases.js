// Every spoken and written phrase in the app: Tamil first, English second.
// audio = sound file under www/audio/ (without .mp3). If the file is missing, Chrome speaks
// the text with its own voice; the Android app shows the text instead.
//
// RULE: every Tamil instruction uses the respectful plural form (-ங்கள்):
//   தொடுங்கள், தொடங்குங்கள், வரையுங்கள், கேளுங்கள், மீண்டும் முயலுங்கள்.  Never தொடு / வரை.
// instruction: true marks phrases that tell the child to do something (checked by tests).
//
// {n}, {letter} and {key} are filled in by the app. A phrase with "per" needs one
// recording per number (per: 'n', list) or per letter (per: 'item').
window.PHRASES = {
  // --- buttons and titles
  next:         { ta: 'அடுத்து', en: 'Next', audio: 'phrases/next' },
  home:         { ta: 'முகப்பு', en: 'Home', audio: null },
  back:         { ta: 'பின்னால்', en: 'Back', audio: null },
  whoPlaying:   { ta: 'யார் விளையாடுகிறீர்கள்?', en: "Who's playing?", audio: 'phrases/who-playing' },
  chooseLetter: { ta: 'ஓர் எழுத்தைத் தொடுங்கள்', en: 'Touch a letter', audio: 'phrases/choose-letter', instruction: true },

  // --- step 1: watch
  watch:        { ta: 'கவனமாகப் பாருங்கள்', en: 'Watch carefully', audio: 'phrases/watch', instruction: true },

  // --- step 2: trace the letter
  traceLetter:  { ta: 'எழுத்தின் மேலே வரையுங்கள்', en: 'Trace the letter', audio: 'phrases/trace-letter', instruction: true },
  startAtDot:   { ta: 'மின்னும் புள்ளியில் தொடங்குங்கள்', en: 'Start at the blinking dot', audio: 'phrases/start-at-dot', instruction: true },
  wrongOrder:   { ta: 'முதலில் {n}-இலிருந்து தொடங்குங்கள்', en: 'First do number {n}', audio: 'phrases/first-do-{n}', instruction: true, per: 'n', list: [1, 2, 3, 4, 5] },
  otherEnd:     { ta: 'மறுமுனையில் தொடங்குங்கள்', en: 'Start from the other end', audio: 'phrases/other-end', instruction: true },
  stayOnLine:   { ta: 'கோட்டின் மேலே வரையுங்கள்', en: 'Stay on the line', audio: 'phrases/stay-on-line', instruction: true },
  tryAgain:     { ta: 'மீண்டும் முயலுங்கள்', en: 'Try again', audio: 'phrases/try-again', instruction: true },

  // --- praise (warm and simple)
  match:        { ta: 'பொருத்தம்', en: 'Match', audio: 'phrases/match' },
  veryGood:     { ta: 'மிகவும் நன்று!', en: 'Very good!', audio: 'phrases/very-good' },
  wonderful:    { ta: 'அருமை!', en: 'Wonderful!', audio: 'phrases/wonderful' },

  // --- step 3: meet the word
  tapPicture:   { ta: 'படத்தைத் தொட்டுக் கேளுங்கள்', en: 'Touch the picture and listen', audio: 'phrases/tap-picture', instruction: true },

  // --- step 4: trace the word
  traceWord:    { ta: 'சொல்லின் மேலே வரையுங்கள்', en: 'Trace the word', audio: 'phrases/trace-word', instruction: true },

  // --- step 5: find the picture
  findPicture:  { ta: '{letter}-வில் தொடங்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture that starts with {letter}', audio: '{section}/find-{key}', instruction: true, per: 'item' },

  // --- numbers: count objects
  countTap:     { ta: 'ஒவ்வொன்றையும் தொட்டு எண்ணுங்கள்', en: 'Touch each one and count', audio: 'phrases/count-tap', instruction: true },
  zeroNothing:  { ta: 'ஒன்றுமே இல்லை!', en: 'Nothing at all!', audio: 'phrases/zero-nothing' },

  // --- parent gate
  parentHold:   { ta: 'பெற்றோர்: 3 விநாடிகள் அழுத்திப் பிடியுங்கள்', en: 'Parents: press and hold for 3 seconds', audio: null, instruction: true },
};

// Number words used when counting aloud (index = number). Sound files: www/audio/numbers/count-<n>.mp3
window.COUNT_WORDS = {
  ta: ['பூச்சியம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது', 'பத்து'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
};
