// Which words go with which letter (U.letterIn in www/js/util.js): strict for other words, loose for a
// letter's own word. Prints every Tamil letter's matching words so a person can check them.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const window = {};
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'util.js'), 'utf8'), vm.createContext({ window, Intl, console }));
const U = window.U;
const errors = [];
const expect = (word, letter, loose, want) => {
  const got = U.letterIn(word, letter, loose);
  if (got !== want) errors.push(`letterIn(${word}, ${letter}${loose ? ', loose' : ''}) = ${got}, expected ${want}`);
};
expect('ஆடு', 'ட', false, null);        // டு is not ட
expect('ஓடம்', 'ட', false, 'has');
expect('ஒட்டகம்', 'ட', false, 'has');  // ட் and ட
expect('குடம்', 'ட', false, 'has');
expect('சிங்கம்', 'ங', false, 'has');  // ங்
expect('இலை', 'ல', false, null);        // லை is not ல ...
expect('இலை', 'ல', true, 'has');        // ... but it is ல's own word
expect('இலை', 'இ', false, 'start');
expect('மயில்', 'ம', false, 'start');
expect('மேளம்', 'ம', false, 'has');     // ம் at the end, not மே at the start
expect('ஞாயிறு', 'ஞ', true, 'start');
expect('ஔவை', 'ஔ', false, 'start');
expect('Apple', 'a', false, 'start');
expect('banana', 'a', false, null);
const spots = (w, l) => U.letterSpots(w, l).map((b, i) => (b ? U.graphemes(w)[i] : '')).filter(Boolean).join(' ');
if (spots('சிங்கம்', 'ங') !== 'ங்') errors.push('letterSpots சிங்கம் ங: ' + spots('சிங்கம்', 'ங'));
if (spots('அன்னம்', 'ன') !== 'ன் ன') errors.push('letterSpots அன்னம் ன: ' + spots('அன்னம்', 'ன'));
if (spots('இலை', 'ல') !== 'லை') errors.push('letterSpots இலை ல: ' + spots('இலை', 'ல'));
if (errors.length) { console.log('letter-match: FAIL\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('letter-match: OK');
