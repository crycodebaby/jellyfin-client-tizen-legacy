'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

const movie = { Id: 'e'.repeat(32), Name: 'Film aus der Testbibliothek', Type: 'Movie', ProductionYear: 2007 };
const contact = { id: 'b'.repeat(32), name: 'Konto B' };
const id = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const item = { id, senderName: 'Konto A', acknowledged: false,
  film: { id: movie.Id, title: movie.Name, year: movie.ProductionYear, posterTag: null } };

async function withApp(t, initialInbox, { viewport = { width: 1920, height: 1080 }, motion = 'reduced' } = {}) {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(7500);
  const calls = [];
  const errors = [];
  let acknowledged = false;
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(mode => {
    localStorage.setItem('smairys.motion', mode);
    window.webapis = { avplay: {
      open() {}, close() {}, stop() {}, setListener(listener) { this.listener = listener; }, setDisplayRect() {},
      prepareAsync(ok) { window.demoReady = ok; }, play() {}, pause() {}, seekTo(ms, ok) { ok(); },
      getCurrentTime() { return 1000; }, getDuration() { return 120000; }
    } };
  }, motion);
  await page.route('**/device-defaults.js', route => route.fulfill({ contentType: 'application/javascript', body:
    'window.SMAIRYS_DEVICE_DEFAULTS = ' + JSON.stringify({ recommendations: { url: 'https://smairys.test', mediaServer: base } }) + ';' }));
  await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'test-token', User: { Id: 'test-account', Name: 'Konto B' } } }));
  await page.route('**/Items?*', route => route.fulfill({ json: { Items: [movie], StartIndex: 0, TotalRecordCount: 1 } }));
  await page.route('**/Users/test-account/Items/' + movie.Id, route => route.fulfill({ json: { ...movie, RunTimeTicks: 1200000000 } }));
  await page.route('**/Items/*/Images/Primary?*', route => route.fulfill({
    contentType: 'image/svg+xml',
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><rect width="300" height="450" fill="#26314b"/><circle cx="180" cy="120" r="52" fill="#e0b38c"/></svg>'
  }));
  await page.route('**/Items/*/PlaybackInfo', route => route.fulfill({ json: {
    PlaySessionId: 'player-session', MediaSources: [{ Id: 'source', SupportsDirectPlay: true }]
  } }));
  await page.route('**/Sessions/Playing**', route => route.fulfill({ status: 204 }));
  await page.route('https://smairys.test/api/recommendations/*', route => {
    const request = route.request();
    const type = new URL(request.url()).pathname.split('/').pop();
    const headers = { 'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST' };
    if (request.method() === 'OPTIONS') { return route.fulfill({ status: 204, headers }); }
    const body = request.postDataJSON();
    calls.push({ type, body, auth: request.headers().authorization });
    if (type === 'contacts') { return route.fulfill({ headers, json: { contacts: [contact] } }); }
    if (type === 'send') { return route.fulfill({ headers, json: { outcome: 'sent' } }); }
    if (type === 'film') { return route.fulfill({ headers, json: item }); }
    if (type === 'acknowledge') { acknowledged = true; return route.fulfill({ headers, json: { ok: true } }); }
    const inbox = (Array.isArray(initialInbox) ? initialInbox : initialInbox ? [{ ...item, acknowledged }] : [])
      .filter(record => !body.unread || !record.acknowledged);
    const after = body.after ? inbox.findIndex(record => record.id === body.after) + 1 : 0;
    const items = inbox.slice(after, after + 24);
    return route.fulfill({ headers, json: { items, next: inbox.length > after + 24 ? items.at(-1).id : null } });
  });
  await page.goto(base + '/?preview=1');
  await page.locator('#profile-button').click();
  await page.locator('#settings-open').click();
  await page.locator('#server-url').fill(base);
  await page.locator('#settings-back').click();
  await page.locator('#auth-open').click();
  await page.locator('#auth-user').fill('Konto B');
  await page.locator('#auth-password').fill('example');
  await page.locator('#auth-submit').click();
  return { page, calls, errors };
}

test('TV-App bestätigt Versand erst nach bewusstem Auswählen und stellt den Filmfokus wieder her', async t => {
  const { page, calls, errors } = await withApp(t, false);
  await page.waitForFunction(() => document.getElementById('profile-button-name').textContent === 'Konto B');
  await page.locator('#navigation [data-page="filme"]').click();
  await page.locator('[data-movie-id="' + movie.Id + '"]:visible').first().click();
  await page.locator('#recommendation-suggest').click();
  await page.locator('#recommendation-choices button:focus').waitFor();
  assert.equal(await page.locator('#recommendation-send').getAttribute('aria-disabled'), 'true');
  assert.equal(await page.locator('#recommendation-status').textContent(), 'Wähle ein Profil.');
  if (process.env.SMAIRYS_CAPTURE_RECOMMENDATION) {
    await page.screenshot({ path: '.build/recommendation-tv-send.png', animations: 'disabled' });
  }
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#recommendation-send').getAttribute('aria-disabled'), null);
  assert.equal(calls.filter(call => call.type === 'send').length, 0);
  await page.keyboard.press('ArrowDown');
  await page.locator('#recommendation-send:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.getByText('Vorschlag an Konto B gesendet.', { exact: true }).waitFor();
  const sent = calls.filter(call => call.type === 'send');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].auth, 'Bearer test-token');
  assert.equal(sent[0].body.recipientId, contact.id);
  assert.equal(sent[0].body.filmId, movie.Id);
  await page.keyboard.press('Escape');
  await page.locator('#recommendation-suggest:focus').waitFor();
  assert.deepEqual(errors, []);
});

test('TV-App fokussiert Schließen und quittiert einen Film erst bei bestätigtem Player-Start', async t => {
  const { page, calls, errors } = await withApp(t, true);
  await page.locator('#recommendation-close:focus').waitFor();
  assert.equal(await page.locator('#recommendation-sender').textContent(), 'Konto A');
  assert.equal(await page.locator('#recommendation-no-poster').isVisible(), true);
  const [dialog, play] = await Promise.all([page.locator('.recommendation-panel').boundingBox(), page.locator('#recommendation-play').boundingBox()]);
  assert.ok(dialog.y >= 0 && dialog.y + dialog.height <= 1080);
  assert.ok(play.x > dialog.x && play.x + play.width < dialog.x + dialog.width);
  if (process.env.SMAIRYS_CAPTURE_RECOMMENDATION) {
    await page.screenshot({ path: '.build/recommendation-tv-receive.png', animations: 'disabled' });
  }
  await page.keyboard.press('ArrowRight');
  await page.locator('#recommendation-play:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.demoReady);
  assert.equal(calls.filter(call => call.type === 'acknowledge').length, 0);
  await page.evaluate(() => window.demoReady());
  if (await page.evaluate(() => !!window.SMAIRYS_MEASUREMENT)) {
    // Modern AVPlay must show an advancing clock before the recommendation is confirmed.
    await page.getByText('Video wird gestartet …', { exact: true }).waitFor();
    assert.equal(calls.filter(call => call.type === 'acknowledge').length, 0);
    await page.evaluate(() => {
      const callbacks = window.webapis.avplay.listener;
      callbacks.oncurrentplaytime(1000);
      callbacks.oncurrentplaytime(1500);
    });
  }
  await page.getByText('Wiedergabe', { exact: true }).waitFor();
  await page.waitForFunction(() => document.getElementById('player-status').textContent === 'Wiedergabe');
  await new Promise(resolve => setTimeout(resolve, 75));
  assert.deepEqual(calls.filter(call => call.type === 'acknowledge').map(call => call.body), [{ id }]);
  assert.deepEqual(errors, []);
});

test('TV-Posteingang erreicht weitere Vorschläge per Pfeiltasten und kehrt auf die vorherige Seite zurück', async t => {
  const inbox = Array.from({ length: 26 }, (_, index) => ({ ...item, acknowledged: true,
    id: 'aaaaaaaa-bbbb-cccc-dddd-' + index.toString(16).padStart(12, '0'),
    film: { ...item.film, title: 'Vorschlag ' + (index + 1) } }));
  const { page, errors } = await withApp(t, inbox);
  await page.waitForFunction(() => document.getElementById('profile-button-name').textContent === 'Konto B');
  await page.locator('#profile-button').click();
  await page.locator('#recommendation-inbox-open').click();
  await page.locator('#recommendation-next').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.locator('#recommendation-next:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.getByText('Vorschlag 26 · Konto A', { exact: true }).waitFor();
  await page.locator('#recommendation-close:focus').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.locator('#recommendation-previous:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.getByText('Vorschlag 1 · Konto A', { exact: true }).waitFor();
  assert.equal(await page.locator('#recommendation-choices button').count(), 24);
  assert.deepEqual(errors, []);
});

test('960 × 540: lange Texte und Poster bleiben im Dialog; reduzierte Bewegung hält die Ladeanzeige still', async t => {
  const long = { ...item, senderName: 'Maximilian Alexander mit einem längeren Familiennamen',
    recipientName: 'Alexandra Marie mit einem längeren Familiennamen',
    film: { ...item.film, posterTag: 'fixture', title: 'Ein sehr langer Filmtitel mit mehreren Worten vor einem weiteren ungewöhnlich langen Untertitel' } };
  const { page, errors } = await withApp(t, [long], { viewport: { width: 960, height: 540 } });
  await page.locator('#recommendation-close:focus').waitFor();
  await page.locator('#recommendation-poster').waitFor();
  assert.equal(await page.locator('#recommendation-no-poster').isVisible(), false);
  const [dialog, poster, title, action, greeting, message, year, status] = await Promise.all(['.recommendation-panel', '#recommendation-poster', '#recommendation-title', '#recommendation-close',
    '#recommendation-heading', '#recommendation-message', '#recommendation-year', '#recommendation-status']
    .map(selector => page.locator(selector).boundingBox()));
  assert.ok(dialog.y >= 0 && dialog.y + dialog.height <= 540);
  assert.ok(poster.x + poster.width < title.x);
  assert.ok(title.y + title.height + 4 < action.y);
  assert.ok(greeting.y + greeting.height <= message.y);
  assert.ok(message.y + message.height <= title.y);
  assert.ok(year.y + year.height <= action.y);
  assert.ok(action.y + action.height <= status.y);
  if (process.env.SMAIRYS_CAPTURE_RECOMMENDATION) {
    await page.screenshot({ path: '.build/recommendation-tv-long.png', animations: 'disabled' });
  }
  let release;
  const held = new Promise(resolve => { release = resolve; });
  await page.route('https://smairys.test/api/recommendations/film', async route => {
    await held;
    await route.abort();
  });
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.locator('#recommendation-play[aria-busy="true"]').waitFor();
  const statusFits = await page.locator('#recommendation-status').evaluate(node => node.scrollHeight <= node.clientHeight + 1);
  assert.equal(statusFits, true);
  const icon = page.locator('.recommendation-spinner');
  assert.equal(await icon.isVisible(), true);
  assert.equal(await icon.evaluate(element => getComputedStyle(element).animationName), 'none');
  await page.keyboard.press('Escape');
  release();
  await page.locator('#recommendation-close:focus').waitFor();
  assert.equal(await page.locator('#player-view').isVisible(), false);
  assert.deepEqual(errors, []);
});
