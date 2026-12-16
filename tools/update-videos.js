// Makes the app's video list from video-sources.json (and video-overrides.json):   npm run videos
// Writes www/data/videos.js (the ONLY video file the app reads) and the thumbnails in www/images/videos/.
//
// Free and without a key: single videos (YouTube oEmbed for the title), playlists and channels (YouTube's public
// RSS feeds, the latest ~15 videos). With YOUTUBE_API_KEY in the file .env (never saved in git) playlists and
// channels give ALL their videos (YouTube Data API, free quota).
// A source that fails prints a warning; the others still work. Then: npm run sw, npm test.
const fs = require('fs');
const path = require('path');
const { videoId, playlistId, channelRef, uploadsOf } = require('./video-ids');

const ROOT = path.join(__dirname, '..');
// --sources=other.json reads another list (for trying things out)
const arg = process.argv.find((a) => a.startsWith('--sources='));
const SOURCES = arg ? path.resolve(arg.slice(10)) : path.join(ROOT, 'video-sources.json');
const OVERRIDES = path.join(ROOT, 'video-overrides.json');
const OUT = path.join(ROOT, 'www', 'data', 'videos.js');
const THUMBS = path.join(ROOT, 'www', 'images', 'videos');
const SUBJECTS = ['tamil-letters', 'english-letters', 'numbers', 'shapes', 'colours', 'rhymes', 'other'];
const LANGS = ['ta', 'en', 'both'];

// .env: KEY=value lines (no package needed)
function readEnv() {
  const env = {};
  const f = path.join(ROOT, '.env');
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return Object.assign(env, process.env);
}
const ENV = readEnv();
const KEY = ENV.YOUTUBE_API_KEY || '';

const warnings = [];
const warn = (m) => { warnings.push(m); console.log('  ! ' + m); };
const readJson = (f, fallback) => {
  if (!fs.existsSync(f)) return fallback;
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.log('Cannot read ' + path.basename(f) + ': ' + e.message); process.exit(1); }
};

// one web request: at most 20 seconds, tried twice (a slow or dropped connection is common)
async function get(url, as, again) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (video list maker)', 'Accept-Language': 'en' } });
    if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { http: r.status });
    return as === 'json' ? r.json() : as === 'buffer' ? Buffer.from(await r.arrayBuffer()) : r.text();
  } catch (e) {
    if (again || (e.http && e.http < 500)) throw e;
    await new Promise((ok) => setTimeout(ok, 1500));
    return get(url, as, true);
  }
}
const decode = (s) => String(s || '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// ---------- YouTube
// title and channel name of one video (oEmbed): { title, channel }
async function titleOf(id) {
  try {
    const j = await get('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), 'json');
    return { title: j.title, channel: j.author_name || null };
  } catch (e) { warn(`video ${id}: no title from YouTube (${e.message}); is it private or deleted?`); return {}; }
}

async function playlistVideos(list, max) {
  if (KEY) {
    const out = [];
    let page = '';
    do {
      const j = await get('https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=' + list + '&key=' + KEY + (page ? '&pageToken=' + page : ''), 'json');
      for (const it of j.items || []) {
        const t = it.snippet.title;
        if (t === 'Private video' || t === 'Deleted video') continue;
        out.push({ id: it.snippet.resourceId.videoId, title: t, channel: it.snippet.videoOwnerChannelTitle || it.snippet.channelTitle || null });
      }
      page = j.nextPageToken;
    } while (page && out.length < max);
    return out.slice(0, max);
  }
  const xml = await get('https://www.youtube.com/feeds/videos.xml?playlist_id=' + list);
  return rss(xml).slice(0, max);
}
function rss(xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => ({
    id: (m[1].match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1],
    title: decode((m[1].match(/<title>([^<]*)<\/title>/) || [])[1]),
    channel: decode((m[1].match(/<author>\s*<name>([^<]*)<\/name>/) || [])[1]) || null,
  })).filter((v) => v.id);
}

async function channelId(ref, url) {
  if (ref.id) return ref.id;
  const name = ref.handle || ref.user;
  if (KEY && ref.handle) {
    try {
      const j = await get('https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=' + encodeURIComponent(ref.handle) + '&key=' + KEY, 'json');
      if (j.items && j.items[0]) return j.items[0].id;
    } catch (e) { /* try the page below */ }
  }
  try {   // the channel's own page names its ID once (read only to find the ID)
    const page = await get('https://www.youtube.com/' + (ref.handle ? encodeURIComponent(ref.handle) : 'user/' + encodeURIComponent(ref.user)));
    // the page's own channel (other channels' IDs appear on the page too, so the order matters)
    const m = page.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})"/) ||
      page.match(/"externalId":"(UC[A-Za-z0-9_-]{22})"/) || page.match(/<meta itemprop="(?:identifier|channelId)" content="(UC[A-Za-z0-9_-]{22})"/);
    if (m) return m[1];
  } catch (e) { /* below */ }
  warn(`channel ${name} (${url}): could not find its ID. Open the channel on YouTube, tap "About" > "Share channel" >
     "Copy channel ID" and put that ID (UC...) as the "url" in video-sources.json.`);
  return null;
}

// ---------- the list
async function fromSource(src, i) {
  const where = `source ${i + 1} (${src.type})`;
  if (src.sample) return [];
  const base = {
    source: i,     // which line of video-sources.json: the app mixes the sources
    subject: src.subject || 'other', language: src.language || 'ta',
    ageMin: src.ageMin != null ? src.ageMin : 3, ageMax: src.ageMax != null ? src.ageMax : 8,
  };
  if (!SUBJECTS.includes(base.subject)) warn(`${where}: unknown subject "${base.subject}" (use ${SUBJECTS.join(', ')})`);
  if (!LANGS.includes(base.language)) warn(`${where}: language must be ta, en or both`);
  const max = src.max || 200;
  let found = [];
  try {
    if (src.type === 'youtube-video') {
      const id = videoId(src.url);
      if (!id) { warn(`${where}: no YouTube video ID in "${src.url}"`); return []; }
      const one = await titleOf(id);
      found = [{ id, title: src.title_en || one.title || id, title_ta: src.title_ta, channel: one.channel, shape: /\/shorts\//.test(src.url) ? 'short' : null }];
    } else if (src.type === 'youtube-playlist') {
      const list = playlistId(src.url);
      if (!list) { warn(`${where}: no playlist ID in "${src.url}"`); return []; }
      found = await playlistVideos(list, max);
    } else if (src.type === 'youtube-channel') {
      const ref = channelRef(src.url);
      if (!ref) { warn(`${where}: not a channel link: "${src.url}"`); return []; }
      const id = await channelId(ref, src.url);
      if (!id) return [];
      // a /shorts link (or "shorts": true): only the channel's Shorts (YouTube's list UUSH...);
      // a /videos link (or "shorts": false): only its ordinary wide videos (UULF...); otherwise all uploads (UU...)
      const shorts = src.shorts != null ? src.shorts : /\/shorts\/?$/.test(src.url) ? true : /\/videos\/?$/.test(src.url) ? false : null;
      found = await playlistVideos(shorts === true ? 'UUSH' + id.slice(2) : shorts === false ? 'UULF' + id.slice(2) : uploadsOf(id), max);
      if (shorts != null) found.forEach((v) => { v.shape = shorts ? 'short' : 'wide'; });
    } else { warn(`${where}: unknown type (use youtube-video, youtube-playlist or youtube-channel)`); return []; }
  } catch (e) { warn(`${where} "${src.url}": ${e.message}. Skipped this time.`); return []; }
  console.log(`  ${where}: ${found.length} video(s)`);
  // live streams (often many hours long) are left out of a children's feed, unless the source says "live": true
  if (!src.live) found = found.filter((v) => !/(^|\W)LIVE(\W|$)|🔴|24\s*hours/i.test(v.title || ''));
  // "skip": leave out videos whose title matches (words separated by |, any case), e.g. adverts or other languages
  if (src.skip) { const re = new RegExp(src.skip, 'i'); found = found.filter((v) => !re.test(v.title || '')); }
  // "only": keep just these video IDs from the playlist or channel
  if (Array.isArray(src.only)) { const keep = new Set(src.only); found = found.filter((v) => keep.has(v.id)); }
  const per = src.items || {};   // per-video changes inside a playlist or channel: { "<video ID>": { subject, ... } }
  // titles without #hashtags (YouTube Shorts are full of them)
  const tidy = (t) => String(t || '').replace(/(^|\s)#[^\s#]*/g, ' ').replace(/\s{2,}/g, ' ').trim();
  return found.map((v) => Object.assign({ platform: 'youtube', id: v.id, title_en: tidy(v.title) || v.id, title_ta: v.title_ta || '',
    channel: src.channel || v.channel || null,
    shape: src.shape || v.shape || null, maxMinutes: src.maxMinutes || null }, base,
    src.guess ? guess(v.title) : {}, per[v.id] || {},
    { sourceUrl: 'https://www.youtube.com/watch?v=' + v.id }));
}

// "guess": true on a source: subject and language from the title (Tamil letters in it = Tamil). "items" still win.
const GUESS = [
  ['tamil-letters', /tamil (letters?|alphabets?|vowels?|consonants?)|உயிர் எழுத்து|மெய் எழுத்து|எழுத்துக்கள்|எழுத்துகள்|ezhuth/i],
  ['numbers', /\bcount(ing|s)?\b|number|\b1 ?(to|-) ?(5|10|20)\b|\b123\b|எண்கள்/i],
  ['colours', /colou?r|நிறம்|வண்ண/i],
  ['shapes', /shape|triangle|circle|square|வடிவ/i],
  ['english-letters', /alphabet|\babc\b|phonics?|\bletters?\b|\b[a-z]{1,2} sound\b|sound!|spelling/i],
  ['rhymes', /song|rhyme|nursery|\bsing(ing)?\b|பாடல்|பாட்டு/i],
];
function guess(title) {
  const t = String(title || ''), out = {};
  if (/[\u0B80-\u0BFF]/.test(t)) out.language = 'ta';
  const hit = GUESS.find(([, re]) => re.test(t));
  if (hit) out.subject = hit[0];
  return out;
}

// "short" (a 9:16 YouTube Short) or "wide" (an ordinary 16:9 video): YouTube opens /shorts/<id> only for a Short
// and sends anything else on to /watch.
async function shapeOf(id) {
  try {
    const r = await fetch('https://www.youtube.com/shorts/' + id, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (video list maker)' } });
    return r.status === 200 ? 'short' : 'wide';
  } catch (e) { warn(`video ${id}: could not tell if it is a Short (${e.message}); shown as a wide video`); return 'wide'; }
}

// lengths in seconds, only with YOUTUBE_API_KEY (50 videos a request): { <id>: seconds }
async function lengths(ids) {
  const out = {};
  if (!KEY) return out;
  for (let i = 0; i < ids.length; i += 50) {
    try {
      const j = await get('https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=' + ids.slice(i, i + 50).join(',') + '&key=' + KEY, 'json');
      for (const it of j.items || []) {
        const m = String(it.contentDetails.duration).match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        if (m) out[it.id] = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
      }
    } catch (e) { warn(`video lengths: ${e.message}`); }
  }
  return out;
}

async function thumbnail(id) {
  const file = path.join(THUMBS, id + '.jpg');
  if (fs.existsSync(file)) return 'images/videos/' + id + '.jpg';
  for (const size of ['hqdefault', 'mqdefault']) {
    try {
      fs.writeFileSync(file, await get(`https://i.ytimg.com/vi/${id}/${size}.jpg`, 'buffer'));
      return 'images/videos/' + id + '.jpg';
    } catch (e) { /* next size */ }
  }
  warn(`video ${id}: no thumbnail (the card shows a plain picture)`);
  return null;
}

async function main() {
  const sources = readJson(SOURCES, { sources: [] }).sources || [];
  const over = readJson(OVERRIDES, { videos: {}, blocked: [] });
  const blocked = new Set((over.blocked || []).map((x) => videoId(x) || x));
  console.log(`Reading ${sources.length} source(s)${KEY ? ' (with YouTube API key: all videos)' : ' (no API key: latest ~15 per playlist/channel)'}`);
  const all = [];
  for (let i = 0; i < sources.length; i++) all.push(...(await fromSource(sources[i], i)));
  // remove repeats (the first source wins), blocked videos; then the overrides file (never overwritten)
  const seen = new Set();
  const list = [];
  for (const v of all) {
    if (seen.has(v.id) || blocked.has(v.id)) continue;
    seen.add(v.id);
    list.push(Object.assign(v, (over.videos || {})[v.id] || {}));
  }
  for (const v of list) if (v.shape !== 'short' && v.shape !== 'wide') v.shape = await shapeOf(v.id);
  // "maxMinutes" on a source: longer videos are left out (needs the API key to know the length)
  const secs = await lengths(list.map((v) => v.id));
  for (let i = list.length - 1; i >= 0; i--) {
    const v = list[i];
    v.duration = secs[v.id] || null;
    if (v.maxMinutes && v.duration && v.duration > v.maxMinutes * 60) { seen.delete(v.id); list.splice(i, 1); }
  }
  fs.mkdirSync(THUMBS, { recursive: true });
  for (const v of list) v.thumbnail = await thumbnail(v.id);
  // thumbnails of videos no longer listed are deleted
  for (const f of fs.readdirSync(THUMBS)) if (!seen.has(f.replace(/\.jpg$/, '')) || blocked.has(f.replace(/\.jpg$/, ''))) fs.unlinkSync(path.join(THUMBS, f));
  const fields = ['platform', 'id', 'title_en', 'title_ta', 'channel', 'thumbnail', 'subject', 'language', 'ageMin', 'ageMax', 'shape', 'duration', 'sourceUrl', 'source'];
  const clean = list.map((v) => Object.fromEntries(fields.map((k) => [k, v[k] == null ? null : v[k]])));
  fs.writeFileSync(OUT, '// Made by: npm run videos (from video-sources.json and video-overrides.json). Do not edit by hand.\n' +
    'window.VIDEOS = ' + JSON.stringify(clean, null, 1).replace(/\n\s*/g, ' ').replace(/\}, \{/g, '},\n {') + ';\n');
  console.log(`www/data/videos.js: ${clean.length} video(s): ${clean.filter((v) => v.shape === 'short').length} Shorts, ${clean.filter((v) => v.shape === 'wide').length} wide` + (warnings.length ? `, ${warnings.length} warning(s) above` : ''));
  // which channels the videos come from (also shown in the app: parent area > Videos)
  const per = {};
  for (const v of clean) per[v.channel || '(unknown)'] = (per[v.channel || '(unknown)'] || 0) + 1;
  console.log('  Channels:');
  for (const [c, n] of Object.entries(per).sort((a, b) => b[1] - a[1])) console.log(`    ${String(n).padStart(4)}  ${c}`);
  // a report for the owner: every channel and its videos (VIDEO-CHANNELS.md, readable on GitHub too)
  const md = ['# Videos in the app, by channel', '', `Made by \`npm run videos\` on ${new Date().toISOString().slice(0, 10)}. ` +
    `${clean.length} videos. To remove one: add its ID to "blocked" in video-overrides.json, then run npm run videos again.`, ''];
  for (const [c] of Object.entries(per).sort((a, b) => b[1] - a[1])) {
    const vids = clean.filter((v) => (v.channel || '(unknown)') === c);
    md.push(`## ${c} (${vids.length})`, '', '| Video | Kind | Subject | ID |', '|---|---|---|---|');
    for (const v of vids) md.push(`| [${v.title_en.replace(/\|/g, '/')}](${v.sourceUrl}) | ${v.shape} | ${v.subject} | \`${v.id}\` |`);
    md.push('');
  }
  fs.writeFileSync(path.join(ROOT, 'VIDEO-CHANNELS.md'), md.join('\n'));
  console.log('  Every video by channel: VIDEO-CHANNELS.md');
  const noTa = clean.filter((v) => !v.title_ta).length;
  if (noTa) console.log(`  ${noTa} video(s) have no Tamil title yet: add "title_ta" in video-overrides.json`);
  console.log('Next: npm run sw, npm test');
}

main().catch((e) => { console.log('Stopped: ' + e.message); process.exit(1); });
