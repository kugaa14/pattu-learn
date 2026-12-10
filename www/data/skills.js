// Practice: learner levels, and the skills of every section (Tamil, English, Numbers).
//
// A skill is one line: a short set of questions of one kind.
//   id      short name, different from the others in its section. Stars are saved under it: do not change it later
//   level   1, 2 or 3 (see LEVELS)
//   make    the kind of question (js/questions.js):
//     letters:  same  hear  look (letters that look alike)  smallOf  capitalOf  next (blank: 'end' | 'mid')
//     pictures: shadow  odd  oddGroup  allGroup  hearWord
//     words:    first  starts  inside  where (first, middle or last; Tamil)  sameStart  read  write  missing (at: 'last' | 'any')  build  letters  riddle
//     numbers:  same  hear  count  makeCount  more  fewer  nextNumber  biggest  smallest  add  take  numberWord
//     mix       questions from all the other skills of this level
//   group   only the letters of this group (a group id in content.js)
//   min, max  numbers: smallest and biggest number; build: shortest and longest word (in letters)
//   icon, ta, en   what the child sees on the button
// To remove a skill put // in front of its line. To move one to another level change its level.
window.LEVELS = [
  // questions = how many in one go;  choices = [fewest, most] answers shown: more after right answers, fewer after mistakes
  // words = the word is written under every picture (off in level 3, where reading is the task)
  // play = the Play games: pictures in "find", pictures in "box", pairs in "match"
  { level: 1, icon: '🌱', ta: 'விதை', en: 'Seed',  ages: '3–4', words: true, questions: 6,  choices: [2, 3], play: { find: 2, box: 4, match: 2 } },
  { level: 2, icon: '🌿', ta: 'செடி', en: 'Plant', ages: '5–6', words: true, questions: 8,  choices: [3, 4], play: { find: 3, box: 6, match: 3 } },
  { level: 3, icon: '🌳', ta: 'மரம்', en: 'Tree',  ages: '7–8', words: false, questions: 10, choices: [3, 4], play: { find: 4, box: 6, match: 3 } },
];

window.SKILLS = {
  tamil: [
    { id: 'odd',        level: 1, make: 'odd',      icon: '🔍', ta: 'வேறுபட்டது எது?', en: 'Which is different?' },
    { id: 'shadow',     level: 1, make: 'shadow',   icon: '👤', ta: 'நிழலும் படமும்', en: 'Shadows' },
    { id: 'word',       level: 1, make: 'hearWord', icon: '👂', ta: 'சொல்லும் படமும்', en: 'Hear a word' },
    { id: 'same-uyir',  level: 1, make: 'same', group: 'uyir', icon: 'அ அ', ta: 'ஒரே எழுத்து', en: 'Same letter: vowels' },
    { id: 'hear-uyir',  level: 1, make: 'hear', group: 'uyir', icon: '🔊 அ', ta: 'உயிர் எழுத்தைக் கேட்போம்', en: 'Hear a vowel' },
    { id: 'mix-1',      level: 1, make: 'mix',      icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },

    { id: 'same-mei',   level: 2, make: 'same', group: 'uyirmei', icon: 'க க', ta: 'ஒரே எழுத்து', en: 'Same letter: consonants' },
    { id: 'hear-mei',   level: 2, make: 'hear', group: 'uyirmei', icon: '🔊 க', ta: 'எழுத்தைக் கேட்போம்', en: 'Hear a consonant' },
    { id: 'look',       level: 2, make: 'look',     icon: 'ன ண', ta: 'ஒத்த எழுத்துகள்', en: 'Letters that look alike' },
    { id: 'starts',     level: 2, make: 'starts',   icon: '🟧⬜⬜', ta: 'எழுத்தில் தொடங்கும் சொல்', en: 'Starts with the letter' },
    { id: 'inside',     level: 2, make: 'inside',   icon: '⬜🟧⬜', ta: 'உள்ளே இருக்கும் எழுத்து', en: 'Letter inside the word' },
    { id: 'first',      level: 2, make: 'first',    icon: '🖼️ ?', ta: 'முதல் எழுத்து', en: 'First letter' },
    { id: 'next-uyir',  level: 2, make: 'next', group: 'uyir', icon: 'அ ஆ ?', ta: 'அடுத்த எழுத்து', en: 'What comes next?' },
    { id: 'all-group',  level: 2, make: 'allGroup', icon: '🧺', ta: 'வகைப்படுத்துவோம்', en: 'Sort into groups' },
    { id: 'mix-2',      level: 2, make: 'mix',      icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },

    { id: 'where',      level: 3, make: 'where',    icon: '⬜⬜🟧', ta: 'எழுத்து எங்கே?', en: 'First, middle or last?' },
    { id: 'same-start', level: 3, make: 'sameStart', icon: '🖼️🖼️', ta: 'ஒரே தொடக்கம்', en: 'Same first letter' },
    { id: 'odd-group',  level: 3, make: 'oddGroup', icon: '🤔', ta: 'கூட்டத்தில் சேராதது', en: 'Which does not belong?' },
    { id: 'read',       level: 3, make: 'read',     icon: '📖', ta: 'சொல்லை வாசிப்போம்', en: 'Read the word' },
    { id: 'write',      level: 3, make: 'write',    icon: '🖼️ ➜', ta: 'படத்திற்குரிய சொல்', en: 'Word for the picture' },
    { id: 'missing',    level: 3, make: 'missing', at: 'any', icon: 'அ_மா', ta: 'விடுபட்ட எழுத்து', en: 'Missing letter' },
    { id: 'build',      level: 3, make: 'build', min: 2, max: 5, icon: '🧩', ta: 'சொல்லை உருவாக்குவோம்', en: 'Build the word' },
    { id: 'letters',    level: 3, make: 'letters',  icon: '🔢', ta: 'எத்தனை எழுத்துகள்?', en: 'How many letters?' },
    { id: 'next-mei',   level: 3, make: 'next', group: 'uyirmei', blank: 'mid', icon: 'க ? ச', ta: 'எழுத்து வரிசை', en: 'Letter order' },
    { id: 'riddle',     level: 3, make: 'riddle',   icon: '❓', ta: 'நான் யார்?', en: 'Who am I?' },
    { id: 'mix-3',      level: 3, make: 'mix',      icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },
  ],

  english: [
    { id: 'odd',        level: 1, make: 'odd',      icon: '🔍', ta: 'வேறுபட்டது எது?', en: 'Which is different?' },
    { id: 'shadow',     level: 1, make: 'shadow',   icon: '👤', ta: 'நிழலும் படமும்', en: 'Shadows' },
    { id: 'word',       level: 1, make: 'hearWord', icon: '👂', ta: 'சொல்லும் படமும்', en: 'Hear a word' },
    { id: 'same-upper', level: 1, make: 'same', group: 'upper', icon: 'A A', ta: 'ஒரே எழுத்து', en: 'Same capital letter' },
    { id: 'hear-upper', level: 1, make: 'hear', group: 'upper', icon: '🔊 A', ta: 'எழுத்தைக் கேட்போம்', en: 'Hear a letter' },
    { id: 'mix-1',      level: 1, make: 'mix',      icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },

    { id: 'hear-lower', level: 2, make: 'hear', group: 'lower', icon: '🔊 a', ta: 'சிறிய எழுத்தைக் கேட்போம்', en: 'Hear a small letter' },
    { id: 'small-of',   level: 2, make: 'smallOf',  icon: 'A ➜ a', ta: 'சிறிய எழுத்து', en: 'Find the small letter' },
    { id: 'capital-of', level: 2, make: 'capitalOf', icon: 'a ➜ A', ta: 'பெரிய எழுத்து', en: 'Find the capital' },
    { id: 'look',       level: 2, make: 'look', group: 'lower', icon: 'b d', ta: 'ஒத்த எழுத்துகள்', en: 'Letters that look alike' },
    { id: 'starts',     level: 2, make: 'starts',   icon: '🟦⬜⬜', ta: 'எழுத்தில் தொடங்கும் சொல்', en: 'Starts with the letter' },
    { id: 'first',      level: 2, make: 'first',    icon: '🖼️ ?', ta: 'முதல் எழுத்து', en: 'First letter' },
    { id: 'next-upper', level: 2, make: 'next', group: 'upper', icon: 'A B ?', ta: 'அடுத்த எழுத்து', en: 'What comes next?' },
    { id: 'all-group',  level: 2, make: 'allGroup', icon: '🧺', ta: 'வகைப்படுத்துவோம்', en: 'Sort into groups' },
    { id: 'build-3',    level: 2, make: 'build', min: 3, max: 3, icon: 'c·o·w', ta: 'சிறிய சொற்கள்', en: 'Build a short word' },
    { id: 'mix-2',      level: 2, make: 'mix',      icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },

    { id: 'odd-group',  level: 3, make: 'oddGroup', icon: '🤔', ta: 'கூட்டத்தில் சேராதது', en: 'Which does not belong?' },
    { id: 'read',       level: 3, make: 'read',     icon: '📖', ta: 'சொல்லை வாசிப்போம்', en: 'Read the word' },
    { id: 'write',      level: 3, make: 'write',    icon: '🖼️ ➜', ta: 'படத்திற்குரிய சொல்', en: 'Word for the picture' },
    { id: 'last',       level: 3, make: 'missing', at: 'last', icon: 'do_', ta: 'கடைசி எழுத்து', en: 'Last letter' },
    { id: 'missing',    level: 3, make: 'missing', at: 'any', icon: 'f_sh', ta: 'விடுபட்ட எழுத்து', en: 'Missing letter' },
    { id: 'build',      level: 3, make: 'build', min: 4, max: 6, icon: '🧩', ta: 'சொல்லை உருவாக்குவோம்', en: 'Build the word' },
    { id: 'next-lower', level: 3, make: 'next', group: 'lower', blank: 'mid', icon: 'a ? c', ta: 'எழுத்து வரிசை', en: 'ABC order' },
    { id: 'riddle',     level: 3, make: 'riddle',   icon: '❓', ta: 'நான் யார்?', en: 'What am I?' },
    { id: 'mix-3',      level: 3, make: 'mix',      icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },
  ],

  numbers: [
    { id: 'same',       level: 1, make: 'same',       icon: '3 3', ta: 'ஒரே எண்', en: 'Same number' },
    { id: 'count-5',    level: 1, make: 'count', min: 1, max: 5, icon: '🥭🥭', ta: '1–5 எண்ணுவோம்', en: 'Count 1 to 5' },
    { id: 'hear',       level: 1, make: 'hear',       icon: '🔊 3', ta: 'எண்ணைக் கேட்போம்', en: 'Hear a number' },
    { id: 'more',       level: 1, make: 'more', min: 1, max: 6, icon: '⬆️', ta: 'எதில் கூட?', en: 'Which has more?' },
    { id: 'mix-1',      level: 1, make: 'mix',        icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },

    { id: 'count-10',   level: 2, make: 'count', min: 4, max: 10, icon: '⭐⭐⭐', ta: '10 வரை எண்ணுவோம்', en: 'Count to 10' },
    { id: 'make-count', level: 2, make: 'makeCount', min: 1, max: 9, icon: '5 ➜', ta: 'எண்ணும் படங்களும்', en: 'Number and pictures' },
    { id: 'fewer',      level: 2, make: 'fewer', min: 1, max: 9, icon: '⬇️', ta: 'எதில் குறைவு?', en: 'Which has fewer?' },
    { id: 'next-10',    level: 2, make: 'nextNumber', min: 0, max: 10, icon: '1 2 ?', ta: 'அடுத்த எண்', en: 'Next number' },
    { id: 'word',       level: 2, make: 'numberWord', icon: 'ஏழு', ta: 'எண் சொற்கள்', en: 'Number words' },
    { id: 'add-5',      level: 2, make: 'add', max: 5, pictures: true, icon: '🥭+🥭', ta: 'படங்களைக் கூட்டுவோம்', en: 'Add with pictures' },
    { id: 'mix-2',      level: 2, make: 'mix',        icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },

    { id: 'next-20',    level: 3, make: 'nextNumber', min: 5, max: 20, blank: 'mid', icon: '11 ? 13', ta: '20 வரை எண்கள்', en: 'Numbers to 20' },
    { id: 'biggest',    level: 3, make: 'biggest', min: 1, max: 20, icon: '🐘', ta: 'மிகப் பெரிய எண்', en: 'Biggest number' },
    { id: 'smallest',   level: 3, make: 'smallest', min: 1, max: 20, icon: '🐜', ta: 'மிகச் சிறிய எண்', en: 'Smallest number' },
    { id: 'add-10',     level: 3, make: 'add', max: 10, icon: '4+3', ta: 'கூட்டல்', en: 'Adding to 10' },
    { id: 'take-5',     level: 3, make: 'take', max: 6, pictures: true, icon: '🥭−🥭', ta: 'படங்களைக் கழிப்போம்', en: 'Take away with pictures' },
    { id: 'take-10',    level: 3, make: 'take', max: 10, icon: '7−2', ta: 'கழித்தல்', en: 'Taking away from 10' },
    { id: 'mix-3',      level: 3, make: 'mix',        icon: '🎁', ta: 'கலவைப் பயிற்சி', en: 'Mixed practice' },
  ],
};

// What the questions need to know about the letters and pictures (picture names as in content.js, without .svg).
window.SKILL_DATA = {
  // letters that look alike: asked in "look", and kept apart in level 1
  lookAlike: ['அ ஆ', 'இ ஈ', 'உ ஊ', 'எ ஏ', 'ஒ ஓ ஔ', 'ன ண ள', 'ல வ', 'ப ம ய', 'ச க த', 'ந த', 'ட ப', 'ழ ம', 'ங ந', 'ர ற',
    'b d p q', 'm n h', 'u v w', 'i l j', 'n u r', 'g q y', 'E F', 'C G O Q', 'M N W', 'P R B', 'I J L', 'U V', '6 9', '1 7'],
  // letters that sound alike: never shown together in "hear"
  soundAlike: ['அ ஆ', 'இ ஈ', 'உ ஊ', 'எ ஏ', 'ஒ ஓ ஔ', 'ங ஞ ந ன ண ம', 'ல ள ழ', 'ர ற', 'ட த', 'B C D E G P T V Z', 'M N', 'A H J K', 'I Y', 'Q U W', 'F S X'],
  // pictures a child could mix up: never shown together as answers
  mixUps: ['hand five_people', 'food rice', 'river sea spring field painting water', 'boat ship sea', 'avvai mother five_people', 'body head five_people mother',
    'light sun moon star sky', 'tree leaf field swing painting', 'fruit lemon banana mango green_mango tomato', 'turmeric ginger', 'bird peacock swan rooster wing hen', 'lotus hibiscus petal', 'hen nest egg', 'van tuktuk', 'fly ant butterfly', 'hand finger nail body', 'pot_full clay_pot bowl plate', 'food kool bowl rice plate', 'wheel cart temple_car', 'head eye tooth', 'kite pinwheel', 'tree mountain'],
  // pictures with a clear outline (shadows)
  shadows: 'lion squirrel camel peacock swan tortoise ant ladder boat tree hand yazh wheel heart plough mother pot_full ' +
    'cow fish hen banana kite umbrella star rabbit watch icecream tuktuk lotus',
  // groups for sorting. Only clear ones: a bird is not asked as an animal, a hen is not shown among food
  groups: {
    animals: { ask: 'qAllAnimals', pictures: 'lion squirrel goat tortoise mouse camel cow dog rabbit zebra bear monkey fox deer' },
    food:    { ask: 'qAllFood',    pictures: 'rice sweet lemon food fruit apple banana egg icecream jackfruit mango orange tomato' },
    things:  { ask: null,          pictures: 'needle ladder drum yazh wheel ball money boat plough kite umbrella watch xylophone yoyo van tuktuk ship bed spoon bell shirt door' },
  },
  countPictures: 'mango fish star egg banana apple leaf kite',
  // "Who am I?" The answer is a picture name. Sounds: www/audio/<section>/riddle-<picture>.mp3
  riddles: {
    tamil: {
      lion:     'நான் காட்டின் அரசன். கர்ச்சிப்பேன்.',
      camel:    'நான் பாலைவனத்தில் வாழ்வேன். என் முதுகில் திமில் உண்டு.',
      peacock:  'என் தோகை மிகவும் அழகானது. அதை விரித்து ஆடுவேன்.',
      tortoise: 'என் முதுகில் ஓடு உண்டு. மெதுவாக நடப்பேன்.',
      squirrel: 'நான் மரத்தில் ஏறுவேன். என் முதுகில் கோடுகள் உண்டு.',
      ant:      'நான் மிகவும் சிறிய உயிரினம். வரிசையாகச் செல்வேன்.',
      sun:      'நான் காலையில் உதிப்பேன். வெளிச்சம் தருவேன்.',
      boat:     'நான் தண்ணீரில் மிதப்பேன். என்னில் ஏறிப் பயணம் செய்யலாம்.',
      ladder:   'எனக்குப் பல படிகள் உண்டு. உயரத்தில் ஏற உதவுவேன்.',
      needle:   'நான் மெல்லியதாகவும் கூர்மையாகவும் இருப்பேன். துணி தைக்க உதவுவேன்.',
      tree:     'எனக்கு வேரும் கிளைகளும் உண்டு. நிழல் தருவேன்.',
      drum:     'என்னைத் தட்டினால் ஓசை வரும்.',
    },
    english: {
      cow:      'I eat grass. I give milk.',
      dog:      'I wag my tail. I say woof.',
      fish:     'I live in water. I can swim.',
      hen:      'I have feathers. I lay eggs.',
      rabbit:   'I have long ears. I can hop.',
      zebra:    'I have black and white stripes.',
      banana:   'I am a long yellow fruit.',
      umbrella: 'I keep you dry in the rain.',
      kite:     'I fly in the wind on a string.',
      watch:    'I tell you the time.',
      icecream: 'I am cold and sweet. I can melt.',
      tuktuk:   'I have three wheels. I carry people.',
    },
  },
};
