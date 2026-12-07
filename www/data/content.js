// Pattu Learn content: sections, letters, picture words.
//
// Each item:
//   key      short English-letters name. It names the sound files:
//              letter sound  www/audio/<section>/<key>.mp3
//              word sound    www/audio/<section>/word-<key>.mp3
//   letter   the letter (or number) that is traced
//   word     the picture word (its first letter is highlighted)
//   en       English meaning (for you; shown small to parents)
//   picture  file in www/images/pictures/  (null = coloured placeholder card)
//   game     optional: keys of other items to show as the wrong pictures in "find the picture"
//   flow     optional: a different list of steps for this letter (see flow.js)
//   count    numbers only: how many objects to count;  object: picture to count
window.CONTENT = {
  sections: [
    {
      id: 'tamil',
      title: { ta: 'தமிழ்', en: 'Tamil' },
      script: 'ta',            // which font to trace in
      flow: 'default',
      groups: [
        { id: 'uyir', title: { ta: 'உயிர் எழுத்துகள்', en: 'Vowels' } },
      ],
      items: [
        { key: 'a',   group: 'uyir', letter: 'அ', word: 'அம்மா',   en: 'mother',    picture: 'mother.svg' },
        { key: 'aa',  group: 'uyir', letter: 'ஆ', word: 'ஆடு',     en: 'goat',      picture: 'goat.svg' },
        { key: 'i',   group: 'uyir', letter: 'இ', word: 'இலை',     en: 'leaf',      picture: 'leaf.svg' },
        { key: 'ii',  group: 'uyir', letter: 'ஈ', word: 'ஈ',       en: 'fly',       picture: 'fly.svg' },
        { key: 'u',   group: 'uyir', letter: 'உ', word: 'உப்பு',   en: 'salt',      picture: 'salt.svg' },
        { key: 'uu',  group: 'uyir', letter: 'ஊ', word: 'ஊசி',     en: 'needle',    picture: 'needle.svg' },
        { key: 'e',   group: 'uyir', letter: 'எ', word: 'எலி',     en: 'mouse',     picture: 'mouse.svg' },
        { key: 'ee',  group: 'uyir', letter: 'ஏ', word: 'ஏணி',     en: 'ladder',    picture: 'ladder.svg' },
        { key: 'ai',  group: 'uyir', letter: 'ஐ', word: 'ஐந்து',   en: 'five',      picture: 'hand.svg' },
        { key: 'o',   group: 'uyir', letter: 'ஒ', word: 'ஒட்டகம்', en: 'camel',     picture: 'camel.svg' },
        { key: 'oo',  group: 'uyir', letter: 'ஓ', word: 'ஓடம்',    en: 'boat',      picture: 'boat.svg' },
        { key: 'au',  group: 'uyir', letter: 'ஔ', word: 'ஔவை',     en: 'Avvaiyar (poet)', picture: 'avvai.svg' },
      ],
    },
    {
      id: 'english',
      title: { ta: 'ஆங்கிலம்', en: 'English' },
      script: 'en',
      onlyEnglish: true,       // labels, hints and spoken instructions in English only (no Tamil)
      flow: 'default',
      groups: [
        { id: 'upper', title: { ta: 'பெரிய எழுத்துகள்', en: 'Capital letters' } },
        { id: 'lower', title: { ta: 'சிறிய எழுத்துகள்', en: 'Small letters' } },
      ],
      items: [
        { key: 'a', group: 'upper', letter: 'A', word: 'Apple',     picture: 'apple.svg' },
        { key: 'b', group: 'upper', letter: 'B', word: 'Banana',    picture: 'banana.svg' },
        { key: 'c', group: 'upper', letter: 'C', word: 'Cow',       picture: 'cow.svg' },
        { key: 'd', group: 'upper', letter: 'D', word: 'Dog',       picture: 'dog.svg' },
        { key: 'e', group: 'upper', letter: 'E', word: 'Egg',       picture: 'egg.svg' },
        { key: 'f', group: 'upper', letter: 'F', word: 'Fish',      picture: 'fish.svg' },
        { key: 'g', group: 'upper', letter: 'G', word: 'Goat',      picture: 'goat.svg' },
        { key: 'h', group: 'upper', letter: 'H', word: 'Hen',       picture: 'hen.svg' },
        { key: 'i', group: 'upper', letter: 'I', word: 'Ice cream', picture: 'icecream.svg' },
        { key: 'j', group: 'upper', letter: 'J', word: 'Jackfruit', picture: 'jackfruit.svg' },
        { key: 'k', group: 'upper', letter: 'K', word: 'Kite',      picture: 'kite.svg' },
        { key: 'l', group: 'upper', letter: 'L', word: 'Lotus',     picture: 'lotus.svg' },
        { key: 'm', group: 'upper', letter: 'M', word: 'Mango',     picture: 'mango.svg' },
        { key: 'n', group: 'upper', letter: 'N', word: 'Nest',      picture: 'nest.svg' },
        { key: 'o', group: 'upper', letter: 'O', word: 'Orange',    picture: 'orange.svg' },
        { key: 'p', group: 'upper', letter: 'P', word: 'Pot',       picture: 'pot_full.svg' },
        { key: 'q', group: 'upper', letter: 'Q', word: 'Queen',     picture: 'queen.svg' },
        { key: 'r', group: 'upper', letter: 'R', word: 'Rabbit',    picture: 'rabbit.svg' },
        { key: 's', group: 'upper', letter: 'S', word: 'Star',      picture: 'star.svg' },
        { key: 't', group: 'upper', letter: 'T', word: 'Tuk-tuk',   picture: 'tuktuk.svg' },
        { key: 'u', group: 'upper', letter: 'U', word: 'Umbrella',  picture: 'umbrella.svg' },
        { key: 'v', group: 'upper', letter: 'V', word: 'Van',       picture: 'van.svg' },
        { key: 'w', group: 'upper', letter: 'W', word: 'Watch',     picture: 'watch.svg' },
        { key: 'x', group: 'upper', letter: 'X', word: 'Xylophone', picture: 'xylophone.svg' },
        { key: 'y', group: 'upper', letter: 'Y', word: 'Yo-yo',     picture: 'yoyo.svg' },
        { key: 'z', group: 'upper', letter: 'Z', word: 'Zebra',     picture: 'zebra.svg' },
        // Small letters: like: 'a' = same word, picture and recordings as the capital with key 'a'.
        { key: 'small-a', group: 'lower', letter: 'a', like: 'a' },
        { key: 'small-b', group: 'lower', letter: 'b', like: 'b' },
        { key: 'small-c', group: 'lower', letter: 'c', like: 'c' },
        { key: 'small-d', group: 'lower', letter: 'd', like: 'd' },
        { key: 'small-e', group: 'lower', letter: 'e', like: 'e' },
        { key: 'small-f', group: 'lower', letter: 'f', like: 'f' },
        { key: 'small-g', group: 'lower', letter: 'g', like: 'g' },
        { key: 'small-h', group: 'lower', letter: 'h', like: 'h' },
        { key: 'small-i', group: 'lower', letter: 'i', like: 'i' },
        { key: 'small-j', group: 'lower', letter: 'j', like: 'j' },
        { key: 'small-k', group: 'lower', letter: 'k', like: 'k' },
        { key: 'small-l', group: 'lower', letter: 'l', like: 'l' },
        { key: 'small-m', group: 'lower', letter: 'm', like: 'm' },
        { key: 'small-n', group: 'lower', letter: 'n', like: 'n' },
        { key: 'small-o', group: 'lower', letter: 'o', like: 'o' },
        { key: 'small-p', group: 'lower', letter: 'p', like: 'p' },
        { key: 'small-q', group: 'lower', letter: 'q', like: 'q' },
        { key: 'small-r', group: 'lower', letter: 'r', like: 'r' },
        { key: 'small-s', group: 'lower', letter: 's', like: 's' },
        { key: 'small-t', group: 'lower', letter: 't', like: 't' },
        { key: 'small-u', group: 'lower', letter: 'u', like: 'u' },
        { key: 'small-v', group: 'lower', letter: 'v', like: 'v' },
        { key: 'small-w', group: 'lower', letter: 'w', like: 'w' },
        { key: 'small-x', group: 'lower', letter: 'x', like: 'x' },
        { key: 'small-y', group: 'lower', letter: 'y', like: 'y' },
        { key: 'small-z', group: 'lower', letter: 'z', like: 'z' },
      ],
    },
    {
      id: 'numbers',
      title: { ta: 'எண்கள்', en: 'Numbers' },
      script: 'en',
      flow: 'numbers',
      groups: [
        { id: 'digits', title: { ta: 'எண்கள் 0–9', en: 'Numbers 0–9' } },
      ],
      items: [
        { key: '0', group: 'digits', letter: '0', word: 'பூச்சியம்', en: 'zero',  count: 0, object: 'mango.svg' },
        { key: '1', group: 'digits', letter: '1', word: 'ஒன்று',     en: 'one',   count: 1, object: 'mango.svg' },
        { key: '2', group: 'digits', letter: '2', word: 'இரண்டு',    en: 'two',   count: 2, object: 'fish.svg' },
        { key: '3', group: 'digits', letter: '3', word: 'மூன்று',    en: 'three', count: 3, object: 'star.svg' },
        { key: '4', group: 'digits', letter: '4', word: 'நான்கு',    en: 'four',  count: 4, object: 'egg.svg' },
        { key: '5', group: 'digits', letter: '5', word: 'ஐந்து',     en: 'five',  count: 5, object: 'banana.svg' },
        { key: '6', group: 'digits', letter: '6', word: 'ஆறு',       en: 'six',   count: 6, object: 'flower.svg' },
        { key: '7', group: 'digits', letter: '7', word: 'ஏழு',       en: 'seven', count: 7, object: 'leaf.svg' },
        { key: '8', group: 'digits', letter: '8', word: 'எட்டு',     en: 'eight', count: 8, object: 'kite.svg' },
        { key: '9', group: 'digits', letter: '9', word: 'ஒன்பது',    en: 'nine',  count: 9, object: 'mango.svg' },
      ],
    },
  ],
};
