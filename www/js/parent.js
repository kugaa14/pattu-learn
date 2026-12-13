// Parent area: opened only by holding the lock for CONFIG.parentHoldSeconds (parental gate).
// Children (profiles), start over, sound, tracing difficulty, WhatsApp contact, about and privacy.
// This is the ONLY place where the app can leave itself (the WhatsApp link).
(function () {
  'use strict';
  const { el, bi } = U;
  const ph = (id, vars) => { const p = U.phrase(id, vars); return bi(p.ta, p.en); };
  const avatarOf = (p) => (CONFIG.AVATARS || {})[p.avatar] || '🙂';
  const nameOf = (p, i) => p.name || '#' + (i + 1);

  // ---------- the lock: press and hold; a ring fills up; letting go early cancels
  function lockButton(onOpen) {
    const secs = CONFIG.parentHoldSeconds || 3;
    const ring = el('span.lock-ring', { html:
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="track" cx="32" cy="32" r="28" /><circle class="bar" cx="32" cy="32" r="28" /></svg>' });
    const btn = el('button.lock', { 'aria-label': 'Parent area (hold 3 seconds)' }, ring, el('span.lock-icon', null, '🔒'));
    let timer = 0, startedAt = 0, big = null;
    // while holding: a big ring in the middle of the screen (the finger hides the small one in the corner)
    const showBig = () => {
      const p = U.phrase('parentHold');
      big = el('div.hold-show', { 'aria-hidden': 'true' },
        el('div.hold-circle', { html: '<svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="28" /><circle class="bar" cx="32" cy="32" r="28" /></svg>' },
          el('span.hold-icon', null, '🔒')),
        el('p.hold-text', null, bi(p.ta, p.en)));
      big.style.setProperty('--hold', secs + 's');
      document.body.appendChild(big);
    };
    const hideBig = () => { if (big) big.remove(); big = null; };
    const cancel = () => {
      if (!timer) return;
      clearTimeout(timer); timer = 0;
      btn.classList.remove('holding');
      hideBig();
      if (Date.now() - startedAt < 800) {   // a quick tap: tell the parent what to do
        const p = U.phrase('parentHold');
        U.toast(p.ta, p.en, 3000);
      }
    };
    btn.style.setProperty('--hold', secs + 's');
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* old WebView */ }
      startedAt = Date.now();
      btn.classList.add('holding');
      showBig();
      timer = setTimeout(() => { timer = 0; btn.classList.remove('holding'); hideBig(); onOpen(); }, secs * 1000);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => btn.addEventListener(t, cancel));
    btn.addEventListener('contextmenu', (e) => e.preventDefault());   // no long-press menu
    return btn;
  }

  // ---------- a simple dialog box; resolves true (yes) or false
  function ask(text, yesId) {
    return new Promise((resolve) => {
      const close = (v) => { box.remove(); resolve(v); };
      const box = el('div.modal', null, el('div.modal-card', null,
        el('p.modal-text', null, text),
        el('div.modal-buttons', null,
          el('button.btn-big.secondary', { onclick: () => close(false) }, ph('cancel')),
          el('button.btn-big.danger', { onclick: () => close(true) }, ph(yesId || 'yes')))));
      document.body.appendChild(box);
    });
  }

  // ---------- add or change a child: first name (optional), level and an animal picture
  function editChild(profile) {
    return new Promise((resolve) => {
      let avatar = profile ? profile.avatar : Object.keys(CONFIG.AVATARS)[Store.state.profiles.length % 8];
      const input = el('input.name-input', { type: 'text', maxlength: 20, autocomplete: 'off', value: profile ? profile.name : '' });
      const pics = Object.keys(CONFIG.AVATARS).map((k) => el('button.avatar-pick' + (k === avatar ? '.on' : ''), {
        'aria-label': k,
        onclick: (e) => { avatar = k; pics.forEach((b) => b.classList.toggle('on', b === e.currentTarget)); },
      }, CONFIG.AVATARS[k]));
      let level = (profile && profile.level) || 1;
      const levels = LEVELS.map((L) => el('button.level-pick' + (L.level === level ? '.on' : ''), {
        onclick: (e) => { level = L.level; levels.forEach((b) => b.classList.toggle('on', b === e.currentTarget)); },
      }, el('span.level-icon', null, L.icon), bi(L.ta, L.en), el('span.level-ages', null, ph('ages', { n: L.ages }))));
      const close = (ok) => { box.remove(); resolve(ok ? { name: input.value, avatar, level } : null); };
      const box = el('div.modal', null, el('div.modal-card', null,
        el('label.field', null, ph('childName'), input),
        el('div.field', null, ph('level'), el('div.level-picks', null, levels)),
        el('div.field', null, ph('choosePic'), el('div.avatar-grid', null, pics)),
        el('div.modal-buttons', null,
          el('button.btn-big.secondary', { onclick: () => close(false) }, ph('cancel')),
          el('button.btn-big', { onclick: () => close(true) }, ph('done')))));
      document.body.appendChild(box);
    });
  }

  // ---------- WhatsApp: the parent chooses to message us; the app sends nothing itself
  function whatsAppNumber() {
    const n = String(CONFIG.WHATSAPP_NUMBER || '');
    return /^\d{8,15}$/.test(n) ? n : null;   // still the placeholder (94XXXXXXXXX) = not set
  }
  function openWhatsApp(info) {
    const num = whatsAppNumber();
    if (!num) { info.replaceChildren(ph('waNoNumber')); return; }
    const url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(CONFIG.WHATSAPP_MESSAGE || '');
    // In the Android app the link goes to the WhatsApp app, or to the browser if WhatsApp is missing.
    try { window.open(url, U.isNative() ? '_system' : '_blank'); } catch (e) { console.warn(e); }
    // Always show the number too, in case nothing opened (no WhatsApp, no browser).
    info.replaceChildren(ph('waFallback', { number: '+' + num }));
  }

  // ---------- how a child is doing in Practice: stars per section and level
  function progressTable(p) {
    const rows = App.sections.filter((s) => SKILLS[s.id]).map((s) => el('tr', null, el('th', null, bi(s.title.ta, s.title.en)),
      LEVELS.map((L) => {
        const sc = Practice.score(s, L.level, p.id);
        return el('td', null, '★ ' + sc.got + '/' + sc.max, el('i', { style: { width: 100 * sc.got / sc.max + '%', background: s.color } }));
      })));
    return el('table.progress', null, el('tr', null, el('th', null, ph('practice')),
      LEVELS.map((L) => el('th' + (L.level === (p.level || 1) ? '.on' : ''), null, L.icon + ' ' + L.ages))), rows);
  }

  // ---------- the parent area screen
  let tab = 'children';   // the open tab, kept while the app runs
  function screen(root, onClose) {
    const draw = () => {
      const s = Store.state;
      const kids = s.profiles.map((p, i) => el('div.child-card', null,
        el('span.child-avatar', null, avatarOf(p)),
        el('span.child-name', null, nameOf(p, i)),
        el('div.child-buttons', null,
          el('button.small-btn', { onclick: async () => {
            const r = await editChild(p); if (r) { Store.updateProfile(p.id, r); draw(); }
          } }, ph('edit')),
          el('button.small-btn', { onclick: async () => {
            const name = nameOf(p, i);
            if (await ask(ph('confirmReset', { name }), 'resetChild')) { Store.resetProgress(p.id); draw(); }
          } }, ph('resetChild')),
          s.profiles.length > 1 ? el('button.small-btn.warn', { onclick: async () => {
            const name = nameOf(p, i);
            if (await ask(ph('confirmRemove', { name }), 'removeChild')) { Store.removeProfile(p.id); draw(); }
          } }, ph('removeChild')) : null),
        progressTable(p)));
      const canAdd = s.profiles.length < Store.maxProfiles();
      const add = canAdd
        ? el('button.btn-big.add-child', { onclick: async () => {
          const r = await editChild(null); if (r) { Store.addProfile(r.name, r.avatar, r.level); draw(); }
        } }, '+ ', ph('newChild'))
        : el('p.note', null, ph('maxChildren', { n: Store.maxProfiles() }));

      const seg = (key, value, options, apply) => el('div.seg', null, options.map((o) => el('button' + (o.v === value ? '.on' : ''), {
        'aria-pressed': o.v === value ? 'true' : 'false',
        onclick: () => { apply(o.v); draw(); },
      }, ph(o.id))));
      const info = el('p.note.wa-info');
      const st = window.ScreenTime && ScreenTime.on() ? ScreenTime : null;
      const videosOn = !!(st && CONFIG.videos && CONFIG.videos.on);

      // the tabs: one topic per page instead of one long list
      const tabs = [
        { id: 'children', icon: '👧', label: 'children' },
        st ? { id: 'time', icon: '⏳', label: 'pTabTime' } : null,
        videosOn ? { id: 'videos', icon: '📺', label: 'pTabVideos' } : null,
        { id: 'settings', icon: '⚙️', label: 'pSettings' },
        { id: 'about', icon: 'ℹ️', label: 'pAbout' },
      ].filter(Boolean);
      if (!tabs.some((t) => t.id === tab)) tab = 'children';

      // the top line: today at a glance
      const sum = st && ScreenTime.summary();
      const leftText = !sum ? null : sum.state === 'bedtime' || sum.state === 'break' || sum.state === 'limit' ? '0'
        : sum.left == null ? null : String(sum.left);
      const glance = sum ? el('div.p-glance', null,
        el('button.p-stat', { onclick: () => { tab = 'time'; draw(); } },
          el('span.p-stat-num', null, String(sum.videos + sum.other), el('small', null, ' ', U.phrase('stMin').ta)),
          el('span.p-stat-label', null, ph('stToday')),
          el('span.p-stat-sub', null, '📺 ' + sum.videos + ' · ✏️ ' + sum.other)),
        el('button.p-stat' + (leftText === '0' ? '.done' : ''), { onclick: () => { tab = 'time'; draw(); } },
          leftText == null ? el('span.p-stat-num.small', null, ph('stNoLimit'))
            : el('span.p-stat-num', null, leftText, el('small', null, ' ', U.phrase('stMin').ta)),
          el('span.p-stat-label', null, ph('stLeftToday'))),
        el('button.p-stat', { onclick: () => { tab = 'children'; draw(); } },
          el('span.p-stat-num.avatars', null, s.profiles.map((p) => avatarOf(p)).join('')),
          el('span.p-stat-label', null, ph('children')))) : null;

      const bar = el('nav.p-tabs', { role: 'tablist', style: { gridTemplateColumns: `repeat(${tabs.length}, minmax(82px, 1fr))` } },
        tabs.map((t) => el('button.p-tab' + (t.id === tab ? '.on' : ''), {
          role: 'tab', 'aria-selected': t.id === tab ? 'true' : 'false',
          onclick: () => { tab = t.id; draw(); root.scrollTo && root.scrollTo(0, 0); window.scrollTo(0, 0); },
        }, el('span.p-tab-icon', null, t.icon), ph(t.label))));

      const pages = {
        children: () => [el('section.panel', null, el('h2', null, ph('children')), el('div.child-list', null, kids), add)],
        time: () => [ScreenTime.panel(draw, 'usage'), ScreenTime.panel(draw, 'limits')],
        videos: () => [ScreenTime.panel(draw, 'videos')],
        settings: () => [el('section.panel', null,
          el('div.setting', null, el('h2', null, ph('sound')),
            seg('sound', s.settings.sound !== false, [{ v: true, id: 'on' }, { v: false, id: 'off' }], (v) => {
              Store.setSetting('sound', v); if (!v) Sound.stop();
            })),
          el('div.setting', null, el('h2', null, ph('tracing')),
            seg('difficulty', Store.difficulty(), [{ v: 'easy', id: 'easy' }, { v: 'normal', id: 'normal' }], (v) => Store.setSetting('difficulty', v))),
          // painted pictures (watercolour PNGs) or the simple drawn SVGs; the other style fills any gap
          el('div.setting', null, el('h2', null, ph('pictures')),
            seg('pictures', s.settings.pictures || 'painted', [{ v: 'painted', id: 'painted' }, { v: 'drawn', id: 'drawn' }], (v) => Store.setSetting('pictures', v))))],
        about: () => [
          el('section.panel', null,
            el('button.btn-big.whatsapp', { onclick: () => openWhatsApp(info) }, el('span.wa-icon', null, '✆'), ph('contactUs')),
            el('p.note', null, ph('waNote')),
            info),
          el('section.panel', null,
            el('h2', null, ph('about')),
            // holding this line for 3 seconds switches the hidden screen-time test mode (1-minute limits)
            (st ? ScreenTime.testHold : (n) => n)(el('p', null, CONFIG.APP_NAME + ' · ' + U.phrase('version').ta + ' / ' + U.phrase('version').en + ' ' + CONFIG.VERSION), draw),
            el('p.note', null, ph('privacyShort')))],
      };

      root.replaceChildren(el('div.parent', null,
        el('div.parent-top', null,
          el('h1', null, ph('parentArea')),
          el('button.btn-big.secondary.close', { onclick: onClose }, ph('close'))),
        glance, bar,
        el('div.p-page', { role: 'tabpanel' }, pages[tab]())));
      // small phones: the tabs scroll sideways; keep the open one in view
      const onTab = bar.querySelector('.p-tab.on');
      if (onTab && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = onTab.offsetLeft - (bar.clientWidth - onTab.offsetWidth) / 2;
    };
    draw();
  }

  window.Parent = { lockButton, screen, ask, whatsAppNumber };
})();
