'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

test('Regie-Credits öffnen die richtige Filmografie und stellen den Credit-Fokus wieder her', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const movie = { Id: 'film', Name: 'Eine außergewöhnlich lange Filmgeschichte mit zwei überraschenden Wendungen', Overview: 'Eine lange Handlung. '.repeat(50), ProductionYear: 2025 };
  const credits = [
    { Id: 'a', Name: 'Alexandra Beispiel von der Küste', Type: 'Director' },
    { Id: 'b', Name: 'Beatrix Maria Aurelia von Norden und zu den südlichen Inseln und dem südwestlichen Archipel', Type: 'Director' },
    { Id: 'c', Name: 'Chris Beispiel mit einem langen Doppelnamen', Type: 'Director' }
  ];
  const filmographies = [];
  try {
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user' } } }));
    await page.route('**/Items?*', route => {
      const query = new URL(route.request().url()).searchParams;
      if (query.has('personIds')) { filmographies.push([query.get('personIds'), query.get('personTypes')]); }
      if (query.get('personIds') === 'a') { return route.fulfill({ status: 500, body: '' }); }
      const items = query.get('personIds') === 'b' ? [] : [movie];
      return route.fulfill({ json: { Items: items, StartIndex: 0, TotalRecordCount: items.length } });
    });
    await page.route('**/Users/user/Items/film', route => route.fulfill({ json: {
      ...movie, People: [...credits, credits[2], { ...credits[2], Type: 'Actor', Role: 'Gast' }]
    } }));
    await page.route('**/Users/user/Items/c', route => route.fulfill({ json: { Id: 'c', Name: credits[2].Name, Overview: 'Ein langer Lebenslauf. '.repeat(60) } }));
    await page.route('**/Users/user/Items/b', route => route.fulfill({ json: { Id: 'b', Name: credits[1].Name } }));
    await page.route('**/Users/user/Items/a', route => route.fulfill({ json: { Id: 'a', Name: credits[0].Name } }));
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('test-password'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="filme"]').click();
    await page.locator('#section-cards [data-movie-id="film"]').click();
    await page.locator('#detail-directors').waitFor();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');
    assert.equal(await page.locator('.director-credit').count(), 3);
    assert.equal(await page.locator('#cast-list .cast-card').count(), 1);
    assert.equal(await page.locator('#detail-director-next').isVisible(), true);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#detail-director-name').textContent(), credits[1].Name);
    const nameBounds = await page.locator('#detail-director-name').boundingBox();
    const castBounds = await page.locator('.detail-cast').boundingBox();
    assert.ok(nameBounds.y + nameBounds.height < castBounds.y);
    await page.screenshot({ path: '.build/director-long-name-review.png' });
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'c');
    const strip = await page.locator('#detail-director-list').boundingBox();
    const selected = await page.locator('.director-credit:focus').boundingBox();
    const actions = await page.locator('.detail-copy .modal-actions').boundingBox();
    assert.ok(selected.x >= strip.x && selected.x + selected.width <= strip.x + strip.width + 1);
    assert.ok(selected.y + selected.height < actions.y, 'Regie und Hauptaktionen überlappen nicht');
    assert.equal(await page.locator('#detail-director-prev').isVisible(), true);
    assert.equal(await page.locator('#detail-director-next').isVisible(), false);
    await page.screenshot({ path: '.build/director-preview-review.png' });
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Filme unter dieser Regie' }).waitFor();
    await page.locator('#section-cards [data-movie-id="film"]').waitFor();
    assert.deepEqual(filmographies.at(-1), ['c', 'Director']);
    await page.locator('#person-read').waitFor();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.locator('#section-cards [data-movie-id="film"]:focus').waitFor();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('data-page'), 'start');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-back');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'person-read');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-back');
    await page.keyboard.press('Enter');
    await page.locator('.director-credit[data-actor-id="c"]:focus').waitFor();
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Filme unter dieser Regie' }).waitFor();
    await page.locator('#section-cards [data-movie-id="film"]').click();
    await page.locator('#cast-list [data-actor-id="c"]').waitFor();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'In deiner Mediathek' }).waitFor();
    await page.locator('#section-cards [data-movie-id="film"]').waitFor();
    assert.deepEqual(filmographies.at(-1), ['c', 'Actor']);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.locator('#section-cards [data-movie-id="film"]:focus').waitFor();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-back');
    await page.keyboard.press('Enter');
    await page.locator('#cast-list [data-actor-id="c"]:focus').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('heading', { name: 'Filme unter dieser Regie' }).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.director-credit[data-actor-id="c"]:focus').waitFor();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await page.getByText('Keine Regiefilme in deiner Mediathek.', { exact: true }).waitFor();
    assert.deepEqual(filmographies.at(-1), ['b', 'Director']);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-back');
    await page.keyboard.press('Enter');
    await page.locator('.director-credit[data-actor-id="b"]:focus').waitFor();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await page.locator('#movie-retry').waitFor();
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'movie-retry');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-back');
    await page.keyboard.press('Enter');
    await page.locator('.director-credit[data-actor-id="a"]:focus').waitFor();
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    await page.locator('#cast-list [data-actor-id="c"]:focus').waitFor();
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'In deiner Mediathek' }).waitFor();
    await page.locator('#section-cards [data-movie-id="film"]').waitFor();
    assert.deepEqual(filmographies.at(-1), ['c', 'Actor']);
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('Profilstatus und Einstellungen sind mit wenigen Fernbedienungstasten erreichbar', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  try {
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user', Name: 'Test' } } }));
    await page.route('**/Items?*', route => route.fulfill({ json: { Items: [], StartIndex: 0, TotalRecordCount: 0 } }));
    await page.goto(base + '/?preview=1'); await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test'); await page.locator('#auth-password').fill('test'); await page.locator('#auth-submit').click();
    await page.locator('#connection-modal').waitFor({ state: 'hidden' }); await page.locator('#profile-button').click();
    assert.equal(await page.locator('#connection-status').textContent(), 'Angemeldet.');
    assert.equal(await page.locator('#auth-logout').isVisible(), true);
    assert.equal(await page.locator(':focus').getAttribute('data-profile-id'), 'user');
    for (const [direction, expected] of [['ArrowDown', 'auth-open'], ['ArrowRight', 'phone-open'], ['ArrowRight', 'settings-open']]) {
      await page.keyboard.press(direction);
      assert.equal(await page.locator(':focus').getAttribute('id'), expected);
    }
    await page.keyboard.press('Enter'); assert.equal(await page.locator(':focus').getAttribute('id'), 'server-url');
    await page.keyboard.press('ArrowDown'); assert.equal(await page.locator(':focus').getAttribute('id'), 'check-server');
    await page.keyboard.press('ArrowRight'); assert.equal(await page.locator(':focus').getAttribute('id'), 'settings-back');
    await page.keyboard.press('ArrowDown'); assert.equal(await page.locator(':focus').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('ArrowDown'); assert.equal(await page.locator(':focus').getAttribute('id'), 'forget-profile');
    await page.keyboard.press('ArrowUp'); assert.equal(await page.locator(':focus').getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('ArrowLeft'); assert.equal(await page.locator(':focus').getAttribute('data-mode'), 'full');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
});

test('Oberfläche, HTTP-Transport und Jellyfin-Client arbeiten mit API-Testantworten zusammen', async () => {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  const calls = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    await page.addInitScript(() => {
      window.avplayTest = { state: 'NONE', selections: [], current: 1, position: 12000,
        open() { this.state = 'IDLE'; }, close() { this.state = 'NONE'; }, stop() { this.state = 'IDLE'; }, setListener(listener) { this.listener = listener; }, setDisplayRect() {},
        prepareAsync(ok) { this.state = 'READY'; setTimeout(ok, 0); }, play() { this.state = 'PLAYING'; }, pause() { this.state = 'PAUSED'; }, seekTo(ms, ok) { this.position = ms; setTimeout(ok, 0); },
        getState() { return this.state; }, getCurrentTime() { return this.position; }, getDuration() { return 120000; },
        getTotalTrackInfo() { return [{ type: 'AUDIO', index: 0, extra_info: '{"language":"deu"}' }, { type: 'AUDIO', index: 1, extra_info: '{"language":"eng"}' }, { type: 'TEXT', index: 2, extra_info: '{"track_lang":"de"}' }]; },
        getCurrentStreamInfo() { return [{type:'AUDIO',index:this.current,extra_info:'{}'}]; },
        setSelectTrack(type,index) { this.selections.push({type,index}); if (type === 'AUDIO') this.current = index; }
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
    await page.route('**/Items/*/PlaybackInfo', async (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ PlaySessionId: 'session', MediaSources: [{ Id: 'source', SupportsDirectPlay: true }] }) }));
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
    const titleExamples = ['Die wunderbare Reise über die sieben Meere', 'Dreißig Minuten oder weniger', 'Der Gigant aus einer anderen Welt'];
    for (const name of titleExamples) {
      const metrics = await page.locator('.movie-row-active .card-title').first().evaluate((node, value) => { node.textContent = value; return { fits: node.scrollHeight <= node.clientHeight, lines: node.clientHeight / parseFloat(getComputedStyle(node).lineHeight), bottom: node.getBoundingClientRect().bottom }; }, name);
      const nextTop = await page.locator('.movie-row-preview').evaluate((node) => node.getBoundingClientRect().top);
      assert.ok(metrics.fits && metrics.lines > 1 && metrics.bottom < nextTop, 'Lange Filmtitel bleiben vollständig und überlappen die nächste Reihe nicht');
    }
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#detail-title').textContent(), 'Film 5');
    await page.locator('#detail-poster').waitFor({ state: 'visible' });
    await page.locator('#detail-backdrop').waitFor({ state: 'visible' });
    assert.match(await page.locator('#detail-poster').getAttribute('src'), /\/Items\/movie-5\/Images\/Primary/);
    assert.match(await page.locator('#detail-backdrop').getAttribute('src'), /\/Items\/movie-5\/Images\/Backdrop\/0/);
    const panel = await page.locator('.detail-panel').boundingBox();
    const button = await page.locator('#detail-close').boundingBox();
    assert.ok(panel && panel.y >= 0 && panel.y + panel.height <= 1080, 'Detailfenster bleibt im Bildschirm');
    assert.ok(button && button.y >= panel.y && button.y + button.height <= panel.y + panel.height, 'Schließen bleibt im Detailfenster sichtbar');
    await page.locator('#detail-read').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#reading-view').isVisible(), true);
    await page.keyboard.press('ArrowDown');
    assert.ok(await page.locator('#reading-text').evaluate((element) => element.scrollTop) > 0, 'Langer Text kann per Fernbedienung bewegt werden');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'reading-close');
    for (let i = 0; i < 50; i += 1) await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('#reading-text').evaluate((element) => element.scrollTop + element.clientHeight >= element.scrollHeight - 1), true, 'Das Textende ist per Fernbedienung erreichbar');
    await page.evaluate(() => { window.oldPoster = document.getElementById('detail-poster'); window.oldPosterError = window.oldPoster.onerror; });
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'detail-read');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'movie-5');
    await page.keyboard.press('Enter');
    await page.evaluate(() => window.oldPosterError.call(window.oldPoster));
    assert.equal(await page.locator('#detail-poster').isVisible(), true, 'Ein alter Bildfehler versteckt kein neu geöffnetes Poster');
    await page.locator('#play-button').click();
    await page.waitForFunction(() => document.getElementById('player-status').textContent === 'Wiedergabe');
    assert.equal(await page.evaluate(() => window.avplayTest.position), 30000, 'Wiedergabe springt zur gespeicherten Position');
    await page.waitForFunction(() => window.avplayTest.position === 30000);
    assert.deepEqual(await page.evaluate(() => window.avplayTest.selections[0]), { type: 'AUDIO', index: 0 }, 'Deutsch wird anhand der vom TV gemeldeten Sprache bevorzugt');
    await page.locator('#player-audio').click();
    await page.getByRole('button', { name: 'Englisch · 2' }).click();
    assert.deepEqual(await page.evaluate(() => window.avplayTest.selections[1]), { type: 'AUDIO', index: 1 });
    await page.locator('#player-text').click();
    await page.getByRole('button', { name: 'Deutsch · 1' }).click();
    await page.evaluate(() => window.avplayTest.listener.onsubtitlechange('3000', 'Beispieltext', '0', []));
    assert.equal(await page.locator('#player-subtitle').textContent(), 'Beispieltext');
    await page.locator('#player-text').click();
    await page.getByRole('button', { name: 'Aus', exact: true }).click();
    assert.equal(await page.locator('#player-subtitle').isVisible(), false);
    await page.screenshot({ path: '.build/player-preview.png' });
    await page.waitForFunction(() => document.getElementById('player-toggle').textContent === 'Pause');
    await page.locator('#player-toggle').click();
    assert.equal(await page.locator('#player-status').textContent(), 'Pausiert');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('player-view').style.display === 'none');
    await page.waitForTimeout(100);
    assert.ok(calls.some((call) => call.path === '/Sessions/Playing'));
    assert.ok(calls.some((call) => call.path === '/Sessions/Playing/Stopped' && call.body.PositionTicks === 300000000));
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');
    await page.keyboard.press('Escape');
    await page.locator('#profile-button').click();
    await page.locator('#auth-logout').click();
    await page.waitForFunction(() => document.getElementById('preview-label').style.display !== 'none');
    const stored = await page.evaluate(() => localStorage.getItem('smairys.connection'));
    assert.deepEqual(JSON.parse(stored), { server: base, username: 'Test' });
    assert.doesNotMatch(stored, /mock-token/);
    assert.equal(await page.evaluate(() => localStorage.getItem('smairys.session')), null, 'Abmelden entfernt die gespeicherte Sitzung');
    await page.reload();
    await page.locator('#profile-button').click();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'auth-open');
    await page.locator('#auth-open').click();
    await page.locator('#auth-password').fill('test-password');
    await page.locator('#auth-submit').click();
    await page.waitForFunction(() => document.querySelector('[data-movie-id="movie-0"]'));
    assert.equal(calls.filter((call) => call.path === 'login').length, 2, 'Nach Abmelden ist eine neue Anmeldung erforderlich');
    await page.locator('#profile-button').click();
    await page.locator('#settings-open').click();
    await page.locator('#forget-profile').click();
    await page.locator('#profile-removal button').click();
    assert.equal(await page.evaluate(() => localStorage.getItem('smairys.session')), null);
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('smairys.profiles'))), []);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Gerätevorgabe und gespeicherte Adresse bleiben editierbar und sind an den Benutzer gebunden', async () => {
  const server = createPreviewServer({ mockInfo: { ServerName: 'Testserver' } });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  try {
    await page.route('**/device-defaults.js', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: `window.SMAIRYS_DEVICE_DEFAULTS={server:${JSON.stringify(base)}};` }));
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click();
    await page.locator('#settings-open').click();
    assert.equal(await page.locator('#server-url').inputValue(), base);
    await page.locator('#check-server').click();
    await page.waitForFunction(() => document.getElementById('connection-status').textContent.indexOf('Verbunden') !== -1);
    assert.deepEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('smairys.connection'))), { server: base, username: '' });
    await page.evaluate((url) => localStorage.setItem('smairys.connection', JSON.stringify({ server: url, username: 'Saved' })), base);
    await page.reload();
    await page.locator('#profile-button').click();
    await page.locator('#auth-open').click();
    assert.equal(await page.locator('#auth-user').inputValue(), 'Saved');
    await page.locator('[data-action="auth-cancel"]').click();
    await page.locator('#settings-open').click();
    await page.locator('#server-url').fill('http://other.invalid:8096');
    assert.equal(await page.locator('#auth-user').inputValue(), '');
    await page.locator('#server-url').fill(base);
    assert.equal(await page.locator('#auth-user').inputValue(), 'Saved');
  } finally { await page.close(); await browser.close(); await new Promise((resolve) => server.close(resolve)); }
});

test('Nicht verfügbarer Speicher verhindert die Anmeldung nicht', async () => {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  try {
    await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('unavailable'); } }); });
    await page.route('**/Users/AuthenticateByName', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"AccessToken":"token","User":{"Id":"user"}}' }));
    await page.route('**/Items?*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"Items":[],"StartIndex":0,"TotalRecordCount":0}' }));
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click();
    await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base);
    await page.locator('#settings-back').click();
    await page.locator('#auth-open').click();
    await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('test-password');
    await page.locator('#auth-submit').click();
    await page.waitForFunction(() => document.getElementById('page-title').textContent === 'Filme');
    assert.equal(await page.locator('#auth-password').inputValue(), '');
  } finally { await page.close(); await browser.close(); await new Promise((resolve) => server.close(resolve)); }
});

test('Besetzung, Merkliste und Schauspielersuche arbeiten mit Jellyfin zusammen', async () => {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  let favorite = false;
  let detailDelay;
  const people = Array.from({ length: 12 }, (_, index) => ({
    Id: 'person-' + (index + 1),
    Name: index === 0 ? 'Alex Beispiel' : (index === 4 ? 'Alexandra Maria von Beispielstein und Musterhausen' : 'Person ' + (index + 1)),
    Type: 'Actor',
    Role: index === 0 ? 'Kommissar Beispiel' : '',
    PrimaryImageTag: index === 1 ? undefined : 'portrait'
  }));
  const movie = { Id: 'movie-1', Name: 'Film A', Overview: 'Beschreibung', ImageTags: {}, People: people };
  try {
    await page.clock.install();
    await page.route('**/Users/AuthenticateByName', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"AccessToken":"token","User":{"Id":"user"}}' }));
    await page.route('**/Users/user/Items/movie-1', async (route) => {
      if (detailDelay) { await detailDelay; }
      return route.fulfill({ json: { ...movie, UserData: { IsFavorite: favorite } } });
    });
    await page.route('**/Users/user/Items/person-1', (route) => route.fulfill({ json: { Id: 'person-1', Name: 'Alex Beispiel', PremiereDate: '1940-01-01T00:00:00Z', EndDate: '2020-05-03T00:00:00Z', ImageTags: { Primary: 'portrait' }, ProductionLocations: ['Beispielstadt'], Overview: 'Am 26. November ging es zum ersten Mal vor die Kamera. ' + 'Die Dreharbeiten führten durch mehrere europäische Städte. '.repeat(20) } }));
    await page.route('**/Users/user/Items/person-11', (route) => route.fulfill({ json: people[10] }));
    await page.route('**/Users/user/FavoriteItems/movie-1', (route) => { favorite = route.request().method() === 'POST'; return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ IsFavorite: favorite }) }); });
    await page.route('**/Persons?*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Items: [{ Id: 'person-1', Name: 'Alex Beispiel', ImageTags: { Primary: 'portrait' } }], StartIndex: 0, TotalRecordCount: 1 }) }));
    await page.route('**/Items?*', (route) => {
      const params = new URL(route.request().url()).searchParams;
      const items = params.get('isFavorite') === 'true' && (!favorite || params.get('isPlayed') === 'true') ? [] : [movie];
      return route.fulfill({ json: { Items: items, StartIndex: 0, TotalRecordCount: items.length } });
    });
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test'); await page.locator('#auth-password').fill('test-password'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="merkliste"]').click();
    const emptyWatchlist = page.locator('#empty-state');
    await page.getByText('Deine Merkliste ist leer.', { exact: false }).waitFor();
    const watchlistTitle = await page.getByRole('heading', { name: 'Merkliste' }).boundingBox();
    const emptyBounds = await emptyWatchlist.boundingBox();
    assert.ok(emptyBounds.y >= watchlistTitle.y + watchlistTitle.height && emptyBounds.y + emptyBounds.height < 540,
      'Der Leerzustand liegt vollständig in der oberen Bildschirmhälfte');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'watchlist-browse');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'favorites-filter');
    await page.keyboard.press('Enter');
    await page.getByText('Keine ungesehenen Filme auf deiner Merkliste.', { exact: true }).waitFor();
    await page.keyboard.press('Enter');
    await page.getByText('Keine gesehenen Filme auf deiner Merkliste.', { exact: true }).waitFor();
    await page.keyboard.press('Enter');
    await page.getByText('Deine Merkliste ist leer.', { exact: false }).waitFor();
    await page.locator('[data-page="filme"]').click();
    await page.waitForSelector('[data-movie-id="movie-1"]');
    await page.locator('[data-movie-id="movie-1"]').click();
    await page.waitForSelector('#cast-list [data-actor-id="person-1"]');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'detail-close');
    const backBounds = await page.locator('#detail-close').boundingBox();
    const artworkBounds = await page.locator('#detail-art').boundingBox();
    assert.ok(backBounds.y + backBounds.height < artworkBounds.y, 'Zurück-Symbol bleibt außerhalb des Posters');
    assert.equal(await page.locator('#detail-close').textContent(), '');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');
    assert.equal(await page.locator('#detail-kicker').textContent(), '');
    assert.match(await page.locator('#cast-list img').first().getAttribute('src'), /person-1\/Images\/Primary/);
    assert.equal(await page.locator('#cast-list [data-actor-id="person-2"] img').count(), 0);
    await page.waitForFunction(() => [...document.querySelectorAll('#cast-list .cast-portrait')].slice(0, 2).every((portrait) => getComputedStyle(portrait).backgroundImage.includes('portrait.svg')));
    assert.equal(await page.locator('#cast-status').textContent(), '');
    assert.equal(await page.locator('#cast-prev').isVisible(), false);
    assert.equal(await page.locator('#cast-next').isVisible(), true);
    assert.equal(await page.locator('#cast-remaining').textContent(), 'Noch 7');
    const lastCard = await page.locator('#cast-list .cast-card').last().boundingBox();
    const nextArrow = await page.locator('#cast-next').boundingBox();
    assert.ok(nextArrow.x > lastCard.x + lastCard.width);
    const panelBounds = await page.locator('.detail-panel').boundingBox();
    assert.ok(nextArrow.x + nextArrow.width < panelBounds.x + panelBounds.width);
    assert.equal(await page.locator('#cast-list .cast-role').first().textContent(), 'Kommissar Beispiel');
    assert.equal(await page.locator('#cast-list .cast-role').nth(1).textContent(), '');
    await page.screenshot({ path: '.build/cast-rail-preview.png' });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-1');
    assert.equal(await page.locator('#cast-focused-name').isVisible(), false);
    for (let index = 0; index < 4; index += 1) { await page.keyboard.press('ArrowRight'); }
    assert.equal(await page.locator('#cast-focused-name').textContent(), people[4].Name);
    const castName = await page.locator('#cast-focused-name').boundingBox();
    const castRemaining = await page.locator('#cast-remaining').boundingBox();
    assert.ok(castName.y + castName.height <= castRemaining.y || castName.y >= castRemaining.y + castRemaining.height, 'Name und Restanzahl überlappen nicht');
    const firstPoster = await page.locator('#cast-list .cast-portrait').first().boundingBox();
    assert.ok(castName.y + castName.height <= firstPoster.y, 'Der vollständige Name steht oberhalb der Porträts');
    assert.ok(castName.y + castName.height < panelBounds.y + panelBounds.height, 'Voller Name bleibt im Dialog sichtbar: ' + JSON.stringify({ castName, panelBounds }));
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-6');
    assert.equal(await page.locator('#cast-focused-name').isVisible(), false);
    assert.equal(await page.locator('#cast-prev').isVisible(), true);
    assert.equal(await page.locator('#cast-next').isVisible(), true);
    assert.equal(await page.locator('#cast-remaining').textContent(), 'Noch 2');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-5');
    for (let index = 0; index < 8; index += 1) { await page.keyboard.press('ArrowRight'); }
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-12');
    assert.equal(await page.locator('#cast-list .cast-card').count(), 2);
    assert.equal(await page.locator('#cast-next').isVisible(), false);
    assert.equal(await page.locator('#cast-remaining').textContent(), 'Ende');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-12');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#actor-back', { state: 'visible' });
    await page.clock.fastForward(31000);
    let finishDetail;
    detailDelay = new Promise((resolve) => { finishDetail = resolve; });
    await page.keyboard.press('Escape');
    await page.locator('#play-button:focus').waitFor();
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'detail-clips');
    await page.keyboard.press('ArrowLeft');
    finishDetail();
    detailDelay = null;
    await page.locator('#cast-list [data-actor-id="person-12"]').waitFor();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'play-button');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-12');
    await page.keyboard.press('ArrowUp');
    await page.locator('#save-button').click();
    await page.waitForFunction(() => document.getElementById('save-button').getAttribute('aria-pressed') === 'true');
    assert.equal(favorite, true);
    await page.locator('#cast-list [data-actor-id="person-11"]').click();
    await page.waitForSelector('#actor-back', { state: 'visible' });
    await page.locator('#actor-back').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'person-11');
    await page.keyboard.press('Escape');
    await page.locator('[data-movie-id="movie-1"]').click();
    await page.locator('#cast-list [data-actor-id="person-1"]').click();
    await page.waitForSelector('#section-cards [data-movie-id="movie-1"]');
    await page.waitForFunction(() => document.getElementById('person-facts').textContent.includes('1940'));
    assert.equal(await page.locator('#person-hero').isVisible(), true);
    assert.match(await page.locator('#person-facts').textContent(), /mit 80 Jahren/);
    assert.equal(await page.locator('#person-count').textContent(), '1 Film');
    const heading = await page.locator('#person-filmography').boundingBox();
    const movieCard = await page.locator('#section-cards [data-movie-id="movie-1"]').boundingBox();
    assert.ok(movieCard.y > heading.y + heading.height);
    assert.match(await page.locator('#person-bio').textContent(), /Am 26\. November/);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'person-read');
    await page.keyboard.press('Enter');
    await page.locator('#person-reading').waitFor();
    await page.keyboard.press('ArrowDown');
    assert.ok(await page.locator('#person-reading-text').evaluate((element) => element.scrollTop > 0));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'person-read');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'movie-1');
    await page.screenshot({ path: '.build/person-page-preview.png' });
    await page.setViewportSize({ width: 1385, height: 1006 });
    const compact = await page.locator('#section-cards [data-movie-id="movie-1"]').boundingBox();
    assert.ok(compact.x >= 0 && compact.y + compact.height < 1006 && compact.x + compact.width < 1385);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.locator('#actor-back').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'person-1');
    await page.keyboard.press('Escape');
    await page.locator('[data-page="merkliste"]').click();
    await page.waitForSelector('[data-movie-id="movie-1"]');
    await page.locator('[data-page="filme"]').click();
    await page.locator('#discover-search').click();
    assert.equal(await page.locator('#search-mode').textContent(), 'Alle');
    await page.locator('#search-mode').click();
    await page.locator('#search-input').fill('Alex');
    await page.waitForSelector('#section-cards [data-actor-id="person-1"]');
    await page.locator('#section-cards [data-actor-id="person-1"]').click();
    await page.waitForSelector('[data-movie-id="movie-1"]');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#search-input').isVisible(), true);
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'person-1');
    assert.equal(await page.locator('#search-input').inputValue(), 'Alex');
    await page.locator('#search-mode').click();
    assert.equal(await page.locator('#search-mode').textContent(), 'Alle');
    await page.locator('#search-input').fill('Film');
    await page.locator('#search-input').evaluate((input) => { input.focus(); input.setSelectionRange(1, 1); });
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#search-input').evaluate((input) => input.selectionStart), 2);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'search-input');
    await page.locator('#search-input').evaluate((input) => input.setSelectionRange(1, input.value.length));
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'search-input');
    assert.equal(await page.locator('#search-input').evaluate((input) => input.selectionStart), 4);
    await page.locator('#search-input').evaluate((input) => input.setSelectionRange(input.value.length, input.value.length));
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'search-mode');
    await page.waitForSelector('#section-cards [data-movie-id="movie-1"]');
    await page.locator('#section-cards [data-movie-id="movie-1"]').click();
    await page.waitForSelector('#cast-list [data-actor-id="person-1"]');
    await page.locator('#cast-list [data-actor-id="person-1"]').click();
    await page.waitForSelector('#actor-back', { state: 'visible' });
    await page.locator('#actor-back').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'person-1');
    assert.equal(await page.locator('#search-input').inputValue(), 'Film');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'movie-1');
    await page.locator('#search-mode').click();
    assert.equal(await page.locator('#search-mode').textContent(), 'Schauspieler');
  } finally { await page.close(); await browser.close(); await new Promise((resolve) => server.close(resolve)); }
});

test('Sammlungen öffnen Filme und stellen den Fokus beim Zurückgehen wieder her', async () => {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  try {
    await page.route('**/Users/AuthenticateByName', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"AccessToken":"token","User":{"Id":"user"}}' }));
    await page.route('**/Users/user/Items/movie-1', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Id: 'movie-1', Name: 'Film A', People: [{ Id: 'person-1', Name: 'Alex', Type: 'Actor' }] }) }));
    await page.route('**/Users/user/Items/movie-next', (route) => route.fulfill({ json: { Id: 'movie-next', Name: 'Film B', People: [{ Id: 'person-2', Name: 'Dana', Type: 'Actor' }] } }));
    await page.route('**/Items?*', (route) => {
      const params = new URL(route.request().url()).searchParams;
      const collection = params.get('includeItemTypes') === 'BoxSet';
      if (params.get('isPlayed') === 'false') {
        assert.equal(params.get('parentId'), 'collection-1');
        assert.equal(params.get('limit'), '1');
        return route.fulfill({ json: { Items: [{ Id: 'movie-next', Name: 'Film B' }], StartIndex: 0, TotalRecordCount: 1 } });
      }
      const item = collection ? { Id: 'collection-1', Name: 'Filmreihe' } : { Id: 'movie-1', Name: 'Film A' };
      if (!collection && params.has('parentId')) { assert.equal(params.get('parentId'), 'collection-1'); }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Items: [item], StartIndex: Number(params.get('startIndex')), TotalRecordCount: 1 }) });
    });
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test'); await page.locator('#auth-password').fill('test-password'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="sammlungen"]').click();
    await page.waitForSelector('[data-action="collection-open"]');
    await page.locator('[data-action="collection-open"]').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-movie-id') === 'movie-1');
    assert.equal(await page.locator('#page-title').textContent(), 'Filmreihe');
    assert.equal(await page.locator('#collection-heading-title').textContent(), 'Filmreihe');
    await page.locator('#collection-next').waitFor({ state: 'visible' });
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'collection-next');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#detail-title').textContent(), 'Film B');
    await page.locator('#cast-list [data-actor-id="person-2"]').waitFor();
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.locator('#actor-back').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'person-2');
    assert.equal(await page.locator('#detail-title').textContent(), 'Film B');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'collection-next');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.locator('#cast-list [data-actor-id="person-1"]').waitFor();
    assert.equal(await page.locator('#cast-prev').isVisible(), false);
    assert.equal(await page.locator('#cast-next').isVisible(), false);
    assert.equal(await page.locator('#cast-remaining').textContent(), '');
    await page.locator('#cast-list [data-actor-id="person-1"]').click();
    await page.waitForSelector('#actor-back', { state: 'visible' });
    await page.locator('#actor-back').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'person-1');
    assert.equal(await page.locator('#page-title').textContent(), 'Filmreihe');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'movie-1');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'collection-1');
  } finally { await page.close(); await browser.close(); await new Promise((resolve) => server.close(resolve)); }
});

test('Sammlung nach Schauspieler filtern und zurücksetzen', async () => {
  const server = createPreviewServer(); await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({headless:true}); const page = await browser.newPage({viewport:{width:1920,height:1080}}); const requests=[];
  try {
    await page.route('**/Users/AuthenticateByName', route=>route.fulfill({json:{AccessToken:'token',User:{Id:'user'}}}));
    await page.route('**/Genres?*', route=>route.fulfill({json:{Items:[{Id:'g1',Name:'Action'},{Id:'g2',Name:'Drama'}],StartIndex:0,TotalRecordCount:2}}));
    await page.route('**/Persons?*', route=>{const p=new URL(route.request().url()).searchParams; const empty=p.get('searchTerm')==='Niemand'; return route.fulfill({json:{Items:[{Id:empty?'person-2':'person-1',Name:empty?'Niemand':'Alex'}],StartIndex:0,TotalRecordCount:1}});});
    await page.route('**/Items?*', route=>{const p=new URL(route.request().url()).searchParams; const collection=p.get('includeItemTypes')==='BoxSet'; const filtered=p.get('personIds'); if(p.get('parentId')) requests.push({parent:p.get('parentId'),actor:filtered,genres:p.get('genreIds')}); const items=collection?[{Id:'collection-1',Name:'Filmreihe'}]:filtered==='person-2'?[]:filtered?[{Id:'movie-2',Name:'Film mit Alex'}]:[{Id:'movie-1',Name:'Film ohne Alex'},{Id:'movie-2',Name:'Film mit Alex'}]; return route.fulfill({json:{Items:items,StartIndex:Number(p.get('startIndex')),TotalRecordCount:items.length}});});
    await page.goto(base+'/?preview=1'); await page.locator('#profile-button').click(); await page.locator('#settings-open').click(); await page.locator('#server-url').fill(base); await page.locator('#settings-back').click(); await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test'); await page.locator('#auth-password').fill('test'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="sammlungen"]').click(); await page.locator('[data-action="collection-open"]').click();
    await page.locator('[data-movie-id="movie-1"]').first().waitFor(); await page.locator('#genre-filter').waitFor({state:'visible'}); await page.keyboard.press('ArrowUp'); assert.equal(await page.locator(':focus').getAttribute('id'),'genre-filter'); await page.keyboard.press('Enter'); await page.locator('[data-genre-id=g1]').click(); await page.locator('[data-genre-id=g2]').click(); await page.locator('#genre-apply').click(); await page.locator('#collection-actor-filter').click();
    await page.locator('[data-action="collection-actor-select"]').waitFor(); assert.equal(await page.locator(':focus').getAttribute('data-actor-id'),'person-1');
    await page.locator('#collection-actor-search').fill('Alex'); await page.locator('[data-action="collection-actor-select"]').waitFor(); await page.keyboard.press('ArrowDown'); assert.equal(await page.locator(':focus').getAttribute('data-actor-id'),'person-1'); await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.getElementById('collection-actor-filter').textContent==='Schauspieler: Alex'); await page.locator('[data-movie-id="movie-2"]').first().waitFor(); assert.equal(await page.locator('[data-movie-id="movie-1"]').count(),0); assert.ok(requests.some(x=>x.parent==='collection-1' && x.actor==='person-1' && x.genres==='g1,g2')); 
    await page.locator('#collection-actor-filter').click(); await page.locator('#collection-actor-clear').click(); await page.locator('[data-movie-id="movie-1"]').first().waitFor(); assert.equal(await page.locator('#collection-actor-filter').textContent(),'Schauspieler: Alle');
    await page.locator('#collection-actor-filter').click(); await page.locator('#collection-actor-search').fill('Niemand'); await page.locator('[data-action="collection-actor-select"]').waitFor(); await page.locator('[data-action="collection-actor-select"]').click(); await page.getByText('Keine Filme gefunden.',{exact:true}).waitFor();
    await page.locator('[data-page="sammlungen"]').focus(); await page.keyboard.press('ArrowDown'); assert.equal(await page.locator(':focus').getAttribute('id'),'genre-filter'); await page.keyboard.press('ArrowRight'); assert.equal(await page.locator(':focus').getAttribute('id'),'collection-actor-filter');
  } finally { await browser.close(); await new Promise(r=>server.close(r)); }
});
test('Entdecken zählt Filme über mehrere Seiten und behält den Fokus beim Schauspielerblättern', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const ranked = { Id: 'top', Name: 'Zoe Test', Type: 'Actor', PrimaryImageTag: 'portrait' };
  const credits = Array.from({ length: 14 }, (_, i) => ({ Id: 'p' + i, Name: 'Alex Test ' + String(i).padStart(2, '0'), Type: 'Actor' }));
  const scanned = [];
  try {
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user', Name: 'Test' } } }));
    await page.route('**/Genres?*', route => route.fulfill({ json: { Items: [{ Id: 'g1', Name: 'Action' }, { Id: 'g2', Name: 'Drama' }], StartIndex: 0, TotalRecordCount: 2 } }));
    await page.route('**/Items?*', route => {
      const params = new URL(route.request().url()).searchParams;
      const start = Number(params.get('startIndex'));
      if (params.get('fields') !== 'People') {
        return route.fulfill({ json: { Items: [{ Id: 'film', Name: 'Film' }], StartIndex: start, TotalRecordCount: 1 } });
      }
      scanned.push(start);
      assert.equal(params.get('userId'), 'user');
      assert.equal(params.get('includeItemTypes'), 'Movie');
      const items = start === 0 ? Array.from({ length: 100 }, (_, i) => ({
        Id: 'film' + i, People: i === 0 ? credits.concat(ranked, ranked) : []
      })) : [{ Id: 'film100', People: [ranked] }];
      return route.fulfill({ json: { Items: items, StartIndex: start, TotalRecordCount: 101 } });
    });
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('test'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="filme"]').click();
    await page.locator('#genre-filter').click();
    await page.locator('[data-genre-id="g2"]').waitFor();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-apply');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'g2');
    await page.keyboard.press('Escape');
    await page.locator('#collection-actor-filter').click();
    await page.locator('[data-actor-id="top"]').waitFor();
    assert.deepEqual(scanned, [0, 100]);
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'top');
    assert.equal(await page.locator('[data-actor-id="top"] .actor-choice-count').textContent(), '2 Filme');
    assert.match(await page.locator('[data-actor-id="top"] .actor-choice-portrait').getAttribute('style'), /Images\/Primary/);
    const next = page.locator('#actor-next');
    const nextX = (await next.boundingBox()).x;
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter']) { await page.keyboard.press(key); }
    assert.equal((await next.boundingBox()).x, nextX);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-next');
    assert.equal(await next.getAttribute('aria-disabled'), 'true');
    assert.match(await page.locator('#collection-actor-status').textContent(), /13–15/);
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-prev');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'p9');
    await page.locator('#collection-actor-search').fill('Test');
    assert.equal(await page.locator('#collection-actor-results button').first().getAttribute('data-actor-id'), 'top');
    await page.locator('#actor-letters [data-letter="A"]').click();
    assert.equal(await page.locator('#collection-actor-results [data-actor-id="top"]').count(), 0);
    assert.equal(await page.locator('#collection-actor-results button').first().getAttribute('data-actor-id'), 'p0');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    assert.match(await page.locator('#collection-actor-filter').textContent(), /Alex Test 00/);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
});

test('Schauspielernamensuche bleibt beim Laden der Filmzahlen bedienbar', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const top = { Id: 'top', Name: 'Zoe Test', Type: 'Actor' };
  const people = Array.from({ length: 8 }, (_, i) => ({ Id: 'alex' + i, Name: 'Alex ' + i, Type: 'Actor' }));
  let finishRankPage;
  const rankPagePending = new Promise(resolve => { finishRankPage = resolve; });
  const searched = [];
  try {
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user', Name: 'Test' } } }));
    await page.route('**/Items?*', route => {
      const params = new URL(route.request().url()).searchParams;
      const start = Number(params.get('startIndex'));
      if (params.get('fields') !== 'People') {
        return route.fulfill({ json: { Items: [{ Id: 'movie', Name: 'Film' }], StartIndex: start, TotalRecordCount: 1 } });
      }
      if (start === 0) {
        const items = Array.from({ length: 100 }, (_, i) => ({ Id: 'film' + i, People: i === 0 ? [top].concat(people, top) : [] }));
        return route.fulfill({ json: { Items: items, StartIndex: start, TotalRecordCount: 101 } });
      }
      finishRankPage(route);
    });
    await page.route('**/Persons?*', route => {
      const params = new URL(route.request().url()).searchParams;
      const start = Number(params.get('startIndex'));
      assert.equal(params.get('searchTerm'), 'Alex');
      searched.push(start);
      return route.fulfill({ json: { Items: people.slice(start, start + 6), StartIndex: start, TotalRecordCount: people.length } });
    });
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('test'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="filme"]').click();
    await page.locator('#collection-actor-filter').focus();
    await Promise.all([
      page.waitForRequest(request => {
        const params = new URL(request.url()).searchParams;
        return params.get('fields') === 'People' && params.get('startIndex') === '100';
      }, { timeout: 4000 }),
      page.keyboard.press('Enter')
    ]);
    const rankPage = await rankPagePending;
    const status = page.locator('#collection-actor-status');
    assert.equal(await status.textContent(), 'Filmzahlen werden ermittelt …');
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'collection-actor-search');
    await page.keyboard.type('Alex');
    await page.locator('[data-actor-id="alex0"]').waitFor({ timeout: 4000 });
    assert.deepEqual(searched, [0]);
    assert.equal(await status.textContent(), '1–6 von 8');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'collection-actor-search');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'alex0');

    await rankPage.fulfill({ json: { Items: [{ Id: 'film100', People: [top] }], StartIndex: 100, TotalRecordCount: 101 } });
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'alex0');
    assert.equal(await page.locator('#actor-letters').isVisible(), false);
    for (const key of ['ArrowDown', 'ArrowDown', 'Enter']) { await page.keyboard.press(key); }
    await page.locator('[data-actor-id="alex6"]').waitFor();
    assert.deepEqual(searched, [0, 6]);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'actor-next');
    assert.equal(await status.textContent(), '7–8 von 8');
    assert.equal(await page.locator('.actor-choice-count').count(), 0);

    const input = page.locator('#collection-actor-search');
    await input.fill('');
    await page.locator('[data-actor-id="top"]').waitFor();
    assert.equal(await page.locator('[data-actor-id="top"] .actor-choice-count').textContent(), '2 Filme');
    assert.match(await status.textContent(), /^Meiste Filme/);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'collection-actor-search');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-letter'), '');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'top');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'collection-actor-filter');
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
});
