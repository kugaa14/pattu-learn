// Saving progress on the device.
// In the Android app: @capacitor/preferences. In Chrome: localStorage.
// Everything is kept in ONE saved object (see blankState). When its format changes,
// raise DATA_VERSION and add a step to migrate() so old progress is kept, never deleted.
(function () {
  'use strict';
  const KEY = 'pattu-learn-state';
  const DATA_VERSION = 2;   // 2: every child has a level (1, 2 or 3)

  function blankState() {
    return {
      dataVersion: DATA_VERSION,
      profiles: [{ id: 'p1', name: '', avatar: 'elephant', level: 1 }],
      currentProfile: 'p1',
      settings: { sound: true, difficulty: null, pictures: 'painted' },   // pictures: 'painted' | 'drawn'   // null = CONFIG.tracing.defaultDifficulty
      progress: {},   // progress[profileId][itemId] = { done, stars, wordStars, attempts }
                      // itemId: 'tamil-a' (a letter) or 'skill-tamil-read' (a Practice skill)
    };
  }

  const cleanLevel = (n) => ([1, 2, 3].includes(Number(n)) ? Number(n) : 1);

  // Bring saved data from any older version up to DATA_VERSION.
  function migrate(s) {
    if (!s || typeof s !== 'object') return blankState();
    if (!s.dataVersion) s.dataVersion = 1;   // first version: nothing to change
    if (s.dataVersion === 1) { (s.profiles || []).forEach((p) => { p.level = cleanLevel(p.level); }); s.dataVersion = 2; }
    const base = blankState();
    for (const k in base) if (s[k] == null) s[k] = base[k];
    s.settings = Object.assign(base.settings, s.settings);
    return s;
  }

  // --- low-level key/value store
  function prefs() {
    const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences;
    return U.isNative() && P ? P : null;
  }
  async function readRaw(key) {
    const P = prefs();
    if (P) return (await P.get({ key: key || KEY })).value;
    try { return localStorage.getItem(key || KEY); } catch (e) { return null; }
  }
  async function writeRaw(text, key) {
    const P = prefs();
    if (P) return P.set({ key: key || KEY, value: text });
    try { localStorage.setItem(key || KEY, text); } catch (e) { console.warn('Could not save', e); }
  }

  // A first name only, kept short; stays on this device.
  const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

  let state = blankState();
  let saveTimer = 0;

  const Store = {
    DATA_VERSION,
    migrate,
    async load() {
      let raw = null;
      try { raw = await readRaw(); } catch (e) { console.warn(e); }
      let parsed = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch (e) { console.warn('Saved data unreadable, starting fresh'); }
      state = migrate(parsed);
      return state;
    },
    get state() { return state; },
    // Other features (screen time, videos) keep their own saved object under their own key, apart from
    // the children's progress, so switching such a feature off or removing it never touches progress.
    async loadOther(key) {
      try { const raw = await readRaw(key); return raw ? JSON.parse(raw) : null; } catch (e) { console.warn(e); return null; }
    },
    saveOther(key, obj) { try { return writeRaw(JSON.stringify(obj), key); } catch (e) { console.warn(e); } return null; },
    save() {   // waits a moment so many quick changes become one write
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => writeRaw(JSON.stringify(state)), 300);
    },
    profile() { return state.profiles.find((p) => p.id === state.currentProfile) || state.profiles[0]; },

    level() { return cleanLevel(this.profile().level); },   // where this child starts in Practice; size of the Play games

    // Progress of the current child for one item ('tamil-a').
    item(itemId) {
      const pid = state.currentProfile;
      const all = (state.progress[pid] = state.progress[pid] || {});
      return (all[itemId] = all[itemId] || { done: false, stars: 0, wordStars: 0, attempts: 0 });
    },
    peek(itemId) {
      const all = state.progress[state.currentProfile] || {};
      return all[itemId] || { done: false, stars: 0, wordStars: 0, attempts: 0 };
    },
    // result from an activity: { stars, saveAs: 'stars' | 'wordStars' }
    record(itemId, result) {
      const p = this.item(itemId);
      if (result && result.saveAs && result.stars) p[result.saveAs] = Math.max(p[result.saveAs] || 0, result.stars);
      this.save();
    },
    countAttempt(itemId) { this.item(itemId).attempts++; this.save(); },
    markDone(itemId) { this.item(itemId).done = true; this.save(); },
    // --- children (profiles): up to CONFIG.maxProfiles, always at least one
    maxProfiles() { return (window.CONFIG && CONFIG.maxProfiles) || 4; },
    useProfile(id) {
      if (state.profiles.some((p) => p.id === id)) { state.currentProfile = id; this.save(); }
    },
    addProfile(name, avatar, level) {
      if (state.profiles.length >= this.maxProfiles()) return null;
      let n = 1;
      while (state.profiles.some((p) => p.id === 'p' + n)) n++;
      const p = { id: 'p' + n, name: cleanName(name), avatar: avatar || 'elephant', level: cleanLevel(level) };
      state.profiles.push(p);
      this.save();
      return p;
    },
    updateProfile(id, changes) {
      const p = state.profiles.find((x) => x.id === id);
      if (!p) return;
      if (changes.name != null) p.name = cleanName(changes.name);
      if (changes.avatar) p.avatar = changes.avatar;
      if (changes.level) p.level = cleanLevel(changes.level);
      this.save();
    },
    // The parent chose to remove this child: their progress goes too. The last child cannot be removed.
    removeProfile(id) {
      if (state.profiles.length <= 1) return false;
      state.profiles = state.profiles.filter((p) => p.id !== id);
      delete state.progress[id];
      if (state.currentProfile === id) state.currentProfile = state.profiles[0].id;
      this.save();
      return true;
    },
    resetProgress(id) { delete state.progress[id]; this.save(); },
    setSetting(key, value) { state.settings[key] = value; this.save(); },

    difficulty() { return state.settings.difficulty || CONFIG.tracing.defaultDifficulty; },
    tracing() { return CONFIG.tracing[this.difficulty()] || CONFIG.tracing.normal; },
  };

  window.Store = Store;
})();
