// Saved progress must survive updates: old formats are migrated, never thrown away.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const window = { U: { isNative: () => false } };
const ctx = vm.createContext({ window, U: window.U, console, localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout });
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'storage.js'), 'utf8'), ctx);
const S = window.Store;
const fail = (m) => { console.log('storage-migrate: FAIL ' + m); process.exit(1); };
// data saved without a version (oldest format) keeps its progress
const old = { profiles: [{ id: 'p1', name: 'Kavi', avatar: 'cat' }], currentProfile: 'p1', progress: { p1: { 'tamil-a': { done: true, stars: 2, wordStars: 1, attempts: 3 } } } };
const m = S.migrate(JSON.parse(JSON.stringify(old)));
if (m.dataVersion !== S.DATA_VERSION) fail('dataVersion not set');
if (m.progress.p1['tamil-a'].stars !== 2) fail('progress lost');
if (m.profiles[0].name !== 'Kavi') fail('profile lost');
if (!m.settings || m.settings.sound !== true) fail('settings not added');
if (S.migrate(null).profiles.length !== 1) fail('blank state wrong');
console.log('storage-migrate: OK');
