// The YouTube player "adapter" for the video page (js/video-feed.js).
// Every platform adapter has the same interface, so another platform can be added later:
//   VideoPlayers.<platform>.create(box, video, { muted }) -> { load, play, pause, toggle, replay, restart, seek(secs),
//            mute, unmute, onState(fn), onEnded(fn), onError(fn), onTime(fn({ time, duration })), destroy, playing }
// YouTube: the privacy-enhanced player (youtube-nocookie.com), driven by its postMessage interface
// (no YouTube script is loaded into the app). The frame is sandboxed: it cannot open pages or pop-ups,
// and the video page lays a transparent cover over it, so taps never reach YouTube's own links.
(function () {
  'use strict';
  const ORIGIN = 'https://www.youtube-nocookie.com';

  function create(box, video, opts) {
    let frame = null, ready = false, wantPlay = false, muted = !(opts && opts.muted === false), state = -1, time = 0, duration = 0;
    const queue = [];
    const on = { state: [], ended: [], error: [], time: [] };
    const emit = (k, v) => on[k].forEach((f) => f(v));

    const send = (func, args) => {
      if (!frame || !frame.contentWindow) return;
      if (!ready) { queue.push([func, args]); return; }
      frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [], id: video.id, channel: 'widget' }), ORIGIN);
    };
    // messages from the player: onReady, infoDelivery { playerState }, onStateChange, onError
    const listen = (e) => {
      if (!frame || e.origin !== ORIGIN || e.source !== frame.contentWindow) return;
      let m;
      try { m = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
      if (!m || !m.event) return;
      if (!ready && (m.event === 'onReady' || m.event === 'initialDelivery' || m.event === 'infoDelivery')) {
        ready = true;
        queue.splice(0).forEach(([f, a]) => send(f, a));
        if (wantPlay) send('playVideo');
      }
      let st = null;
      if (m.event === 'onStateChange') st = m.info;
      else if (m.info && typeof m.info.playerState === 'number') st = m.info.playerState;
      if (st != null && st !== state) {
        state = st;
        emit('state', st);           // -1 not started, 0 ended, 1 playing, 2 paused, 3 loading, 5 cued
        if (st === 0) emit('ended');
      }
      if (m.event === 'onError') emit('error', m.info);
      // where the video is (the player sends this a few times a second while it plays): for the seek bar
      if (m.info && (typeof m.info.currentTime === 'number' || typeof m.info.duration === 'number')) {
        if (typeof m.info.currentTime === 'number') time = m.info.currentTime;
        if (typeof m.info.duration === 'number' && m.info.duration > 0) duration = m.info.duration;
        emit('time', { time, duration });
      }
    };

    function load() {
      if (frame) return;
      const q = new URLSearchParams({
        playsinline: 1, rel: 0, modestbranding: 1, enablejsapi: 1, controls: 0, fs: 0, disablekb: 1,
        iv_load_policy: 3, cc_load_policy: 0, mute: muted ? 1 : 0, start: 0, origin: location.origin,
      });
      frame = document.createElement('iframe');
      frame.className = 'reel-frame-yt';
      frame.src = ORIGIN + '/embed/' + encodeURIComponent(video.id) + '?' + q;
      frame.title = video.title_en || 'video';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';   // YouTube refuses to play without the page's origin
      // scripts and its own cookies only: no pop-ups, no new tabs, no leaving the app
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
      frame.setAttribute('tabindex', '-1');
      window.addEventListener('message', listen);
      frame.addEventListener('load', () => {
        // ask the player to start sending its state
        try { frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: video.id, channel: 'widget' }), ORIGIN); } catch (e) { /* ignore */ }
      });
      box.appendChild(frame);
    }

    function destroy() {
      window.removeEventListener('message', listen);
      if (frame) frame.remove();   // removing the frame stops the video
      frame = null; ready = false; wantPlay = false; state = -1; time = 0; duration = 0; queue.length = 0;
    }

    return {
      load,
      destroy,
      play() { wantPlay = true; load(); send('playVideo'); },
      pause() { wantPlay = false; send('pauseVideo'); },
      toggle() { if (state === 1) this.pause(); else this.play(); },
      replay() { wantPlay = true; send('seekTo', [0, true]); send('playVideo'); },
      // from the beginning (YouTube may remember where a video was left)
      restart() { wantPlay = true; load(); send('seekTo', [0, true]); send('playVideo'); },
      seek(secs) { time = Math.max(0, secs); send('seekTo', [time, true]); if (wantPlay) send('playVideo'); emit('time', { time, duration }); },
      mute() { muted = true; send('mute'); },
      unmute() { muted = false; send('unMute'); send('setVolume', [100]); },
      onState(f) { on.state.push(f); },
      onEnded(f) { on.ended.push(f); },
      onError(f) { on.error.push(f); },
      onTime(f) { on.time.push(f); },
      get playing() { return state === 1; },
      get loaded() { return !!frame; },
    };
  }

  window.VideoPlayers = Object.assign(window.VideoPlayers || {}, { youtube: { create } });
})();
