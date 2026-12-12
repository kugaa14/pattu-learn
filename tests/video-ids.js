// YouTube links (tools/video-ids.js) and the generated video list (www/data/videos.js).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { videoId, playlistId, channelRef, uploadsOf } = require('../tools/video-ids');
const errors = [];
const expect = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${what}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };

const V = 'AbCdEfGhI_-';
expect('watch', videoId('https://www.youtube.com/watch?v=' + V + '&t=10s'), V);
expect('mobile', videoId('https://m.youtube.com/watch?v=' + V), V);
expect('short link', videoId('https://youtu.be/' + V + '?si=xyz'), V);
expect('shorts', videoId('https://youtube.com/shorts/' + V), V);
expect('embed', videoId('https://www.youtube-nocookie.com/embed/' + V), V);
expect('live', videoId('youtube.com/live/' + V), V);
expect('bare', videoId(V), V);
expect('not youtube', videoId('https://example.com/watch?v=' + V), null);
expect('too short', videoId('https://youtu.be/abc'), null);

expect('playlist link', playlistId('https://www.youtube.com/playlist?list=PLabcdefghijklmnop'), 'PLabcdefghijklmnop');
expect('playlist in watch link', playlistId('https://www.youtube.com/watch?v=' + V + '&list=PLabcdefghijklmnop'), 'PLabcdefghijklmnop');
expect('playlist bare', playlistId('PLabcdefghijklmnop'), 'PLabcdefghijklmnop');

const UC = 'UC' + 'a'.repeat(22);
expect('channel id', channelRef(UC), { id: UC });
expect('channel link', channelRef('https://www.youtube.com/channel/' + UC + '/videos'), { id: UC });
expect('handle', channelRef('@kids.songs'), { handle: '@kids.songs' });
expect('handle link', channelRef('https://www.youtube.com/@kids.songs/shorts'), { handle: '@kids.songs' });
expect('user link', channelRef('https://www.youtube.com/user/oldname'), { user: 'oldname' });
expect('uploads', uploadsOf(UC), 'UU' + 'a'.repeat(22));

// the list the app reads: right fields, known subjects, sensible ages, no repeats
const file = path.join(__dirname, '..', 'www', 'data', 'videos.js');
const window = {};
vm.runInContext(fs.readFileSync(file, 'utf8'), vm.createContext({ window }));
const SUBJECTS = ['tamil-letters', 'english-letters', 'numbers', 'shapes', 'colours', 'rhymes', 'other'];
const seen = new Set();
for (const v of window.VIDEOS || errors.push('videos.js: no window.VIDEOS') && []) {
  const where = 'videos.js ' + v.id;
  if (v.platform !== 'youtube' || !/^[A-Za-z0-9_-]{11}$/.test(v.id)) errors.push(where + ': not a YouTube video ID');
  if (seen.has(v.id)) errors.push(where + ': listed twice');
  seen.add(v.id);
  if (!SUBJECTS.includes(v.subject)) errors.push(where + ': unknown subject ' + v.subject);
  if (!['ta', 'en', 'both'].includes(v.language)) errors.push(where + ': language must be ta, en or both');
  if (!(v.ageMin >= 2 && v.ageMax <= 12 && v.ageMin <= v.ageMax)) errors.push(where + ': ages ' + v.ageMin + '-' + v.ageMax);
  if (v.thumbnail && !fs.existsSync(path.join(__dirname, '..', 'www', v.thumbnail))) errors.push(where + ': thumbnail file missing ' + v.thumbnail);
}

if (errors.length) { console.log('video-ids: FAIL\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('video-ids: OK (' + seen.size + ' videos in the list)');
