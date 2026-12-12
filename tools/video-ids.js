// Reads YouTube links: video IDs, playlist IDs, channel IDs and @handles. Used by tools/update-videos.js
// and tested by tests/video-ids.js. No network here.

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// A video from any YouTube link: watch?v=, youtu.be/, /shorts/, /embed/, /live/, or the bare 11-letter ID.
function videoId(url) {
  const s = String(url || '').trim();
  if (VIDEO_ID.test(s)) return s;
  let u;
  try { u = new URL(/^https?:\/\//.test(s) ? s : 'https://' + s); } catch (e) { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1];
  else if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
    id = u.searchParams.get('v');
    const m = u.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);
    if (!id && m) id = m[2];
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

// A playlist from a link (?list=...) or the bare ID (PL..., UU..., OL..., FL..., RD...).
function playlistId(url) {
  const s = String(url || '').trim();
  if (/^(PL|UU|OL|FL|LL|RD)[A-Za-z0-9_-]{10,}$/.test(s)) return s;
  try { return new URL(/^https?:\/\//.test(s) ? s : 'https://' + s).searchParams.get('list'); } catch (e) { return null; }
}

// A channel: { id: 'UC...' } when the link says it, otherwise { handle: '@name' } (or { user: 'name' }) to look up.
function channelRef(url) {
  const s = String(url || '').trim();
  if (/^UC[A-Za-z0-9_-]{22}$/.test(s)) return { id: s };
  if (/^@[\w.-]+$/.test(s)) return { handle: s };
  let u;
  try { u = new URL(/^https?:\/\//.test(s) ? s : 'https://' + s); } catch (e) { return null; }
  const parts = u.pathname.split('/').filter(Boolean);
  if (parts[0] === 'channel' && /^UC[A-Za-z0-9_-]{22}$/.test(parts[1] || '')) return { id: parts[1] };
  if (parts[0] && parts[0].startsWith('@')) return { handle: decodeURIComponent(parts[0]) };
  if ((parts[0] === 'c' || parts[0] === 'user') && parts[1]) return { user: parts[1] };
  return null;
}

// A channel's uploads playlist: the channel ID with "UC" changed to "UU".
const uploadsOf = (channelId) => 'UU' + channelId.slice(2);

module.exports = { videoId, playlistId, channelRef, uploadsOf };
