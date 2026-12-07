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
  findPicture:  { ta: '{letter}-வில் தொடங்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture that starts with {letter}', audio: '{section}/find-{key}', instruction: true, per: 'item', when: 'start' },
  // for a letter that is only inside its word (ங in சிங்கம்); when = which items need it (tools/make-checklist.js)
  findPictureHas: { ta: '{letter} உள்ள படத்தைத் தொடுங்கள்', en: 'Touch the picture that has {letter}', audio: '{section}/find-{key}', instruction: true, per: 'item', when: 'has' },

  // --- home: the two paths, and the Play games
  learn:        { ta: 'கற்போம்', en: 'Learn', audio: null },
  play:         { ta: 'விளையாடுவோம்', en: 'Play', audio: null },
  chooseGame:   { ta: 'ஒரு விளையாட்டைத் தொடுங்கள்', en: 'Touch a game', audio: 'phrases/choose-game', instruction: true },
  gameMatch:    { ta: 'எழுத்தும் படமும்', en: 'Letters and pictures', audio: null },
  gameBox:      { ta: 'படப் பெட்டி', en: 'Picture box', audio: null },
  gameFind:     { ta: 'படத்தைக் கண்டுபிடியுங்கள்', en: 'Find the picture', audio: null, instruction: true },
  matchHow:     { ta: 'ஓர் எழுத்தைத் தொட்டு, அதன் படத்தைத் தொடுங்கள்', en: 'Touch a letter, then its picture', audio: 'phrases/match-how', instruction: true },
  boxFind:      { ta: 'இந்த எழுத்தில் தொடங்கும் படங்கள் அனைத்தையும் தொடுங்கள்', en: 'Touch every picture that starts with this letter', audio: 'phrases/box-find', instruction: true },
  boxFindHas:   { ta: 'இந்த எழுத்து உள்ள படங்கள் அனைத்தையும் தொடுங்கள்', en: 'Touch every picture that has this letter', audio: 'phrases/box-find-has', instruction: true },
  whereIs:      { ta: 'இதன் படத்தைத் தொடுங்கள்', en: 'Touch the picture of', audio: 'phrases/where-is', instruction: true },
  playAgain:    { ta: 'மீண்டும் விளையாடுங்கள்', en: 'Play again', audio: null, instruction: true },

  // --- numbers: count objects
  countTap:     { ta: 'ஒவ்வொன்றையும் தொட்டு எண்ணுங்கள்', en: 'Touch each one and count', audio: 'phrases/count-tap', instruction: true },
  zeroNothing:  { ta: 'ஒன்றுமே இல்லை!', en: 'Nothing at all!', audio: 'phrases/zero-nothing' },

  // --- parent gate
  parentHold:   { ta: 'பெற்றோர்: 3 விநாடிகள் அழுத்திப் பிடியுங்கள்', en: 'Parents: press and hold for 3 seconds', audio: null, instruction: true },

  // --- parent area (for adults: text only, no recordings needed)
  parentArea:   { ta: 'பெற்றோர் பகுதி', en: 'Parent area', audio: null },
  children:     { ta: 'பிள்ளைகள்', en: 'Children', audio: null },
  newChild:     { ta: 'புதிய பிள்ளை', en: 'New child', audio: null },
  maxChildren:  { ta: 'அதிகபட்சம் {n} பிள்ளைகள்', en: 'Up to {n} children', audio: null },
  childName:    { ta: 'முதற் பெயர் (விரும்பினால்)', en: 'First name (optional)', audio: null },
  choosePic:    { ta: 'ஒரு படத்தைத் தேர்ந்தெடுங்கள்', en: 'Choose a picture', audio: null, instruction: true },
  edit:         { ta: 'மாற்றுங்கள்', en: 'Change', audio: null, instruction: true },
  done:         { ta: 'சரி', en: 'Done', audio: null },
  cancel:       { ta: 'வேண்டாம்', en: 'Cancel', audio: null },
  removeChild:  { ta: 'நீக்குங்கள்', en: 'Remove', audio: null, instruction: true },
  resetChild:   { ta: 'புதிதாகத் தொடங்குங்கள்', en: 'Start over', audio: null, instruction: true },
  confirmRemove:{ ta: '{name} நீக்கப்பட வேண்டுமா? நட்சத்திரங்களும் நீங்கும்.', en: 'Remove {name}? Their stars will be removed too.', audio: null },
  confirmReset: { ta: '{name} பெற்ற நட்சத்திரங்கள் அனைத்தும் அழிக்கப்படும். தொடரவா?', en: "All of {name}'s stars will be cleared. Continue?", audio: null },
  yes:          { ta: 'ஆம்', en: 'Yes', audio: null },
  sound:        { ta: 'ஒலி', en: 'Sound', audio: null },
  on:           { ta: 'உண்டு', en: 'On', audio: null },
  off:          { ta: 'இல்லை', en: 'Off', audio: null },
  tracing:      { ta: 'வரைதல்', en: 'Tracing', audio: null },
  pictures:     { ta: 'படங்கள்', en: 'Pictures', audio: null },
  painted:      { ta: 'வண்ணப் படம்', en: 'Painted', audio: null },
  drawn:        { ta: 'எளிய படம்', en: 'Simple', audio: null },
  easy:         { ta: 'எளிது', en: 'Easy', audio: null },
  normal:       { ta: 'வழமை', en: 'Normal', audio: null },
  contactUs:    { ta: 'WhatsApp-இல் எம்மைத் தொடர்புகொள்ளுங்கள்', en: 'Contact us on WhatsApp', audio: null, instruction: true },
  waNote:       { ta: 'புதிய பாடங்களைப் பகிர மட்டுமே உங்கள் எண்ணைப் பயன்படுத்துவோம். நீக்க வேண்டுமெனில் எப்போதும் எமக்குச் செய்தி அனுப்புங்கள்.',
                  en: "We'll only use your number to share new lessons. Message us anytime to be removed.", audio: null },
  waNoNumber:   { ta: 'WhatsApp எண் இன்னும் அமைக்கப்படவில்லை.', en: 'The WhatsApp number is not set yet.', audio: null },
  waFallback:   { ta: 'WhatsApp திறக்காவிட்டால், இந்த எண்ணுக்குச் செய்தி அனுப்புங்கள்: {number}', en: 'If WhatsApp did not open, please message: {number}', audio: null },
  about:        { ta: 'பற்றி, தனியுரிமை', en: 'About and privacy', audio: null },
  privacyShort: { ta: 'இந்தச் செயலி எந்தத் தகவலையும் சேகரிப்பதுமில்லை, அனுப்புவதுமில்லை. முன்னேற்றம் இந்தக் கைபேசியில் மட்டுமே சேமிக்கப்படுகிறது. WhatsApp தொடர்பு உங்கள் விருப்பம் மட்டுமே.',
                  en: 'This app collects and sends no data. Progress is saved only on this device. Contacting us on WhatsApp is your choice.', audio: null },
  version:      { ta: 'பதிப்பு', en: 'Version', audio: null },
  close:        { ta: 'மூடுங்கள்', en: 'Close', audio: null, instruction: true },
};

// Number words used when counting aloud (index = number). Sound files: www/audio/numbers/count-<n>.mp3
window.COUNT_WORDS = {
  ta: ['பூச்சியம்', 'ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு', 'ஏழு', 'எட்டு', 'ஒன்பது', 'பத்து'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
};
