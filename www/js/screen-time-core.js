// Screen time: the counting and the rules, with no screen (tested in Node: tests/screen-time.js).
// js/screen-time.js draws the warnings, the break / rest / bedtime screens and the parent panel.
//
// Saved object (its own key, never inside the children's progress):
// {
//   v: 1,
//   settings: { daily, videoDaily, session, breakMins, hours: null | { from: '07:00', to: '19:30' },
//               applyTo: 'all' (old saves: 'videos', see fitLimits), youtube, ageMin, ageMax, test },   minutes; 0 = no limit
//   daily = whole app, videoDaily = videos only (never more than daily when both are set)
//   days:     { '2026-12-12': { videos: seconds, other: seconds } }           last 14 days only
//   session:  { secs, last }   active seconds since the last break; last = time of the last counted second
//   breakUntil: time (ms) when the break ends, 0 = no break
//   extra:    { day, mins, free }   the parent's "+10 minutes" / "unlock for today", for that day only
//   lastTick: time (ms) of the last tick
// }
(function () {
  'use strict';
  const KEEP_DAYS = 14;
  const MAX_STEP = 30;   // seconds: a longer gap between ticks (phone asleep, clock changed) is not counted

  const defaults = () => ({
    daily: 0, videoDaily: 0, session: 0, breakMins: 5, hours: null,
    applyTo: 'all', youtube: true, ageMin: 3, ageMax: 8, test: false,
  });
  const blank = () => ({ v: 1, settings: defaults(), days: {}, session: { secs: 0, last: 0 }, breakUntil: 0, extra: { day: '', mins: 0, free: false }, lastTick: 0 });

  // Bring a saved object (maybe old, maybe damaged) to the full shape.
  function clean(s) {
    const b = blank();
    if (!s || typeof s !== 'object') return b;
    const out = Object.assign(b, s);
    out.settings = Object.assign(defaults(), s.settings || {});
    out.days = s.days && typeof s.days === 'object' ? s.days : {};
    out.session = Object.assign({ secs: 0, last: 0 }, s.session || {});
    out.extra = Object.assign({ day: '', mins: 0, free: false }, s.extra || {});
    fitLimits(out.settings);
    return out;
  }

  // The parent can set both a whole-app limit (daily) and a videos-only limit (videoDaily).
  // The old switch "the limit is for: videos only" becomes the videos-only limit. Videos never get more than the whole app.
  function fitLimits(st) {
    if (st.applyTo === 'videos') {
      if (st.daily > 0) st.videoDaily = st.videoDaily > 0 ? Math.min(st.videoDaily, st.daily) : st.daily;
      st.daily = 0;
      st.applyTo = 'all';
    }
    if (st.daily > 0 && st.videoDaily > st.daily) st.videoDaily = st.daily;
    return st;
  }

  const pad = (n) => String(n).padStart(2, '0');
  // the local date, '2026-12-12' (a new day starts at local midnight)
  const dayKey = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const today = (s, now) => s.days[dayKey(now)] || { videos: 0, other: 0 };

  // One tick. active: the app is seen and in use; kind: 'videos' | 'other'.
  // A clock that jumps backwards (or a long sleep) gives a step that is not counted; what was counted stays.
  function tick(s, now, active, kind) {
    const step = (now - s.lastTick) / 1000;
    s.lastTick = now;
    if (!active || !(step > 0) || step > MAX_STEP) return 0;
    const key = dayKey(now);
    const d = (s.days[key] = s.days[key] || { videos: 0, other: 0 });
    d[kind === 'videos' ? 'videos' : 'other'] += step;
    // a pause as long as a break counts as a break
    if (now - s.session.last > s.settings.breakMins * 60000) s.session.secs = 0;
    s.session.secs += step;
    s.session.last = now;
    const keys = Object.keys(s.days).sort();
    while (keys.length > KEEP_DAYS) delete s.days[keys.shift()];
    return step;
  }

  // minutes since midnight, from '07:30'
  const minutesOf = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return h * 60 + (m || 0); };
  function outsideHours(s, now) {
    const h = s.settings.hours;
    if (!h || !h.from || !h.to) return false;
    const d = new Date(now), m = d.getHours() * 60 + d.getMinutes(), from = minutesOf(h.from), to = minutesOf(h.to);
    if (from === to) return false;
    const inside = from < to ? m >= from && m < to : m >= from || m < to;   // from > to: allowed across midnight
    return !inside;
  }

  // What should happen now. onVideos: the child is on the video page.
  // Returns { state: 'ok' | 'warn' | 'limit' | 'breakDue' | 'break' | 'bedtime', left (seconds or null), kind }
  function check(s, now, onVideos, warnSecs) {
    const st = s.settings, key = dayKey(now);
    const extraToday = s.extra.day === key ? s.extra : { mins: 0, free: false };
    const applies = st.applyTo !== 'videos' || onVideos;
    if (extraToday.free) return { state: 'ok', left: null };
    if (applies && outsideHours(s, now)) return { state: 'bedtime', left: null };
    if (applies && s.breakUntil > now) return { state: 'break', left: Math.ceil((s.breakUntil - now) / 1000) };
    const d = today(s, now);
    const lefts = [];
    if (st.daily > 0 && applies) lefts.push((st.daily + extraToday.mins) * 60 - (st.applyTo === 'videos' ? d.videos : d.videos + d.other));
    if (st.videoDaily > 0 && onVideos) lefts.push((st.videoDaily + extraToday.mins) * 60 - d.videos);
    const left = lefts.length ? Math.min(...lefts) : null;
    if (left != null && left <= 0) return { state: 'limit', left: 0, kind: onVideos ? 'videos' : 'app' };
    if (applies && st.session > 0 && s.session.secs >= st.session * 60) return { state: 'breakDue', left };
    if (left != null && left <= (warnSecs || 120)) return { state: 'warn', left };
    return { state: 'ok', left };
  }

  function startBreak(s, now) { s.breakUntil = now + s.settings.breakMins * 60000; s.session.secs = 0; s.session.last = now; }
  function endBreak(s, now) { s.breakUntil = 0; s.session.secs = 0; s.session.last = now; }
  function addMinutes(s, now, mins) {
    const key = dayKey(now);
    if (s.extra.day !== key) s.extra = { day: key, mins: 0, free: false };
    s.extra.mins += mins;
    endBreak(s, now);
  }
  function freeToday(s, now) { s.extra = { day: dayKey(now), mins: 0, free: true }; endBreak(s, now); }
  function resetToday(s, now) {
    delete s.days[dayKey(now)];
    s.extra = { day: '', mins: 0, free: false };
    endBreak(s, now);
  }
  // the last n days, oldest first: [{ key, day (date of the month), videos, other }] in seconds
  function lastDays(s, now, n) {
    const out = [];
    for (let i = (n || 7) - 1; i >= 0; i--) {
      const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i);
      const key = dayKey(d.getTime()), u = s.days[key] || { videos: 0, other: 0 };
      out.push({ key, day: d.getDate(), videos: u.videos, other: u.other });
    }
    return out;
  }

  window.ScreenTimeCore = { blank, clean, fitLimits, dayKey, today, tick, check, outsideHours, startBreak, endBreak, addMinutes, freeToday, resetToday, lastDays };
})();
