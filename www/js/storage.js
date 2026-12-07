// Saving progress on the device.
// In the Android app: @capacitor/preferences. In Chrome: localStorage.
// Everything is kept in ONE saved object (see blankState). When its format changes,
// raise DATA_VERSION and add a step to migrate() so old progress is kept, never deleted.
(function () {
  'use strict';
  const KEY = 'pattu-learn-state';
  const DATA_VERSION = 1;

  function blankState() {
    return {
      dataVersion: DATA_VERSION,
      profiles: [{ id: 'p1', name: '', avatar: 'elephant' }],
      currentProfile: 'p1',
      settings: { sound: true, difficulty: null },   // null = CONFIG.tracing.defaultDifficulty
      progress: {},   // progress[profileId][itemId] = { done, stars, wordStars, attempts }
    };
  }

  // Bring saved data from any older version up to DATA_VERSION.
  function migrate(s) {
    if (!s || typeof s !== 'object') return blankState();
    if (!s.dataVersion) s.dataVersion = 1;   // first version: nothing to change
    // Example for later:  if (s.dataVersion === 1) { ...convert...; s.dataVersion = 2; }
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
  async function readRaw() {
    const P = prefs();
    if (P) return (await P.get({ key: KEY })).value;
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  async function writeRaw(text) {
    const P = prefs();
    if (P) return P.set({ key: KEY, value: text });
    try { localStorage.setItem(KEY, text); } catch (e) { console.warn('Could not save', e); }
  }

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
    save() {   // waits a moment so many quick changes become one write
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => writeRaw(JSON.stringify(state)), 300);
    },
    profile() { return state.profiles.find((p) => p.id === state.currentProfile) || state.profiles[0]; },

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
    difficulty() { return state.settings.difficulty || CONFIG.tracing.defaultDifficulty; },
    tracing() { return CONFIG.tracing[this.difficulty()] || CONFIG.tracing.normal; },
  };

  window.Store = Store;
})();
