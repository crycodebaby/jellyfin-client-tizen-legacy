'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

for (const tvTarget of ['legacy', 'tizen9']) test(tvTarget + ': Player-Navigation folgt horizontalen Tasten und OK springt', async () => {
  const server = createPreviewServer({ tvTarget });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  const calls = [];
  let sourceFailures = 0;
  let detailFailures = 0;
  let detailRequests = 0;
  let playbackRequests = 0;
  let useHlsPlayback = false;
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.addInitScript((target) => {
      window.avplayTest = { state: 'NONE', selections: [], current: 1, position: 12000, opens: [], seekTargets: [], overlappingSeeks: 0,
        open(url) { this.opens.push(url); this.state = 'IDLE'; }, close() { this.state = 'NONE'; this.inFlight = null; }, stop() { this.state = 'IDLE'; }, setListener(listener) { this.listener = listener; }, setDisplayRect() {},
        prepareAsync(ok) { this.state = 'READY'; setTimeout(ok, 0); }, play() { this.state = 'PLAYING'; }, pause() { this.state = 'PAUSED'; },
        seekTo(ms, ok, fail) {
          if (this.inFlight) { this.overlappingSeeks++; throw new Error('simulated AVPlay busy'); }
          const seek = { ms };
          this.inFlight = seek;
          this.seeks = (this.seeks || 0) + 1;
          this.seekTargets.push(ms);
          this.pendingSeek = () => {
            if (this.inFlight === seek) { this.inFlight = null; this.position = ms; }
            ok();
          };
          this.rejectSeek = (nativeState = this.state) => {
            if (this.inFlight === seek) { this.inFlight = null; this.state = nativeState; }
            fail('PLAYER_ERROR_INVALID_OPERATION');
          };
          this.listener.onbufferingstart();
        },
        getState() { return this.state; }, getCurrentTime() { return this.position; }, getDuration() { return 120000; },
        setBufferingParam(...args) { this.bufferingParam = args; },
        getTotalTrackInfo() { return [{ type: 'AUDIO', index: 0, extra_info: '{"language":"deu"}' }, { type: 'AUDIO', index: 1, extra_info: '{"language":"eng"}' }, { type: 'TEXT', index: 2, extra_info: '{"track_lang":"de"}' }]; },
        getCurrentStreamInfo() { return [{type:'AUDIO',index:this.current,extra_info:'{}'}]; },
        setSelectTrack(type,index) { this.selections.push({type,index}); if (type === 'AUDIO') this.current = index; }
      }; window.webapis = { avplay: window.avplayTest };
      if (target === 'tizen9') {
        let tick = 0;
        setInterval(() => { const av = window.avplayTest; if (av.state === "PLAYING" && !av.freezeClock) { tick += 100; av.listener.oncurrentplaytime(av.position + tick); } }, 30);
      }
    }, tvTarget);
    await page.route('**/Users/AuthenticateByName', async (route) => {
      const request = route.request();
      calls.push({ path: 'login', auth: request.headers().authorization, body: request.postDataJSON() });
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ AccessToken: 'mock-token', User: { Id: 'mock-user', Name: 'Test' } }) });
    });
    await page.route('**/Items?*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const start = Number(url.searchParams.get('startIndex'));
      calls.push({ path: 'items', auth: request.headers().authorization, start, limit: Number(url.searchParams.get('limit')) });
      const items = Array.from({ length: Math.min(Number(url.searchParams.get('limit')), 8 - start) }, (_, i) => ({ Id: `movie-${start + i}`, Name: `Film ${start + i}`, Overview: 'Testbeschreibung '.repeat(180), ImageTags: { Primary: 'poster' }, BackdropImageTags: ['backdrop'] }));
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Items: items, StartIndex: start, TotalRecordCount: 8 }) });
    });
    await page.route('**/Sessions/Logout', async (route) => { calls.push({ path: 'logout', auth: route.request().headers().authorization }); await route.fulfill({ status: 204, body: '' }); });
    await page.route('**/Users/mock-user/Items/movie-5', async (route) => {
      detailRequests++;
      if (detailFailures > 0) { detailFailures--; await route.abort('connectionreset'); return; }
      await route.fulfill({ json: { Id: 'movie-5', Name: 'Film 5', RunTimeTicks: 1200000000, UserData: { PlaybackPositionTicks: 300000000 } } });
    });
    await page.route('**/Items/*/PlaybackInfo', async (route) => {
      playbackRequests++;
      if (sourceFailures > 0) { sourceFailures--; await route.abort('connectionreset'); return; }
      const hls = useHlsPlayback || route.request().postDataJSON().EnableDirectPlay === false;
      const source = hls ? { Id:'source', SupportsTranscoding:true, TranscodingUrl:'/Videos/movie-5/master.m3u8' } : { Id:'source', SupportsDirectPlay:true };
      await route.fulfill({ json: { PlaySessionId: `session-${playbackRequests}`, MediaSources: [source] } });
    });
    await page.route('**/Sessions/Playing**', async (route) => { calls.push({ path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() }); await route.fulfill({ status: 204, body: '' }); });
    await page.route('**/Items/*/Images/**', async (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="720"><rect width="480" height="720" fill="#53433a"/></svg>' }));
    await page.goto(base + '/?preview=1', { waitUntil: 'load' });
    assert.equal(await page.locator('#detail-test-hls').isVisible(), false);
    await page.locator('#profile-button').click();
    await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base);
    await page.locator('#settings-back').click();
    await page.locator('#auth-open').click();
    await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('test-password');
    await page.locator('#auth-submit').click();
    await page.waitForFunction(() => document.querySelector('[data-movie-id="movie-0"]'));
    assert.equal(calls[0].body.Username, 'Test');
    assert.match(calls[0].auth, /^MediaBrowser /);
    assert.match(calls[1].auth, /Token="mock-token"/);
    assert.equal(await page.locator('#auth-password').inputValue(), '');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => document.activeElement.getAttribute('data-movie-id') === 'movie-5');
    assert.equal(calls.filter((call) => call.path === 'items').length, 1);
    assert.equal(calls.find((call) => call.path === 'items').limit, 20);
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#detail-title').textContent(), 'Film 5');
    await page.locator('#save-button[aria-disabled="false"]').waitFor();
    const detailsBeforeStart = detailRequests;
    await page.locator('#play-button').click();
    await page.waitForFunction(() => window.avplayTest.pendingSeek);
    assert.equal(detailRequests, detailsBeforeStart + (tvTarget === 'tizen9' ? 0 : 1));
    assert.deepEqual(await page.evaluate(() => window.avplayTest.bufferingParam || null),
      tvTarget === 'tizen9' ? ['PLAYER_BUFFER_FOR_RESUME', 'PLAYER_BUFFER_SIZE_IN_SECOND', 12] : null);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(() => document.getElementById('player-status').textContent === 'Wiedergabe');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-toggle');
    assert.equal(await page.locator('#player-elapsed').textContent(), '00:00:30');
    assert.equal(await page.locator('#player-duration').textContent(), '00:02:00');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-exit');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-toggle');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-back');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.avplayTest.seeks === 2);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    assert.equal(await page.evaluate(() => window.avplayTest.position), 20000);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-forward');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.avplayTest.seeks === 3);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    assert.equal(await page.evaluate(() => window.avplayTest.position), 30000);
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', {keyCode: 417, which: 417, bubbles: true})));
    await page.waitForFunction(() => window.avplayTest.seeks === 4);
    await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', {keyCode: 417, which: 417, bubbles: true})));
    assert.match(await page.locator('#player-status').textContent(), /5 Min\. pro Sprung/);
    await page.waitForTimeout(1200); assert.equal(await page.evaluate(() => window.avplayTest.seeks), 4, 'Kein zweiter Sprung während der Player noch sucht');
    await page.keyboard.press('Enter'); await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    assert.equal(await page.evaluate(() => window.avplayTest.position), 90000);
    await page.waitForTimeout(1200); assert.equal(await page.evaluate(() => window.avplayTest.seeks), 4);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-forward');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-audio');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-timeline');
    const preview = await page.evaluate(() => {
      for (const keyCode of [37, 37, 39]) {
        document.dispatchEvent(new KeyboardEvent('keydown', { keyCode, bubbles: true }));
        document.dispatchEvent(new KeyboardEvent('keyup', { keyCode, bubbles: true }));
      }
      return { seeks: window.avplayTest.seeks, time: document.getElementById('player-elapsed').textContent };
    });
    assert.deepEqual(preview, { seeks: 4, time: '00:01:24' }, 'Der Zeiger folgt den Tasten vor dem nativen Sprung');
    await page.waitForFunction(() => window.avplayTest.seeks === 5);
    assert.match(await page.locator('#player-timeline').getAttribute('class'), /is-seek-pending/);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => window.avplayTest.seeks), 5, 'Ein laufender AVPlay-Sprung bleibt allein aktiv');
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(() => window.avplayTest.seeks === 6);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(() => !document.getElementById('player-timeline').classList.contains('is-scrubbing'));
    assert.equal(await page.locator('#player-elapsed').textContent(), '00:01:13');
    const heldTime = await page.evaluate(() => {
      const actualNow = Date.now;
      const now = actualNow();
      try {
        for (const elapsed of [0, 700]) {
          Date.now = () => now + elapsed;
          document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 39, bubbles: true }));
        }
        return document.getElementById('player-elapsed').textContent;
      } finally { Date.now = actualNow; }
    });
    assert.equal(heldTime, '00:01:32', 'Halten erhöht die Schrittweite');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#player-elapsed').textContent(), '00:01:13');
    assert.equal(await page.evaluate(() => window.avplayTest.seeks), 6);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('player-status').textContent === 'Pausiert');
    await page.evaluate(() => { window.avplayTest.getDuration = () => 0; });
    await page.waitForFunction(() => document.getElementById('player-duration').textContent === '—');
    assert.equal(await page.locator('#player-timeline').getAttribute('aria-disabled'), 'true');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#player-status').textContent(), 'Pausiert');
    await page.evaluate(() => { window.avplayTest.getDuration = () => 120000; });
    await page.waitForFunction(() => document.getElementById('player-timeline').getAttribute('aria-disabled') === 'false');
    const controlsBounds = await page.locator('.player-buttons button:visible').last().boundingBox();
    const timelineBounds = await page.locator('#player-timeline').boundingBox();
    assert.ok(timelineBounds.x >= controlsBounds.x + controlsBounds.width, 'Zeitleiste rechts neben den Aktionen');
    await page.screenshot({ path: '.build/player-hud-current.png', style: '#player-video { visibility: hidden; }' });
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-exit');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'clip-entry');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-exit');
    await page.keyboard.press('ArrowDown');
    await page.locator('#player-audio').click();
    assert.equal(await page.locator('#track-menu').isVisible(), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-audio');
    await page.locator('#player-toggle').click();
    await page.waitForFunction(() => document.querySelector('.player-controls').style.display === 'none', null, { timeout: 7000 });
    assert.equal(await page.locator('#player-exit').isVisible(), false);
    assert.equal(await page.locator('#clip-entry').isVisible(), false);
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator('#player-exit').isVisible(), true);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-toggle');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-exit');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#player-view').isVisible(), false);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');

    if (tvTarget === 'tizen9') {
      await page.locator('#play-button').click();
      await page.waitForFunction(() => window.avplayTest.seeks === 7);
      await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
      await page.locator('#player-forward').click({clickCount:3});
      await page.waitForFunction(() => window.avplayTest.seeks === 8);
      assert.equal(await page.locator('#player-elapsed').textContent(), '00:01:00');
      await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
      await page.waitForFunction(() => window.avplayTest.seeks === 9);
      await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
      assert.equal(await page.evaluate(() => window.avplayTest.position), 60000);
      assert.equal(await page.evaluate(() => window.avplayTest.seeks), 9, 'Drei Eingaben ergeben maximal zwei native Sprünge');
      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const timer = window.setTimeout;
        window.avplayRealSetTimeout = timer;
        window.setTimeout = (callback, delay) => timer(callback, delay === 24000 ? 120 : delay);
        const normalPrepare = window.avplayTest.prepareAsync;
        window.avplayTest.prepareAsync = function () { this.prepareAsync = normalPrepare; };
      });
      await page.locator('#play-button').click();
      await page.getByRole('button', {name:'Alternativ starten'}).waitFor();
      assert.equal(await page.locator('#player-status').textContent(), 'Video startet nicht.');
      const detailsBeforeFallback = detailRequests;
      sourceFailures = 2;
      const fallback = page.waitForRequest(request => request.url().endsWith('/PlaybackInfo') && request.postDataJSON().EnableDirectPlay === false);
      await page.keyboard.press('Enter');
      assert.equal((await fallback).postDataJSON().EnableDirectStream, false);
      await page.getByText('Verbindung zu Jellyfin unterbrochen.', {exact:true}).waitFor();
      const retryHls = page.waitForRequest(request => request.url().endsWith('/PlaybackInfo'));
      await page.getByRole('button', {name:'Erneut versuchen'}).click();
      assert.equal((await retryHls).postDataJSON().EnableDirectPlay, false, 'Ein erneuter Versuch bleibt bei HLS');
      await page.waitForFunction(() => window.avplayTest.seeks === 10);
      assert.equal(detailRequests, detailsBeforeFallback, 'Quellenwechsel und Neuversuch verwenden die vorhandenen Filmdaten');
      await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
      await page.keyboard.press('Escape');
      sourceFailures = 2;
      detailFailures = 1;
      const detailsBeforeRetry = detailRequests;
      await page.locator('#play-button').click();
      await page.getByText('Verbindung zu Jellyfin unterbrochen.', {exact:true}).waitFor();
      assert.equal(detailRequests, detailsBeforeRetry + 2, 'Eine unterbrochene Filmdatenabfrage wird einmal wiederholt');
      assert.equal(sourceFailures, 0);
      await page.getByRole('button', {name:'Erneut versuchen'}).click();
      await page.waitForFunction(() => window.avplayTest.seeks === 11);
      await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
      assert.equal(await page.evaluate(() => window.avplayTest.position), 30000, 'Fehlgeschlagene Quellenabfrage erhält den Fortsetzpunkt');

      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const timer = window.setTimeout;
        window.setTimeout = (callback, delay) => timer(callback, delay === 10000 ? 600 : delay);
        window.avplayTest.freezeClock = true;
      });
      await page.locator('#play-button').click();
      await page.waitForFunction(() => window.avplayTest.seeks === 12);
      await page.evaluate(() => {
        const av = window.avplayTest;
        av.pendingSeek();
        av.listener.onbufferingcomplete();
        av.listener.oncurrentplaytime(30000);
        av.listener.oncurrentplaytime(30000);
      });
      assert.equal(await page.locator('#player-status').textContent(), 'Video wird gestartet …');
      assert.equal(await page.locator('#player-loading').isVisible(), true);
      assert.deepEqual(await page.locator('#player-loading span').evaluateAll(elements => elements.map(element => getComputedStyle(element).animationIterationCount)), ['infinite', 'infinite', 'infinite']);
      await page.getByRole('button', {name:'Alternativ starten'}).waitFor();
      assert.equal(await page.locator('#player-loading').isVisible(), false);
      await page.keyboard.press('Escape');
      await page.evaluate(() => { window.setTimeout = window.avplayRealSetTimeout; });
    }

    useHlsPlayback = true;
    await page.evaluate(() => { window.avplayTest.freezeClock = false; window.avplayTest.pendingSeek = null; });
    await page.locator('#play-button').click();
    await page.waitForFunction(() => window.avplayTest.pendingSeek);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.getByText('Wiedergabe', {exact:true}).waitFor();
    await page.locator('#player-timeline').focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.match(await page.locator('#player-timeline').getAttribute('aria-label'), /OK springt/);
    await page.waitForTimeout(450);
    assert.equal(await page.locator('#player-status').textContent(), 'Wiedergabe', 'HLS startet beim Verschieben des Zeigers keinen Sprung');
    assert.equal(await page.evaluate(() => window.avplayTest.position), 30000);
    assert.equal(await page.locator('#player-elapsed').textContent(), '00:00:35', 'Ein kurzer HLS-Tipp nutzt eine kleinere Schrittweite');
    await page.keyboard.press('Escape');

    const seekCountBeforeHls = await page.evaluate(() => window.avplayTest.seeks);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await page.waitForFunction(count => window.avplayTest.seeks === count + 1, seekCountBeforeHls);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => window.avplayTest.seeks), seekCountBeforeHls + 1, 'Schnelle Rücksprünge schicken AVPlay nur ein Ziel gleichzeitig');
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(count => window.avplayTest.seeks === count + 2, seekCountBeforeHls);
    assert.deepEqual(await page.evaluate(() => window.avplayTest.seekTargets.slice(-2)), [24600, 13800], 'Der ausstehende HLS-Sprung verwendet nur das neueste Rücksprungziel');
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.getByText('Wiedergabe', {exact:true}).waitFor();
    assert.equal(await page.evaluate(() => window.avplayTest.overlappingSeeks), 0);

    const seekCountBeforeButtons = await page.evaluate(() => window.avplayTest.seeks);
    await page.locator('#player-forward').click();
    await page.waitForFunction(count => window.avplayTest.seeks === count + 1, seekCountBeforeButtons);
    await page.locator('#player-forward').click();
    assert.equal(await page.evaluate(() => window.avplayTest.seeks), seekCountBeforeButtons + 1);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(count => window.avplayTest.seeks === count + 2, seekCountBeforeButtons);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.getByText('Wiedergabe', {exact:true}).waitFor();
    const positionBeforeRejection = await page.evaluate(() => window.avplayTest.position);
    assert.ok(Math.abs(positionBeforeRejection - 33800) <= 1, 'Auch zwei schnelle +10-s-Befehle kommen am letzten Ziel an');
    assert.equal(await page.evaluate(() => window.avplayTest.overlappingSeeks), 0);

    const opensBeforeRejection = await page.evaluate(() => window.avplayTest.opens.length);
    const requestsBeforeRejection = playbackRequests;
    await page.locator('#player-toggle').click();
    await page.getByText('Pausiert', {exact:true}).waitFor();
    await page.locator('#player-timeline').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.avplayTest.inFlight);
    assert.ok(Math.abs(await page.evaluate(() => window.avplayTest.inFlight.ms) - positionBeforeRejection - 5400) <= 1);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    const seeksBeforeRejection = await page.evaluate(() => window.avplayTest.seeks);
    await page.evaluate(() => { window.avplayTest.rejectSeek('PAUSED'); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(count => window.avplayTest.seeks === count + 1, seeksBeforeRejection);
    assert.ok(Math.abs(await page.evaluate(() => window.avplayTest.inFlight.ms) - positionBeforeRejection - 10800) <= 1,
      'Nach einer Ablehnung bleibt nur das neueste Ziel ausstehend');
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.getByText('Pausiert', {exact:true}).waitFor();
    assert.equal(await page.getByRole('button', {name:'Erneut versuchen'}).isVisible(), false);
    assert.equal(await page.evaluate(() => window.avplayTest.opens.length), opensBeforeRejection, 'Ein abgelehnter Sprung hält die intakte AVPlay-Sitzung offen');
    assert.equal(playbackRequests, requestsBeforeRejection);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.avplayTest.inFlight);
    const failedTarget = await page.evaluate(() => window.avplayTest.inFlight.ms);
    const recoverRequest = page.waitForRequest(request => request.url().endsWith('/PlaybackInfo'));
    await page.evaluate(() => {
      const av = window.avplayTest;
      av.oldSeek = av.pendingSeek;
      av.rejectSeek('IDLE');
    });
    await recoverRequest;
    await page.waitForFunction(count => window.avplayTest.opens.length === count + 1 && window.avplayTest.inFlight, opensBeforeRejection);
    assert.equal(await page.evaluate(() => window.avplayTest.inFlight.ms), failedTarget);
    assert.equal(calls.some(call => call.body?.PlaySessionId === `session-${playbackRequests}` && call.path === '/Sessions/Playing'), false,
      'Die neue Sitzung meldet keinen Start vor der bestätigten Zielposition');
    await page.evaluate(() => {
      const av = window.avplayTest;
      av.oldSeek();
      av.pendingSeek();
      av.listener.onbufferingcomplete();
    });
    await page.getByText('Pausiert', {exact:true}).waitFor();
    assert.equal(await page.evaluate(() => window.avplayTest.position), failedTarget);
    assert.equal(await page.evaluate(() => window.avplayTest.state), 'PAUSED');
    assert.equal(playbackRequests, requestsBeforeRejection + 1);
    assert.equal(await page.getByRole('button', {name:'Erneut versuchen'}).isVisible(), false);

    const requestsBeforeTimeout = playbackRequests;
    const opensBeforeTimeout = await page.evaluate(() => window.avplayTest.opens.length);
    await page.evaluate((failedDelay) => {
      const timer = window.setTimeout;
      let shortened = false;
      window.setTimeout = (callback, delay) => {
        if (delay === failedDelay && !shortened) { shortened = true; return timer(callback, 300); }
        return timer(callback, delay);
      };
    }, tvTarget === 'tizen9' ? 25000 : 18000);
    await page.locator('#player-timeline').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.avplayTest.inFlight);
    const timedOutTarget = await page.evaluate(() => window.avplayTest.inFlight.ms);
    if (tvTarget === 'tizen9') {
      await page.evaluate(() => window.avplayTest.pendingSeek());
    }
    await page.waitForFunction(count => window.avplayTest.opens.length === count + 1 && window.avplayTest.inFlight, opensBeforeTimeout);
    assert.equal(await page.evaluate(() => window.avplayTest.inFlight.ms), timedOutTarget, 'Ohne Antwort öffnet der Player die angeforderte Stelle einmal neu');
    await page.evaluate(() => window.avplayTest.rejectSeek('IDLE'));
    await page.waitForFunction(count => window.avplayTest.opens.length === count + 2 && window.avplayTest.inFlight, opensBeforeTimeout);
    assert.equal(await page.evaluate(() => window.avplayTest.inFlight.ms), failedTarget, 'Bei erneutem Fehler gilt die letzte bestätigte Filmposition');
    await page.evaluate(() => window.avplayTest.rejectSeek('IDLE'));
    await page.getByRole('button', {name:'Erneut versuchen'}).waitFor();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'player-toggle');
    assert.equal(await page.locator('#player-timeline').isVisible(), false);
    assert.equal(playbackRequests, requestsBeforeTimeout + 2, 'Die automatische Wiederherstellung probiert Ziel und bestätigte Position höchstens je einmal');
  } finally {
    await page.close();
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
