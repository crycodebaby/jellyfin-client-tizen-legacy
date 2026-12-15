'use strict';

window.createWebPlayer = function createWebPlayer(onClose, onError) {
  const dialog = document.querySelector('#player');
  const video = document.querySelector('#video');
  const status = document.querySelector('#player-status');
  const start = document.querySelector('#player-start');
  let session;
  let reports = Promise.resolve();
  let hlsScript;

  function message(text, isError = false) {
    status.textContent = text;
    status.classList.toggle('error', isError);
    status.hidden = !text;
  }

  function report(current, kind) {
    if (!current.info || !Number.isFinite(video.currentTime)) return;
    const position = video.currentTime;
    const paused = video.paused;
    reports = reports.then(() => new Promise((resolve) => {
      current.client.reportPlayback(kind, current.info, position, paused, (error) => {
        resolve();
        if (error?.type === 'unauthorized' && session === current) onError(error);
      });
    }));
  }

  function requestPlay(current) {
    if (!current || session !== current || !current.info || current.failed) return;
    video.play().catch((error) => {
      if (session !== current || current.failed || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') {
        message('');
        start.hidden = false;
        if (document.activeElement === dialog.querySelector('#player-close')) start.focus();
      } else {
        fail(current, 'Der Browser konnte dieses Video nicht öffnen.');
      }
    });
  }

  function fail(current, text) {
    if (session !== current) return;
    current.failed = true;
    clearInterval(current.timer);
    video.pause();
    start.hidden = true;
    message(text, true);
  }

  function getHls() {
    if (!hlsScript) hlsScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/shared/hls.js';
      script.onload = () => resolve(window.Hls);
      script.onerror = () => {
        hlsScript = null;
        script.remove();
        reject(new Error('hls'));
      };
      document.head.append(script);
    });
    return hlsScript;
  }

  async function attach(current) {
    const source = new URL(current.info.url);
    if (source.origin !== location.origin || !source.pathname.toLowerCase().startsWith('/jellyfin/videos/')) {
      fail(current, 'Die Videoquelle ist ungültig.');
      return;
    }
    const hls = current.info.playMethod === 'Transcode';
    const nativeHls = video.canPlayType('application/vnd.apple.mpegurl') &&
      (/Apple/.test(navigator.vendor) || !window.MediaSource);
    if (!hls || nativeHls) {
      video.src = source.href;
      start.hidden = false;
      requestPlay(current);
      return;
    }
    try {
      const Hls = await getHls();
      if (session !== current) return;
      if (!Hls?.isSupported()) {
        fail(current, 'Dieser Browser unterstützt den bereitgestellten Videostream nicht.');
        return;
      }
      const stream = new Hls();
      current.stream = stream;
      stream.on(Hls.Events.ERROR, (_, error) => {
        if (error.fatal) fail(current, 'Der Videostream wurde unterbrochen. Öffne den Film erneut.');
      });
      stream.on(Hls.Events.MANIFEST_PARSED, () => {
        if (session !== current || current.failed) return;
        start.hidden = false;
        requestPlay(current);
      });
      stream.loadSource(source.href);
      stream.attachMedia(video);
    } catch { fail(current, 'Die Videowiedergabe konnte nicht geladen werden.'); }
  }

  function open(movie, position, client) {
    if (session) return;
    const current = { client, position, started: false, seekingResume: false, ended: false };
    session = current;
    dialog.querySelector('#player-title').textContent = movie.title;
    message('Video wird geladen …');
    start.hidden = true;
    dialog.showModal();
    current.request = client.playbackInfo(movie.id, (error, info) => {
      if (session !== current) return;
      if (error?.type === 'unauthorized') return onError(error);
      if (error) return fail(current, 'Der Film kann gerade nicht abgespielt werden.');
      current.info = info;
      attach(current);
    });
  }

  function close() {
    if (!session) return reports;
    const current = session;
    session = null;
    video.pause();
    if (current.started && !current.ended) report(current, 'stopped');
    clearInterval(current.timer);
    current.request?.abort();
    current.stream?.destroy();
    video.removeAttribute('src');
    video.load();
    dialog.close();
    return reports;
  }

  function started() {
    const current = session;
    if (!current || current.failed || current.seekingResume || video.paused) return;
    message('');
    start.hidden = true;
    if (current.started && !current.ended) return;
    current.started = true;
    current.ended = false;
    report(current, 'start');
    clearInterval(current.timer);
    current.timer = setInterval(() => {
      if (session === current && !video.paused) report(current, 'progress');
    }, 10000);
  }

  video.addEventListener('loadedmetadata', () => {
    const current = session;
    if (!current || !current.position || !Number.isFinite(video.duration) || current.position >= video.duration) return;
    current.seekingResume = true;
    try { video.currentTime = current.position; }
    catch {
      current.seekingResume = false;
      fail(current, 'Die gespeicherte Position konnte nicht geladen werden.');
      video.pause();
    }
  });
  video.addEventListener('playing', started);
  video.addEventListener('seeked', () => {
    const current = session;
    if (!current) return;
    if (current.seekingResume) {
      current.seekingResume = false;
      started();
    } else if (current.started && !current.ended) {
      report(current, 'progress');
    }
  });
  video.addEventListener('pause', () => {
    if (session?.started && !session.ended && !video.ended && video.paused) report(session, 'progress');
  });
  video.addEventListener('ended', () => {
    if (!session?.started) return;
    session.ended = true;
    clearInterval(session.timer);
    report(session, 'stopped');
  });
  video.addEventListener('error', () => {
    if (session?.info && !session.failed && video.error) fail(session, 'Das Video konnte nicht geladen werden. Öffne den Film erneut.');
  });
  start.addEventListener('click', () => requestPlay(session));
  dialog.querySelector('#player-close').addEventListener('click', onClose);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    onClose();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session?.started && !session.ended) report(session, 'progress');
  });
  return { open, close };
};
