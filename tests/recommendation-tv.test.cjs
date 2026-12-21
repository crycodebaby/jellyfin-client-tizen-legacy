'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');
const path = require('node:path');
const runtimeRoot = process.env.SMAIRYS_TEST_TV_RUNTIME || path.resolve(__dirname, '..');
const { createPreviewServer } = require(path.join(runtimeRoot, 'scripts', 'preview.cjs'));

const movie = { Id: 'e'.repeat(32), Name: 'Film aus der Testbibliothek', Type: 'Movie', ProductionYear: 2007 };
const contact = { id: 'b'.repeat(32), name: 'Konto B' };
const id = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const item = { id, senderName: 'Konto A', acknowledged: false,
  film: { id: movie.Id, title: movie.Name, year: movie.ProductionYear, posterTag: null } };

async function withApp(t, initialInbox, { viewport = { width: 1920, height: 1080 }, motion = 'reduced', contacts = [contact], featureMovie = movie, tvTarget = 'legacy' } = {}) {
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
  const acknowledgedIds = new Set();
  const connection = { online: true };
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(mode => {
    localStorage.setItem('smairys.motion', mode);
    window.webapis = { avplay: {
      open() {}, close() {}, stop() {}, setListener(listener) { this.listener = listener; }, setDisplayRect() {},
      prepareAsync(ok, fail) { window.demoReady = ok; window.demoFail = fail; }, play() {}, pause() {}, seekTo(ms, ok) { ok(); },
      getCurrentTime() { return 1000; }, getDuration() { return 120000; }
    } };
  }, motion);
  await page.route('**/device-defaults.js', route => route.fulfill({ contentType: 'application/javascript', body:
    'window.SMAIRYS_DEVICE_DEFAULTS = ' + JSON.stringify({ tvTarget, recommendations: { url: 'https://smairys.test', mediaServer: base } }) + ';' }));
  await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'test-token', User: { Id: 'test-account', Name: 'Konto B' } } }));
  await page.route('**/Items?*', route => route.fulfill({ json: { Items: [featureMovie], StartIndex: 0, TotalRecordCount: 1 } }));
  await page.route('**/Users/test-account/Items/' + movie.Id, route => route.fulfill({ json: { ...featureMovie, RunTimeTicks: 1200000000 } }));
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
    if (!connection.online || (type === 'inbox' && body.after && connection.blockNextPage)) { return route.fulfill({ status: 503, headers, json: {} }); }
    if (type === 'contacts') { return route.fulfill({ headers, json: { contacts } }); }
    if (type === 'send') {
      if (connection.rejectSend) { return route.fulfill({ status: connection.rejectSend, headers, json: {} }); }
      return route.fulfill({ headers, json: { outcome: connection.limitSend ? 'limited' : 'sent' } });
    }
    if (type === 'film') { return route.fulfill({ headers, json: item }); }
    if (type === 'acknowledge') { acknowledgedIds.add(body.id); return route.fulfill({ headers, json: { ok: true } }); }
    const stored = [...(Array.isArray(initialInbox) ? initialInbox : initialInbox ? [item] : []), ...(connection.newOffers || [])]
      .map(record => ({ ...record, acknowledged: record.acknowledged || acknowledgedIds.has(record.id) }));
    if (type === 'offer') {
      const waiting = stored.find(record => record.id === body.waiting && !record.acknowledged);
      const since = body.after ? stored.findIndex(record => record.id === body.after) + 1 : 0;
      const fresh = stored.slice(since).filter(record => !record.acknowledged);
      return route.fulfill({ headers, json: {
        items: waiting ? [waiting] : fresh.slice(0, 1),
        checkpoint: waiting ? body.after : (body.followup ? fresh[0]?.id : fresh.at(-1)?.id) || body.after || null,
      } });
    }
    const inbox = stored.filter(record => !body.unread || !record.acknowledged);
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
  return { page, calls, errors, connection };
}

test('TV-App bestätigt Versand erst nach bewusstem Auswählen und stellt den Filmfokus wieder her', async t => {
  const { page, calls, errors } = await withApp(t, false);
  await page.waitForFunction(() => document.getElementById('profile-button-name').textContent === 'Konto B');
  await page.locator('#navigation [data-page="filme"]').click();
  await page.locator('[data-movie-id="' + movie.Id + '"]:visible').first().click();
  await page.locator('#recommendation-suggest').click();
  await page.locator('#recommendation-choices button:focus').waitFor();
  assert.equal(await page.locator('#recommendation-send').getAttribute('aria-disabled'), 'true');
  const idleRing = page.locator('#recommendation-choices button:focus .profile-avatar');
  assert.equal(await idleRing.evaluate(avatar => getComputedStyle(avatar, '::before').animationName), 'none');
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

for (const tvTarget of ['legacy', 'tizen9']) test(tvTarget + ': TV-App quittiert einen Film erst bei bestätigtem Player-Start', async t => {
  const { page, calls, errors } = await withApp(t, true, { tvTarget });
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
  if (tvTarget === 'tizen9') {
    // Modern AVPlay must show an advancing clock before the recommendation is confirmed.
    await page.getByText('Video wird gestartet …', { exact: true }).waitFor();
    assert.equal(calls.filter(call => call.type === 'acknowledge').length, 0);
  }
  await page.evaluate(() => {
    const callbacks = window.webapis.avplay.listener;
    callbacks.oncurrentplaytime(1000);
    callbacks.oncurrentplaytime(1000);
  });
  assert.equal(calls.filter(call => call.type === 'acknowledge').length, 0);
  await page.evaluate(() => window.webapis.avplay.listener.oncurrentplaytime(1500));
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
  const { page, errors, connection, calls } = await withApp(t, inbox);
  await page.waitForFunction(() => document.getElementById('profile-button-name').textContent === 'Konto B');
  await page.locator('#profile-button').click();
  await page.locator('#recommendation-inbox-open').click();
  await page.locator('#recommendation-next').waitFor();
  await page.keyboard.press('ArrowUp');
  await page.getByText('Vorschlag 1 · Konto A', { exact: true }).waitFor();
  assert.equal(await page.locator('#recommendation-choices button:focus').textContent(), 'Vorschlag 1 · Konto A');
  await page.locator('#recommendation-close').focus();
  await page.keyboard.press('ArrowRight');
  await page.locator('#recommendation-next:focus').waitFor();
  connection.blockNextPage = true;
  await page.keyboard.press('Enter');
  await page.locator('#recommendation-retry:focus').waitFor();
  connection.blockNextPage = false;
  await page.keyboard.press('Enter');
  await page.getByText('Vorschlag 26 · Konto A', { exact: true }).waitFor();
  assert.deepEqual(calls.filter(call => call.body.after).map(call => call.body.after), [inbox[23].id, inbox[23].id]);
  await page.locator('#recommendation-close:focus').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.locator('#recommendation-previous:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.getByText('Vorschlag 1 · Konto A', { exact: true }).waitFor();
  assert.equal(await page.locator('#recommendation-choices button').count(), 24);
  const selected = page.getByText('Vorschlag 1 · Konto A', { exact: true });
  await selected.click();
  await page.locator('#recommendation-close:focus').waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.getElementById('recommendation-choices').contains(document.activeElement));
  assert.equal(await selected.evaluate(node => document.activeElement === node), true);
  await page.keyboard.press('ArrowRight');
  assert.equal(await selected.evaluate(node => document.activeElement === node), true);
  await page.keyboard.press('Escape');
  await page.locator('#recommendation-inbox-open:focus').waitFor();
  assert.equal(await page.locator('#recommendation-modal').isVisible(), false);
  await page.keyboard.press('Enter');
  await page.locator('#recommendation-close:focus').waitFor();
  await page.keyboard.press('Enter');
  await page.locator('#recommendation-inbox-open:focus').waitFor();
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

test('Filmvorschlag zeigt nach Wiederverbindung einen aktuellen Status und hält den Fokus', async t => {
  const { page, connection } = await withApp(t, true);
  const close = page.locator('#recommendation-close:focus');
  await close.waitFor();
  const poll = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  connection.online = false;
  await poll();
  await page.getByText('Verbindung unterbrochen.', { exact: true }).waitFor();
  assert.ok(await close.isVisible());
  connection.online = true;
  await poll();
  await page.waitForFunction(() => document.getElementById('recommendation-status').textContent === '');
  assert.ok(await close.isVisible());
  assert.equal(await page.locator('#recommendation-title').textContent(), item.film.title);
});

test('Horizontale Empfängerreihe bleibt nach der Auswahl vollständig per Fernbedienung erreichbar', async t => {
  const contacts = [contact, { id: 'c'.repeat(32), name: 'Konto C' }, { id: 'd'.repeat(32), name: 'Konto D' },
    { id: 'e'.repeat(32), name: 'Konto E' }, { id: 'f'.repeat(32), name: 'Konto F' }, { id: 'a'.repeat(32), name: 'Konto mit langem Profilnamen' }];
  const featureMovie = { ...movie, Name: 'Ein sehr langer Filmtitel mit zwei wirklich langen Zeilen und mehreren bedeutenden Worten', ImageTags: { Primary: 'fixture' } };
  const { page, calls, connection } = await withApp(t, false, { contacts, featureMovie, motion: 'full' });
  await page.waitForFunction(() => document.getElementById('profile-button-name').textContent === 'Konto B');
  await page.locator('#navigation [data-page="filme"]').click();
  await page.locator('[data-movie-id="' + movie.Id + '"]:visible').first().click();
  await page.locator('#recommendation-suggest').click();
  const choice = name => page.locator('#recommendation-choices button:focus').getByText(name);
  await choice('Konto B').waitFor();
  const firstAvatar = page.locator('#recommendation-choices button:first-child .profile-avatar');
  await page.waitForFunction(() => !!document.querySelector('#recommendation-choices .is-avatar-idle'));
  const idle = await firstAvatar.evaluate(avatar => {
    const ring = getComputedStyle(avatar, '::before');
    return [ring.animationName, ring.animationDelay, ring.animationIterationCount];
  });
  assert.deepEqual(idle, ['smairys-avatar-idle', '0s', '1']);
  await page.keyboard.press('ArrowLeft');
  await choice('Konto B').waitFor();
  assert.equal(await firstAvatar.evaluate(avatar => getComputedStyle(avatar, '::before').animationName), 'none');
  await page.locator('#recommendation-poster').waitFor();
  const [choices, actions] = await Promise.all(['#recommendation-choices', '.recommendation-actions'].map(selector => page.locator(selector).boundingBox()));
  assert.ok(actions.y - choices.y - choices.height >= 12);
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await choice('Konto C').waitFor();
  assert.equal(await firstAvatar.evaluate(avatar => getComputedStyle(avatar, '::before').animationName), 'none');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await choice('Konto D').waitFor();
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowRight'); }
  await choice('Konto mit langem Profilnamen').waitFor();
  assert.ok(await page.locator('#recommendation-choices').evaluate(rail => rail.scrollLeft > 0));
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowLeft'); }
  await choice('Konto D').waitFor();
  assert.equal(calls.filter(call => call.type === 'send').length, 0);
  await page.keyboard.press('ArrowDown');
  await page.locator('#recommendation-send:focus').waitFor();
  connection.limitSend = true;
  await page.keyboard.press('Enter');
  await page.getByText('Versand gerade begrenzt. Versuche es später erneut.', { exact: true }).waitFor();
  await page.locator('#recommendation-send:focus').waitFor();
  await page.keyboard.press('ArrowUp');
  await choice('Konto D').waitFor();
  await page.keyboard.press('Enter');
  connection.limitSend = false;
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.getByText('Vorschlag an Konto D gesendet.', { exact: true }).waitFor();
  assert.deepEqual(calls.filter(call => call.type === 'send').map(call => call.body.recipientId), [contacts[1].id, contacts[2].id]);
  await page.keyboard.press('Escape');
  await page.locator('#recommendation-suggest').click();
  await choice('Konto B').waitFor();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  connection.rejectSend = 404;
  await page.keyboard.press('Enter');
  await page.getByText('Dieser Vorschlag kann nicht gesendet werden.', { exact: true }).waitFor();
  await page.keyboard.press('ArrowUp');
  await choice('Konto D').waitFor();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#recommendation-choices button:focus').getAttribute('aria-pressed'), 'true');
  assert.ok(await page.locator('#recommendation-send').isVisible());
});

test('Nach abgebrochenem Player-Start bleibt der Vorschlag gezielt erneut startbar', async t => {
  const { page, calls } = await withApp(t, true);
  const close = page.locator('#recommendation-close:focus');
  await close.waitFor();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.demoReady);
  if (!(await page.evaluate(() => !!window.SMAIRYS_MEASUREMENT))) {
    await page.evaluate(() => window.demoFail());
    await page.getByText('Wiedergabe fehlgeschlagen.', { exact: true }).waitFor();
  }
  await page.evaluate(() => { window.demoReady = null; });
  await page.keyboard.press('Escape');
  await close.waitFor();
  assert.equal(await page.locator('#recommendation-play-label').textContent(), 'Erneut versuchen');
  assert.equal(calls.filter(call => call.type === 'acknowledge').length, 0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.demoReady);
  await page.evaluate(() => window.demoReady());
  await page.evaluate(() => {
    window.webapis.avplay.listener.oncurrentplaytime(1000);
    window.webapis.avplay.listener.oncurrentplaytime(1500);
  });
  await page.getByText('Wiedergabe', { exact: true }).waitFor();
  assert.deepEqual(calls.filter(call => call.type === 'acknowledge').map(call => call.body), [{ id }]);
});

test('Den langen Filmtitel im Eingang lesen, ohne die Wiedergabe zu starten', async t => {
  const title = 'Vollständiger Filmtitel ' + 'L'.repeat(277);
  const { page, calls } = await withApp(t, [{ ...item, acknowledged: true, film: { ...item.film, title } }]);
  await page.waitForFunction(() => document.getElementById('profile-button-name').textContent === 'Konto B');
  await page.locator('#profile-button').click();
  await page.locator('#recommendation-inbox-open').click();
  await page.locator('#recommendation-choices button').first().click();
  await page.locator('#recommendation-close:focus').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.locator('#recommendation-read-title:focus').waitFor();
  await page.keyboard.press('Enter');
  const body = page.locator('#recommendation-title');
  assert.equal(await body.textContent(), title);
  const [yearBox, closeBox] = await Promise.all(['#recommendation-year', '#recommendation-close'].map(selector => page.locator(selector).boundingBox()));
  assert.ok(closeBox.y - yearBox.y - yearBox.height >= 8, 'Jahreszahl bleibt oberhalb der Aktionen');
  assert.equal(await page.locator('#recommendation-play').isVisible(), false);
  const canScroll = await body.evaluate(node => node.scrollHeight > node.clientHeight);
  if (canScroll) {
    await page.keyboard.press('ArrowDown');
    assert.ok(await body.evaluate(node => node.scrollTop > 0));
  }
  await page.keyboard.press('Escape');
  await page.locator('#recommendation-read-title:focus').waitFor();
  assert.equal(await page.locator('#player-view').isVisible(), false);
  assert.equal(calls.filter(call => call.type === 'acknowledge').length, 0);
});

test('Nur ein automatisches Popup bei 25 alten Vorschlägen, ein neuer bleibt zustellbar', async t => {
  const backlog = Array.from({ length: 25 }, (_, index) => ({ ...item,
    id: 'aaaaaaaa-bbbb-cccc-dddd-' + index.toString(16).padStart(12, '0'),
    film: { ...item.film, title: 'Alter Vorschlag ' + (index + 1) } }));
  const { page, calls, connection } = await withApp(t, backlog);
  const close = page.locator('#recommendation-close:focus');
  await close.waitFor();
  assert.equal(await page.locator('#recommendation-title').textContent(), 'Alter Vorschlag 1');
  const firstAck = page.waitForResponse(response => response.url().endsWith('/acknowledge') && response.status() === 200);
  await page.keyboard.press('Enter');
  await firstAck;
  async function poll() {
    const response = page.waitForResponse(result => result.url().endsWith('/offer') && result.request().method() === 'POST');
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    return response;
  }
  assert.deepEqual(await (await poll()).json(), { items: [], checkpoint: backlog[24].id });
  assert.equal(await page.locator('#recommendation-modal').isVisible(), false);
  const later = { ...item, id: 'cccccccc-dddd-eeee-ffff-000000000022', film: { ...item.film, title: 'Zweiter neuer Filmvorschlag' } };
  connection.newOffers = [{ ...item, film: { ...item.film, title: 'Neu eingetroffener Filmvorschlag' } }, later];
  await poll();
  await close.waitFor();
  assert.equal(await page.locator('#recommendation-title').textContent(), 'Neu eingetroffener Filmvorschlag');
  const nextAck = page.waitForResponse(response => response.url().endsWith('/acknowledge') && response.status() === 200);
  await page.keyboard.press('Enter');
  await nextAck;
  await poll();
  await close.waitFor();
  assert.equal(await page.locator('#recommendation-title').textContent(), later.film.title);
  assert.deepEqual(calls.filter(call => call.type === 'offer').slice(0, 4).map(call => call.body),
    [{}, { followup: true, after: backlog[24].id }, { followup: true, after: backlog[24].id }, { followup: true, after: item.id }]);
});
