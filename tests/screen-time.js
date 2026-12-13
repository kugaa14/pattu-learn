// Screen time rules (www/js/screen-time-core.js): counting, midnight, clock going back, limits, breaks, hours.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const window = {};
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'www', 'js', 'screen-time-core.js'), 'utf8'), vm.createContext({ window, Date, Math, Object, String, Number }));
const C = window.ScreenTimeCore;
const errors = [];
const expect = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${what}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
const at = (y, mo, d, h, mi, sec) => new Date(y, mo - 1, d, h, mi, sec || 0).getTime();

// run(s, from, seconds, active, kind): one tick per second
function run(s, from, secs, active, kind) {
  s.lastTick = from;
  for (let i = 1; i <= secs; i++) C.tick(s, from + i * 1000, active, kind);
  return from + secs * 1000;
}

// 1. counting: only active seconds, videos and other apart
let s = C.blank();
let t = run(s, at(2026, 12, 12, 10, 0), 120, true, 'videos');
t = run(s, t, 60, false, 'videos');
t = run(s, t, 30, true, 'other');
expect('counted', C.today(s, t), { videos: 120, other: 30 });

// 2. a long gap (phone asleep) is not counted; a clock going back is not counted and nothing is lost
C.tick(s, t + 600000, true, 'videos');
expect('sleep gap', C.today(s, t).videos, 120);
C.tick(s, t - 3600000, true, 'videos');
expect('clock back', C.today(s, t), { videos: 120, other: 30 });

// 3. midnight: a new day starts at 0
s = C.blank();
t = run(s, at(2026, 12, 12, 23, 59, 0), 120, true, 'other');
expect('before midnight', s.days['2026-12-12'].other, 59);   // the second ending at 00:00 is the new day's
expect('after midnight', s.days['2026-12-13'].other, 61);

// 4. daily limit, warning, limit
s = C.blank(); s.settings.daily = 10;
t = run(s, at(2026, 12, 12, 9, 0), 7 * 60, true, 'other');
expect('ok', C.check(s, t, false).state, 'ok');
t = run(s, t, 60 + 30, true, 'other');
expect('warn', C.check(s, t, false), { state: 'warn', left: 90 });
t = run(s, t, 90, true, 'videos');
expect('limit', C.check(s, t, true).state, 'limit');
C.addMinutes(s, t, 10);
expect('+10 minutes', C.check(s, t, true).state, 'ok');
C.freeToday(s, t);
t = run(s, t, 3600, true, 'videos');
expect('free today', C.check(s, t, true).state, 'ok');
expect('free only today', C.check(s, at(2026, 12, 13, 9, 0), true).state, 'ok');   // tomorrow: 0 used again

// 5. videos only: activities are free, videos are limited
s = C.blank(); s.settings.daily = 5; s.settings.applyTo = 'videos';
t = run(s, at(2026, 12, 12, 9, 0), 600, true, 'other');
expect('videos only: activities free', C.check(s, t, false).state, 'ok');
t = run(s, t, 300, true, 'videos');
expect('videos only: limit', C.check(s, t, true).state, 'limit');
expect('videos only: rest of app still ok', C.check(s, t, false).state, 'ok');

// 6. separate video limit on top of a whole-app limit
s = C.blank(); s.settings.daily = 60; s.settings.videoDaily = 5;
t = run(s, at(2026, 12, 12, 9, 0), 300, true, 'videos');
expect('video limit', C.check(s, t, true).state, 'limit');
expect('video limit: activities ok', C.check(s, t, false).state, 'ok');

// 6b. both limits: the old "videos only" switch becomes the video limit; videos never more than the whole app
s = C.clean({ settings: { daily: 20, applyTo: 'videos' } });
expect('old videos-only -> video limit', s.settings.videoDaily, 20);
expect('old videos-only -> no whole-app limit', s.settings.daily, 0);
s = C.clean({ settings: { daily: 30, videoDaily: 45 } });
expect('video limit cut to whole app', s.settings.videoDaily, 30);
s = C.clean({ settings: { daily: 0, videoDaily: 45 } });
expect('video limit alone stays', s.settings.videoDaily, 45);

// 7. session and break; a long pause counts as a break
s = C.blank(); s.settings.session = 10; s.settings.breakMins = 5;
t = run(s, at(2026, 12, 12, 9, 0), 600, true, 'other');
expect('break due', C.check(s, t, false).state, 'breakDue');
C.startBreak(s, t);
expect('in break', C.check(s, t + 60000, false), { state: 'break', left: 240 });
expect('break over', C.check(s, t + 300001, false).state, 'ok');
s = C.blank(); s.settings.session = 10; s.settings.breakMins = 5;
t = run(s, at(2026, 12, 12, 9, 0), 500, true, 'other');
t = run(s, t + 6 * 60000, 200, true, 'other');
expect('pause = break', C.check(s, t, false).state, 'ok');

// 8. allowed hours, also across midnight
s = C.blank(); s.settings.hours = { from: '07:00', to: '19:30' };
expect('7:00 ok', C.check(s, at(2026, 12, 12, 7, 0), false).state, 'ok');
expect('19:29 ok', C.check(s, at(2026, 12, 12, 19, 29), false).state, 'ok');
expect('19:30 bedtime', C.check(s, at(2026, 12, 12, 19, 30), false).state, 'bedtime');
expect('6:59 bedtime', C.check(s, at(2026, 12, 12, 6, 59), false).state, 'bedtime');
s.settings.hours = { from: '20:00', to: '02:00' };
expect('across midnight 01:00', C.check(s, at(2026, 12, 12, 1, 0), false).state, 'ok');
expect('across midnight 03:00', C.check(s, at(2026, 12, 12, 3, 0), false).state, 'bedtime');

// 9. reset today, last 7 days, old days dropped, damaged saved data
s = C.blank(); s.settings.daily = 5;
t = run(s, at(2026, 12, 12, 9, 0), 330, true, 'other');
expect('limit before reset', C.check(s, t, false).state, 'limit');
C.resetToday(s, t);
expect('reset', C.check(s, t, false).state, 'ok');
for (let d = 1; d <= 20; d++) run(s, at(2026, 11, d, 9, 0), 2, true, 'other');
expect('keeps 14 days', Object.keys(s.days).length, 14);
expect('7 days', C.lastDays(s, at(2026, 12, 12, 9, 0), 7).map((x) => x.day), [6, 7, 8, 9, 10, 11, 12]);
expect('damaged', C.clean('x').settings.daily, 0);
expect('old settings kept', C.clean({ settings: { daily: 30 } }).settings, Object.assign(C.blank().settings, { daily: 30 }));

if (errors.length) { console.log('screen-time: FAIL\n  ' + errors.join('\n  ')); process.exit(1); }
console.log('screen-time: OK');
