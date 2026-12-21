'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

test('DirectPlay ordnet Jellyfin- und AVPlay-Spuren sicher zu', async () => {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  const calls = [];
  let useHls = false;
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.addInitScript(() => {
      window.avplayTest = { state: 'NONE', selections: [], current: 0, position: 12000,
        open() { this.state = 'IDLE'; }, close() { this.state = 'NONE'; }, stop() { this.state = 'IDLE'; }, setListener(listener) { this.listener = listener; }, setDisplayRect() {},
        prepareAsync(ok) { this.state = 'READY'; setTimeout(ok, 0); }, play() { this.state = 'PLAYING'; }, pause() { this.state = 'PAUSED'; }, seekTo(ms, ok) { this.seeks = (this.seeks || 0) + 1; this.listener.onbufferingstart(); this.pendingSeek = () => { this.position = ms; ok(); }; },
        getState() { return this.state; }, getCurrentTime() { return this.position; }, getDuration() { return 120000; },
        getTotalTrackInfo() { return [{ type: 'AUDIO', index: 0, extra_info: '{}' }, { type: 'AUDIO', index: 1, extra_info: '{}' }, { type: 'TEXT', index: 2, extra_info: '{"track_lang":"de"}' }]; },
        getCurrentStreamInfo() { return [{type:'AUDIO',index:this.current,extra_info:'{}'}]; },
        setSelectTrack(type,index) { this.selections.push({type,index}); if (this.selections.length === 1) throw new Error('initial selection failed'); if (type === 'AUDIO') this.current = index; }
      }; window.webapis = { avplay: window.avplayTest };
    });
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
    await page.route('**/Users/mock-user/Items/movie-5', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Id: 'movie-5', Name: 'Film 5', RunTimeTicks: 1200000000, UserData: { PlaybackPositionTicks: 300000000 } }) }));
    await page.route('**/Items/*/PlaybackInfo', async (route) => {
      const body = route.request().postDataJSON();
      calls.push({ path: 'playback', body });
      if (useHls) {
        await route.fulfill({ json: { PlaySessionId: 'hls-session', MediaSources: [{
          Id: 'hls-source', SupportsTranscoding: true, TranscodingUrl: '/Videos/movie-5/master.m3u8?StartTimeTicks=0',
          MediaStreams: [{ Type: 'Subtitle', Index: 7, Language: 'deu', DisplayTitle: 'German erzwungen', IsTextSubtitleStream: true, IsExternal: true, IsForced: true }]
        }] } });
        return;
      }
      if (body.AudioStreamIndex !== undefined && !calls.some((call) => call.path === 'selection-failed')) { calls.push({ path: 'selection-failed' }); await route.fulfill({ status: 500, body: '' }); return; }
      const source = body.AudioStreamIndex === undefined
        ? { Id: 'source', SupportsDirectPlay: true, DefaultAudioStreamIndex: 0, MediaStreams: [{ Type: 'Audio', Index: 0, Language: 'deu' }, { Type: 'Audio', Index: 4, Language: 'eng' }, { Type: 'Subtitle', Index: 7, Language: 'deu', DisplayTitle: 'Deutsch', IsTextSubtitleStream: true }] }
        : { Id: 'source', SupportsTranscoding: true, DefaultAudioStreamIndex: body.AudioStreamIndex, TranscodingUrl: '/Videos/movie-5/master.m3u8' };
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ PlaySessionId: 'session', MediaSources: [source] }) });
    });
    await page.route('**/Subtitles/7/Stream.vtt*', async (route) => route.fulfill({ status: 200, contentType: 'text/vtt', body: 'WEBVTT\n\n00:00:30.000 --> 00:00:33.000\nHallo &amp; willkommen\n' }));
    await page.route('**/Sessions/Playing**', async (route) => { calls.push({ path: new URL(route.request().url()).pathname, body: route.request().postDataJSON() }); await route.fulfill({ status: 204, body: '' }); });
    await page.route('**/Items/*/Images/**', async (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="720"><rect width="480" height="720" fill="#53433a"/></svg>' }));
    await page.goto(base + '/?preview=1', { waitUntil: 'load' });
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
    await page.locator('#play-button').click();
    await page.waitForFunction(() => window.avplayTest.pendingSeek);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(() => document.getElementById('player-status').textContent === 'Wiedergabe');
    assert.deepEqual(await page.evaluate(() => window.avplayTest.selections[0]), { type: 'AUDIO', index: 0 }, 'Deutsch wird auch bei bereits gemeldetem Fokus ausdrücklich aktiviert');
    await page.locator('#player-audio').click();
    assert.equal(await page.getByRole('button', { name: 'Englisch · 2' }).isVisible(), true);
    await page.evaluate(() => { window.avplayTest.state = 'PAUSED'; });
    await page.getByRole('button', { name: 'Englisch · 2' }).click();
    assert.equal(await page.locator('#track-menu').isVisible(), true);
    assert.match(await page.locator('#track-status').textContent(), /nicht gewechselt|fortsetzen/);
    assert.equal(calls.filter((call) => call.path === 'playback').length, 1);
    await page.evaluate(() => { window.avplayTest.state = 'PLAYING'; });
    await page.evaluate(() => window.avplayTest.listener.onbufferingcomplete());
    assert.equal(await page.evaluate(() => window.avplayTest.selections.length), 1, 'Die fehlgeschlagene manuelle Wahl darf nicht durch automatische Sprachwahl übergangen werden');
    await page.getByRole('button', { name: 'Englisch · 2' }).click();
    assert.equal(await page.evaluate(() => window.avplayTest.current), 1);
    assert.equal(calls.filter((call) => call.path === 'playback').length, 1);
    assert.equal(await page.evaluate(() => window.avplayTest.selections.at(-1).index), 1);
    await page.locator('#player-text').click();
    assert.equal(await page.getByRole('button', { name: 'Deutsch', exact: true }).isVisible(), true);
    await page.getByRole('button', { name: 'Deutsch', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#player-subtitle').textContent === 'Hallo & willkommen');
    await page.evaluate(() => { window.avplayTest.position = 34000; });
    await page.waitForFunction(() => document.querySelector('#player-subtitle').style.display === 'none');
    await page.locator('#player-text').click();
    assert.equal(await page.getByRole('button', { name: 'Deutsch ✓', exact: true }).isVisible(), true);
    await page.getByRole('button', { name: 'Aus', exact: true }).click();
    assert.equal(await page.locator('#player-subtitle').isVisible(), false);
    await page.keyboard.press('Escape');
    useHls = true;
    await page.evaluate(() => { window.avplayTest.pendingSeek = null; });
    await page.locator('#play-button').click();
    await page.waitForFunction(() => window.avplayTest.pendingSeek);
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.getByText('Wiedergabe', {exact: true}).waitFor();
    await page.locator('#player-text').click();
    await page.getByRole('button', { name: 'Deutsch · Fremdsprachige Szenen', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('player-subtitle').textContent === 'Hallo & willkommen');
    assert.equal(await page.locator('#player-subtitle.is-server-subtitle').isVisible(), true);
    const box = await page.locator('#player-subtitle').boundingBox();
    assert.ok(box.x > 960 && box.x + box.width < 1920 && box.y + box.height < 850,
      'Externe Untertitel liegen rechts und oberhalb der eingebrannten unteren Zeile');
    await page.locator('#player-forward').click();
    await page.waitForFunction(() => document.getElementById('player-subtitle').style.display === 'none');
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.locator('#player-back').click();
    await page.evaluate(() => { window.avplayTest.pendingSeek(); window.avplayTest.listener.onbufferingcomplete(); });
    await page.waitForFunction(() => document.getElementById('player-subtitle').textContent === 'Hallo & willkommen');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
