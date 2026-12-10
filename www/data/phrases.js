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
  findPicture:  { ta: '{letter} எழுத்தில் தொடங்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture that starts with {letter}', audio: '{section}/find-{key}', instruction: true, per: 'item', when: 'start' },
  // for a letter that is only inside its word (ங in சிங்கம்); when = which items need it (tools/make-checklist.js)
  findPictureHas: { ta: 'சொல்லின் உள்ளே {letter} இருக்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture with {letter} inside its word', audio: '{section}/find-{key}', instruction: true, per: 'item', when: 'has' },

  // --- home: the two paths, and the Play games
  learn:        { ta: 'கற்போம்', en: 'Learn', audio: null },
  play:         { ta: 'விளையாடுவோம்', en: 'Play', audio: null },
  chooseGame:   { ta: 'ஒரு விளையாட்டைத் தொடுங்கள்', en: 'Touch a game', audio: 'phrases/choose-game', instruction: true },
  gameMatch:    { ta: 'எழுத்தும் படமும்', en: 'Letters and pictures', audio: null },
  gameBox:      { ta: 'முதல் எழுத்து', en: 'Starts with the letter', audio: null },
  gameInside:   { ta: 'உள்ளே இருக்கும் எழுத்து', en: 'Letter inside the word', audio: null },
  gameFind:     { ta: 'படத்தைக் கண்டுபிடியுங்கள்', en: 'Find the picture', audio: null, instruction: true },
  matchHow:     { ta: 'ஓர் எழுத்தைத் தொட்டு, அதன் படத்தைத் தொடுங்கள்', en: 'Touch a letter, then its picture', audio: 'phrases/match-how', instruction: true },
  boxFind:      { ta: 'இந்த எழுத்தில் தொடங்கும் படங்கள் அனைத்தையும் தொடுங்கள்', en: 'Touch every picture that starts with this letter', audio: 'phrases/box-find', instruction: true },
  boxFindHas:   { ta: 'சொல்லின் உள்ளே இந்த எழுத்து இருக்கும் படங்கள் அனைத்தையும் தொடுங்கள்', en: 'Touch every picture with this letter inside its word', audio: 'phrases/box-find-has', instruction: true },
  // after a right picture, when there are more: "இன்னும்" + the letter's sound + one of the two endings
  moreStill:    { ta: 'இன்னும்', en: 'There is another word', audio: 'phrases/more-still' },
  moreStart:    { ta: 'எழுத்தில் தொடங்கும் சொல் இருக்கிறது', en: 'is the first letter', audio: 'phrases/more-start' },
  moreHas:      { ta: 'எழுத்து உள்ளே இருக்கும் சொல் இருக்கிறது', en: 'is inside the word', audio: 'phrases/more-has' },
  moreStartText:{ ta: 'இன்னும் {letter} எழுத்தில் தொடங்கும் சொல் இருக்கிறது', en: 'There is another word that starts with {letter}', audio: null },
  moreHasText:  { ta: 'இன்னும் {letter} எழுத்து உள்ளே இருக்கும் சொல் இருக்கிறது', en: 'There is another word with {letter} inside', audio: null },
  moreLeft:     { ta: 'இன்னும் இருக்கிறது', en: 'There are more', audio: 'phrases/more-left' },
  whereIs:      { ta: 'இதன் படத்தைத் தொடுங்கள்', en: 'Touch the picture of', audio: 'phrases/where-is', instruction: true },
  playAgain:    { ta: 'மீண்டும் விளையாடுங்கள்', en: 'Play again', audio: null, instruction: true },

  // --- Practice (data/skills.js): path, levels, and one instruction for every kind of question
  practice:     { ta: 'பயிற்சி', en: 'Practice', audio: null },
  chooseSkill:  { ta: 'ஒரு பயிற்சியைத் தொடுங்கள்', en: 'Touch an activity', audio: 'phrases/choose-skill', instruction: true },
  tryNext:      { ta: 'இதைச் செய்வோம்', en: 'Try this', audio: null },
  level:        { ta: 'நிலை', en: 'Level', audio: null },
  ages:         { ta: 'வயது {n}', en: 'Ages {n}', audio: null },
  qSame: { ta: 'இதே எழுத்தைத் தொடுங்கள்', en: 'Touch the same letter', audio: 'phrases/q-same', instruction: true },
  qSameNumber: { ta: 'இதே எண்ணைத் தொடுங்கள்', en: 'Touch the same number', audio: 'phrases/q-same-number', instruction: true },
  qHear: { ta: 'கேட்கும் எழுத்தைத் தொடுங்கள்', en: 'Touch the letter you hear', audio: 'phrases/q-hear', instruction: true },
  qHearNumber: { ta: 'கேட்கும் எண்ணைத் தொடுங்கள்', en: 'Touch the number you hear', audio: 'phrases/q-hear-number', instruction: true },
  qSmall: { ta: 'இதன் சிறிய எழுத்தைத் தொடுங்கள்', en: 'Touch the small letter', audio: 'phrases/q-small', instruction: true },
  qCapital: { ta: 'இதன் பெரிய எழுத்தைத் தொடுங்கள்', en: 'Touch the capital letter', audio: 'phrases/q-capital', instruction: true },
  qNext: { ta: 'அடுத்த எழுத்தைத் தொடுங்கள்', en: 'Touch the letter that comes next', audio: 'phrases/q-next', instruction: true },
  qMissing: { ta: 'விடுபட்ட எழுத்தைத் தொடுங்கள்', en: 'Touch the missing letter', audio: 'phrases/q-missing', instruction: true },
  qNextNumber: { ta: 'அடுத்த எண்ணைத் தொடுங்கள்', en: 'Touch the number that comes next', audio: 'phrases/q-next-number', instruction: true },
  qMissingNumber: { ta: 'விடுபட்ட எண்ணைத் தொடுங்கள்', en: 'Touch the missing number', audio: 'phrases/q-missing-number', instruction: true },
  qShadow: { ta: 'இது யாருடைய நிழல்? படத்தைத் தொடுங்கள்', en: 'Touch the picture of this shadow', audio: 'phrases/q-shadow', instruction: true },
  qOdd: { ta: 'வேறுபட்ட படத்தைத் தொடுங்கள்', en: 'Touch the different picture', audio: 'phrases/q-odd', instruction: true },
  qOddGroup: { ta: 'கூட்டத்தில் சேராத படத்தைத் தொடுங்கள்', en: 'Touch the one that does not belong', audio: 'phrases/q-odd-group', instruction: true },
  qAllAnimals: { ta: 'விலங்குகள் அனைத்தையும் தொடுங்கள்', en: 'Touch all the animals', audio: 'phrases/q-all-animals', instruction: true },
  qAllFood: { ta: 'உண்ணும் பொருட்கள் அனைத்தையும் தொடுங்கள்', en: 'Touch everything we can eat', audio: 'phrases/q-all-food', instruction: true },
  qFirst: { ta: 'சொல்லின் முதல் எழுத்தைத் தொடுங்கள்', en: 'Touch the first letter of the word', audio: 'phrases/q-first', instruction: true },
  qStarts: { ta: 'இந்த எழுத்தில் தொடங்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture that starts with this letter', audio: 'phrases/q-starts', instruction: true },
  qInside: { ta: 'சொல்லின் உள்ளே இந்த எழுத்து இருக்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture with this letter inside its word', audio: 'phrases/q-inside', instruction: true },
  qWhere: { ta: 'இந்த எழுத்து சொல்லில் எங்கே இருக்கிறது? தொடுங்கள்', en: 'Where is this letter in the word? Touch', audio: 'phrases/q-where', instruction: true },
  qSameStart: { ta: 'இதே எழுத்தில் தொடங்கும் படத்தைத் தொடுங்கள்', en: 'Touch the picture that starts with the same letter', audio: 'phrases/q-same-start', instruction: true },
  qRead: { ta: 'சொல்லை வாசித்து, அதன் படத்தைத் தொடுங்கள்', en: 'Read the word. Touch its picture', audio: 'phrases/q-read', instruction: true },
  qWrite: { ta: 'படத்திற்குரிய சொல்லைத் தொடுங்கள்', en: 'Touch the word for this picture', audio: 'phrases/q-write', instruction: true },
  qBuild: { ta: 'எழுத்துகளை வரிசையாகத் தொட்டுச் சொல்லை உருவாக்குங்கள்', en: 'Touch the letters in order to build the word', audio: 'phrases/q-build', instruction: true },
  qLetters: { ta: 'சொல்லில் எத்தனை எழுத்துகள் உள்ளன? எண்ணைத் தொடுங்கள்', en: 'How many letters are in the word? Touch the number', audio: 'phrases/q-letters', instruction: true },
  qRiddle: { ta: 'நான் யார்? படத்தைத் தொடுங்கள்', en: 'What am I? Touch the picture', audio: 'phrases/q-riddle', instruction: true },
  qCount: { ta: 'எத்தனை உள்ளன? எண்ணைத் தொடுங்கள்', en: 'How many are there? Touch the number', audio: 'phrases/q-count', instruction: true },
  qMakeCount: { ta: 'இத்தனை படங்கள் உள்ள பெட்டியைத் தொடுங்கள்', en: 'Touch the box with this many', audio: 'phrases/q-make-count', instruction: true },
  qMore: { ta: 'அதிகமாக உள்ள பெட்டியைத் தொடுங்கள்', en: 'Touch the box that has the most', audio: 'phrases/q-more', instruction: true },
  qFewer: { ta: 'குறைவாக உள்ள பெட்டியைத் தொடுங்கள்', en: 'Touch the box that has the fewest', audio: 'phrases/q-fewer', instruction: true },
  qBiggest: { ta: 'மிகப் பெரிய எண்ணைத் தொடுங்கள்', en: 'Touch the biggest number', audio: 'phrases/q-biggest', instruction: true },
  qSmallest: { ta: 'மிகச் சிறிய எண்ணைத் தொடுங்கள்', en: 'Touch the smallest number', audio: 'phrases/q-smallest', instruction: true },
  qAdd: { ta: 'எல்லாம் சேர்த்து எத்தனை? எண்ணைத் தொடுங்கள்', en: 'How many altogether? Touch the number', audio: 'phrases/q-add', instruction: true },
  qTake: { ta: 'மீதி எத்தனை? எண்ணைத் தொடுங்கள்', en: 'How many are left? Touch the number', audio: 'phrases/q-take', instruction: true },
  qNumberWord: { ta: 'இந்தச் சொல்லின் எண்ணைத் தொடுங்கள்', en: 'Touch the number for this word', audio: 'phrases/q-number-word', instruction: true },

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
