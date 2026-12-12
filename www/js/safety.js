// A second safety layer: nothing in the app may open another page, app or website.
// The only way out is the parent's WhatsApp button (wa.me), which is behind the 3-second lock.
// (The YouTube frames are also sandboxed and covered, see js/video-youtube.js.)
(function () {
  'use strict';
  const allowed = (url) => /^https:\/\/wa\.me\//.test(String(url || ''));
  const open = window.open;
  window.open = function (url, ...rest) {
    if (allowed(url)) return open.call(window, url, ...rest);
    console.warn('Blocked: opening', url);
    return null;
  };
  // a link to another site, wherever it comes from, does nothing
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (a && a.origin !== location.origin && !allowed(a.href)) { e.preventDefault(); console.warn('Blocked: link to', a.href); }
  }, true);
})();
