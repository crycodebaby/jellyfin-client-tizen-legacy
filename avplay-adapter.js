(function (root) {
  'use strict';

  // Movie and clip adapters share Samsung's native player. Keep a new open
  // behind the outgoing seek, even when it comes from a different adapter.
  var closingPlayers = [];

  // Bridges Samsung's asynchronous AVPlay callbacks to playback.js. A new
  // generation invalidates callbacks from a previous open/seek immediately.
  function create(avplay, options) {
    var generation = 0;
    var handler = null;
    var opened = false;
    var activeBuffer = null;
    var nextBuffer = 0;
    var seekRevision = 0;
    var lastPosition = 0;
    var lastDuration = 0;
    var seekPending = false;
    var playState = '';
    var closing = null;
    var subtitleListener = null;
    var progressListener = null;

    if (!avplay || typeof avplay.open !== 'function' || typeof avplay.close !== 'function' ||
        typeof avplay.setListener !== 'function' || typeof avplay.setDisplayRect !== 'function' ||
        typeof avplay.prepareAsync !== 'function' || typeof avplay.play !== 'function' ||
        typeof avplay.pause !== 'function' || typeof avplay.seekTo !== 'function' ||
        typeof avplay.stop !== 'function') { throw new Error('avplay-unavailable'); }

    function closePlayer() {
      if (!opened) { return; }
      opened = false;
      try { avplay.stop(); } catch (ignore) {}
      avplay.close();
    }

    function finishClose() {
      var release = closing;
      if (!release) { return; }
      closing = null;
      if (release.timer !== null) { root.clearTimeout(release.timer); }
      closingPlayers.splice(closingPlayers.indexOf(release), 1);
      seekPending = false;
      try { closePlayer(); } catch (ignore) {}
      if (release.next) { release.next(); }
    }

    function stop() {
      generation += 1;
      handler = null;
      activeBuffer = null;
      if (seekPending) {
        if (!closing) {
          closing = { api: avplay, operation: seekRevision, timer: null, next: null };
          closingPlayers.push(closing);
          // A lost seek callback must not indefinitely block the next movie.
          if (root.setTimeout) { closing.timer = root.setTimeout(finishClose, 2000); }
        }
        return;
      }
      closePlayer();
    }

    function prepare(source, callback) {
      var session, i;
      if (opened) { stop(); }
      session = ++generation;
      handler = callback;
      activeBuffer = null;
      lastPosition = 0;
      lastDuration = 0;
      playState = '';
      for (i = 0; i < closingPlayers.length; i += 1) {
        if (closingPlayers[i].api === avplay) {
          closingPlayers[i].next = function () {
            if (session !== generation) { return; }
            try { openSource(source, session); }
            catch (error) { if (session === generation && handler) { handler('error'); } }
          };
          return;
        }
      }
      openSource(source, session);
    }

    function openSource(source, session) {
      var pending = true;
      avplay.open(source);
      opened = true;
      if (options && options.resumeBufferSeconds && typeof avplay.setBufferingParam === 'function') {
        try { avplay.setBufferingParam('PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', options.resumeBufferSeconds); }
        catch (ignoreBuffer) { /* AVPlay keeps its default on unsupported sources. */ }
      }
      avplay.setListener({
        onbufferingstart: function () {
          if (session !== generation || !handler || activeBuffer !== null) { return; }
          activeBuffer = ++nextBuffer;
          handler('buffering', null, activeBuffer);
        },
        onbufferingcomplete: function () {
          var current;
          if (session !== generation || !handler || activeBuffer === null) { return; }
          current = activeBuffer;
          activeBuffer = null;
          handler('buffered', null, current);
        },
        onstreamcompleted: function () {
          var current;
          if (session !== generation || !handler) { return; }
          if (!seekPending) {
            current = readTime('getCurrentTime');
            if (current !== null) { lastPosition = current; }
          }
          if (session === generation && handler) { handler('ended'); }
        },
        oncurrentplaytime: function (milliseconds) {
          if (session !== generation || seekPending || typeof milliseconds !== 'number' || !isFinite(milliseconds) || milliseconds < 0) { return; }
          lastPosition = milliseconds / 1000;
          if (progressListener) { progressListener(lastPosition); }
        },
        onsubtitlechange: function (duration, text, data3, data4) {
          if (session === generation && handler && subtitleListener && (data3 === '0' || data3 === 0) && typeof text === 'string') {
            subtitleListener(duration, text);
          }
        },
        onerror: function () {
          if (session === generation && handler) { handler('error'); }
        }
      });
      avplay.setDisplayRect(0, 0, 1920, 1080);
      avplay.prepareAsync(function () {
        if (session === generation && handler && pending) {
          pending = false;
          lastDuration = readTime('getDuration') || 0;
          handler('ready');
        }
      }, function () {
        if (session === generation && handler && pending) { pending = false; handler('error'); }
      });
    }

    function play(operationId) {
      var session = generation;
      avplay.play();
      if (session === generation && handler) { playState = 'PLAYING'; handler('playing', operationId); }
    }

    function pause(operationId) {
      var session = generation;
      avplay.pause();
      if (session === generation && handler) { playState = 'PAUSED'; handler('paused', operationId); }
    }

    function confirmedSeekRejection(positionBefore, started) {
      var position, elapsed;
      if (!opened || closing || !playState || typeof avplay.getState !== 'function') { return false; }
      try { if (avplay.getState() !== playState) { return false; } } catch (ignore) { return false; }
      position = readTime('getCurrentTime');
      elapsed = playState === 'PLAYING' ? Math.min(20, Math.max(0, Date.now() - started) / 1000) : 0;
      // The clock may advance naturally. A reset or jump away from it is not recoverable.
      if (position === null || position < positionBefore - 1 || position > positionBefore + elapsed + 1) { return false; }
      lastPosition = position;
      return true;
    }

    function seek(seconds, operationId) {
      var session = generation;
      var operation, positionBefore = lastPosition, started = Date.now();
      var pending = true;
      if (typeof seconds !== 'number' || !isFinite(seconds) || seconds < 0 || seconds > 2147483.647) { throw new Error('invalid-seek'); }
      if (seekPending) { throw new Error('seek-in-progress'); }
      operation = ++seekRevision;
      seekPending = true;
      function complete(error) {
        if (!pending) { return; }
        pending = false;
        if (closing && closing.operation === operation) { finishClose(); return; }
        if (session !== generation || operation !== seekRevision) { return; }
        seekPending = false;
        if (handler) {
          handler(error ? (confirmedSeekRejection(positionBefore, started) ? 'seekrejected' : 'seekfailed') : 'seeked', operationId);
        }
      }
      try { avplay.seekTo(Math.floor(seconds * 1000), function () { complete(false); }, function () { complete(true); }); }
      catch (error) { complete(true); }
    }

    function readTime(method) {
      var value;
      // AVPlay forbids other native calls until an asynchronous seek completes.
      if (!opened || closing || seekPending || typeof avplay[method] !== 'function') { return null; }
      try { value = avplay[method](); } catch (ignore) { return null; }
      return typeof value === 'number' && isFinite(value) && value >= 0 ? value / 1000 : null;
    }

    function trackState(method, type) {
      var state;
      if (!opened || seekPending || typeof avplay.getState !== 'function' || typeof avplay[method] !== 'function') { return false; }
      try { state = avplay.getState(); } catch (ignore) { return false; }
      return state === 'PLAYING' || (state === 'PAUSED' && (method !== 'setSelectTrack' || type === 'TEXT'));
    }

    function tracks(method) {
      var nativeTracks, result = [], info, entry, i;
      if (!trackState(method)) { return { ok: false, error: 'unavailable' }; }
      try {
        nativeTracks = avplay[method]();
        if (!nativeTracks || typeof nativeTracks.length !== 'number') { return { ok: false, error: 'invalid-response' }; }
        for (i = 0; i < nativeTracks.length; i += 1) {
          entry = nativeTracks[i];
          if (!entry || (entry.type !== 'AUDIO' && entry.type !== 'TEXT') || typeof entry.index !== 'number' || !isFinite(entry.index) || entry.index < 0 || Math.floor(entry.index) !== entry.index) { continue; }
          info = entry.extra_info;
          if (typeof info === 'string') { try { info = JSON.parse(info); } catch (ignore) { info = null; } }
          result.push({ type: entry.type, index: entry.index, language: info && typeof info === 'object' ? (typeof info.language === 'string' && info.language ? info.language : (typeof info.track_lang === 'string' ? info.track_lang : '')) : '' });
        }
        return { ok: true, tracks: result };
      } catch (ignore) { return { ok: false, error: 'native-error' }; }
    }

    function selectTrack(type, index) {
      if ((type !== 'AUDIO' && type !== 'TEXT') || typeof index !== 'number' || !isFinite(index) || index < 0 || Math.floor(index) !== index) { return { ok: false, error: 'invalid-track' }; }
      if (!trackState('setSelectTrack', type)) { return { ok: false, error: 'unavailable' }; }
      try { avplay.setSelectTrack(type, index); return { ok: true }; }
      catch (ignore) { return { ok: false, error: 'native-error' }; }
    }

    return {
      prepare: prepare, play: play, pause: pause, seek: seek, stop: stop,
      getTracks: function () { return tracks('getTotalTrackInfo'); },
      getCurrentTracks: function () { return tracks('getCurrentStreamInfo'); },
      selectTrack: selectTrack,
      setSubtitleListener: function (callback) { subtitleListener = typeof callback === 'function' ? callback : null; },
      setProgressListener: function (callback) { progressListener = callback; },
      getPosition: function () { var current = readTime('getCurrentTime'); if (current !== null) { lastPosition = current; } return lastPosition; },
      getDuration: function () {
        if (seekPending) { return lastDuration; }
        var duration = readTime('getDuration') || 0;
        if (duration > 0) { lastDuration = duration; }
        return duration;
      }
    };
  }

  root.SMAIRYS_AVPLAY = { create: create };
}(window));
