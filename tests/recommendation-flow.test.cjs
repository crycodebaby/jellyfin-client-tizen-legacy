'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { createHash, X509Certificate } = require('node:crypto');
const { test } = require('node:test');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { openRecommendationInbox } = require('../companion/recommendation-inbox.cjs');
const { createRecommendationServer } = require('../companion/recommendation-service.cjs');
const { jellyfinAvailable, startJellyfinFixture } = require('./recommendation-jellyfin-fixture.cjs');
const { runtimeDefaults } = require('../scripts/device-runtime-defaults.cjs');
const realJellyfin = process.env.SMAIRYS_TEST_REAL_JELLYFIN === '1';
const main = path.resolve(__dirname, '..');
const runtimeRoot = process.env.SMAIRYS_TEST_TV_RUNTIME || main;
const tvTarget = process.env.SMAIRYS_TV_TARGET || 'legacy';
const { root: project, runtimeFiles } = require(path.join(runtimeRoot, 'scripts', 'runtime-files.cjs'));

const command = process.env.SMAIRYS_TEST_OPENSSL || 'openssl';
const opensslAvailable = spawnSync(command, ['version'], { windowsHide: true }).status === 0;
const fixtureFilm = { Id: 'f'.repeat(32), Name: 'Film aus dem gemeinsamen Regal', Type: 'Movie', ProductionYear: 2007 };
const fixtureAccounts = [
  { id: 'a'.repeat(32), name: 'Konto A', token: 'test-token-a' },
  { id: 'b'.repeat(32), name: 'Konto B', token: 'test-token-b' }
];

function listen(server, port = 0) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

function makeJellyfinFixture(film, accounts) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('Access-Control-Allow-Origin', 'null');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    function json(status, data) {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    }
    if (url.pathname === '/Users/AuthenticateByName') {
      let raw = '';
      for await (const chunk of req) { raw += chunk; }
      const { Username } = JSON.parse(raw);
      const account = accounts.find(user => user.name === Username);
      if (!account) { return json(401, {}); }
      return json(200, { AccessToken: account.token, User: { Id: account.id, Name: account.name } });
    }
    if (url.pathname === '/System/Info/Public') { return json(200, { ServerName: 'Testbibliothek', Version: '0.0.0' }); }
    const token = /Token="([^"]+)"/.exec(req.headers.authorization || '')?.[1];
    const account = accounts.find(user => user.token === token);
    if (!account) { return json(401, {}); }
    if (url.pathname === '/Users/Me') { return json(200, { Id: account.id, Name: account.name }); }
    if (url.pathname === '/Items') { return json(200, { Items: [film], StartIndex: 0, TotalRecordCount: 1 }); }
    if (url.pathname === '/Users/' + account.id + '/Items/' + film.Id) { return json(200, { ...film, RunTimeTicks: 1200000000 }); }
    if (url.pathname === '/Items/' + film.Id + '/PlaybackInfo') {
      return json(200, { PlaySessionId: 'player-session', MediaSources: [{ Id: 'source', SupportsDirectPlay: true }] });
    }
    if (url.pathname.startsWith('/Sessions/Playing')) { res.writeHead(204); return res.end(); }
    return json(404, {});
  });
}

async function login(browser, target, mediaServer, account) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.setDefaultTimeout(7500);
  await page.addInitScript(() => {
    window.webapis = { avplay: {
      open(url) { window.demoStreamUrl = url; }, close() {}, stop() {}, setListener(listener) { this.listener = listener; }, setDisplayRect() {},
      prepareAsync(ok) { window.demoReady = ok; }, play() {}, pause() {}, seekTo(ms, ok) { ok(); },
      getCurrentTime() { return 1000; }, getDuration() { return 120000; }
    } };
  });
  await page.goto(target);
  await page.locator('#profile-button').click();
  await page.locator('#settings-open').click();
  await page.locator('#server-url').fill(mediaServer);
  await page.locator('#settings-back').click();
  await page.locator('#auth-open').click();
  await page.locator('#auth-user').fill(account.name);
  await page.locator('#auth-password').fill(account.password || 'used-only-in-fixture');
  await page.locator('#auth-submit').click();
  return page;
}

test('Filmvorschläge erreichen ausgeschaltete und aktive TV-Sitzungen über den echten HTTPS-Dienst', {
  skip: (!opensslAvailable && 'OpenSSL für temporäres Testzertifikat fehlt') ||
    (realJellyfin && !jellyfinAvailable && 'Installiertes Jellyfin und FFmpeg fehlen'),
  timeout: 90000
}, async t => {
  const temporary = await fs.realpath(os.tmpdir());
  const directory = await fs.mkdtemp(path.join(temporary, 'smairys-flow-'));
  let browser, upstream, service, inbox;
  let serviceTime = Date.now();
  t.after(async () => {
    if (browser) { await browser.close(); }
    if (service?.listening) { await close(service); }
    if (upstream?.listening) { await close(upstream); }
    if (inbox) { inbox.close(); }
    if (path.dirname(directory) === temporary) { await fs.rm(directory, { recursive: true, force: true }); }
  });
  const key = path.join(directory, 'test.key');
  const cert = path.join(directory, 'test.pem');
  const certResult = spawnSync(command, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1'],
  { windowsHide: true, stdio: 'ignore' });
  assert.equal(certResult.status, 0);
  const tls = { key: await fs.readFile(key), cert: await fs.readFile(cert) };
  const spki = createHash('sha256').update(new X509Certificate(tls.cert).publicKey.export({ type: 'spki', format: 'der' })).digest('base64');
  const live = realJellyfin ? await startJellyfinFixture(t) : null;
  const film = live ? live.movie : fixtureFilm;
  const accounts = live ? live.profiles.map(profile => ({ ...profile, id: live.lower(profile.id), password: live.password })) : fixtureAccounts;
  let mediaServer;
  if (live) { mediaServer = live.origin; }
  else {
    upstream = makeJellyfinFixture(film, accounts);
    mediaServer = 'http://127.0.0.1:' + await listen(upstream);
  }
  const database = path.join(directory, 'inbox.sqlite');
  const profiles = accounts.map(({ id, name }, index) => ({ id, name, recipients: index === 0 ? [accounts[1].id] : [] }));
  async function start(port) {
    inbox = openRecommendationInbox(database, { clock: () => serviceTime });
    service = createRecommendationServer({ inbox, tls, profiles, serverId: 'test-jellyfin', jellyfinUrl: mediaServer });
    return listen(service, port);
  }
  const port = await start();
  const endpoint = 'https://127.0.0.1:' + port;
  for (const file of runtimeFiles()) {
    const target = path.join(directory, 'widget', file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.copyFile(path.join(project, file), target);
  }
  await fs.writeFile(path.join(directory, 'widget/device-defaults.js'),
    runtimeDefaults('window.SMAIRYS_DEVICE_DEFAULTS = ' + JSON.stringify({ recommendations: { url: endpoint, mediaServer } }) + ';',
      { target: tvTarget }));
  const target = pathToFileURL(path.join(directory, 'widget/index.html')).href + '?preview=1';
  browser = await chromium.launch({ args: ['--disable-gpu', '--ignore-certificate-errors-spki-list=' + spki] });

  async function sendFilm() {
    const sentFrom = await login(browser, target, mediaServer, accounts[0]);
    await sentFrom.waitForFunction(name => document.getElementById('profile-button-name').textContent === name, accounts[0].name);
    await sentFrom.locator('#navigation [data-page="filme"]').click();
    await sentFrom.locator('[data-movie-id="' + film.Id.replace(/-/g, '').toLowerCase() + '"]:visible').first().click();
    await sentFrom.locator('#recommendation-suggest').click();
    await sentFrom.locator('#recommendation-choices button:focus').waitFor();
    await sentFrom.keyboard.press('Enter');
    await sentFrom.keyboard.press('ArrowDown');
    await sentFrom.keyboard.press('Enter');
    await sentFrom.getByText('Vorschlag an ' + accounts[1].name + ' gesendet.', { exact: true }).waitFor();
    await sentFrom.close();
  }
  await sendFilm();
  assert.equal(inbox.listForRecipient('test-jellyfin', accounts[0].id).length, 0);
  assert.equal(inbox.listForRecipient('test-jellyfin', accounts[1].id).length, 1);

  // The receiving session has not run yet. Reopen the database in a new service.
  await close(service);
  inbox.close();
  inbox = null;
  await start(port);
  const receivedBy = await login(browser, target, mediaServer, accounts[1]);
  await receivedBy.locator('#recommendation-close:focus').waitFor();
  assert.equal(await receivedBy.locator('#recommendation-heading').textContent(), 'Hey ' + accounts[1].name + ',');
  assert.equal(await receivedBy.locator('#recommendation-sender').textContent(), accounts[0].name);
  await receivedBy.keyboard.press('ArrowRight');
  await receivedBy.keyboard.press('Enter');
  await receivedBy.waitForFunction(() => window.demoReady);
  assert.equal(inbox.listForRecipient('test-jellyfin', accounts[1].id)[0].acknowledgedAt, null);
  if (live) {
    const streamUrl = new URL(await receivedBy.evaluate(() => window.demoStreamUrl));
    assert.equal(streamUrl.origin, mediaServer);
    assert.ok(streamUrl.pathname.includes(live.lower(film.Id)));
    const media = await fetch(streamUrl, { headers: { Range: 'bytes=0-63' }, signal: AbortSignal.timeout(10000) });
    assert.equal(media.status, 206, 'Die vom TV-Client gewählte Quelle liefert einen Videoteil');
    assert.ok((await media.arrayBuffer()).byteLength > 0);
    const frame = await receivedBy.evaluate(url => new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.muted = true;
      const timeout = setTimeout(() => finish(null), 6500);
      function finish(dimensions) {
        clearTimeout(timeout);
        video.pause();
        video.removeAttribute('src');
        video.load();
        if (dimensions) { resolve(dimensions); }
        else { reject(new Error('Chromium konnte kein Bild aus der gewählten Filmquelle decodieren.')); }
      }
      video.onerror = () => finish(null);
      video.requestVideoFrameCallback((time, metadata) => finish([metadata.width, metadata.height]));
      video.src = url;
      video.play().catch(() => finish(null));
    }), streamUrl.href);
    assert.deepEqual(frame, [160, 90]);
  }
  const acknowledgement = receivedBy.waitForResponse(response => response.url() === endpoint + '/api/recommendations/acknowledge' &&
    response.request().method() === 'POST' && response.status() === 200);
  await receivedBy.evaluate(() => window.demoReady());
  if (tvTarget === 'tizen9') {
    await receivedBy.getByText('Video wird gestartet …', { exact: true }).waitFor();
    assert.equal(inbox.listForRecipient('test-jellyfin', accounts[1].id)[0].acknowledgedAt, null);
  }
  await receivedBy.evaluate(() => {
    const callbacks = window.webapis.avplay.listener;
    callbacks.oncurrentplaytime(1000);
    callbacks.oncurrentplaytime(1000);
  });
  assert.equal(inbox.listForRecipient('test-jellyfin', accounts[1].id)[0].acknowledgedAt, null);
  await receivedBy.evaluate(() => window.webapis.avplay.listener.oncurrentplaytime(1500));
  await receivedBy.getByText('Wiedergabe', { exact: true }).waitFor();
  await acknowledgement;
  assert.ok(inbox.listForRecipient('test-jellyfin', accounts[1].id)[0].acknowledgedAt);

  serviceTime += 60 * 60 * 1000 + 1;
  await sendFilm();
  assert.equal(inbox.listForRecipient('test-jellyfin', accounts[1].id, { unread: true }).length, 1);
  const activeOffer = receivedBy.locator('#recommendation-close:focus');
  assert.equal(await receivedBy.locator('#recommendation-modal').isVisible(), false);
  assert.ok(await receivedBy.locator('#player-view').isVisible());
  await receivedBy.keyboard.press('Escape');
  await receivedBy.keyboard.press('Escape');
  await receivedBy.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await activeOffer.waitFor();

  const secondTv = await login(browser, target, mediaServer, accounts[1]);
  await secondTv.locator('#recommendation-close:focus').waitFor();
  const closedOnSecondTv = secondTv.waitForResponse(response => response.url() === endpoint + '/api/recommendations/acknowledge' &&
    response.request().method() === 'POST' && response.status() === 200);
  await secondTv.keyboard.press('Enter');
  await closedOnSecondTv;
  assert.equal(inbox.listForRecipient('test-jellyfin', accounts[1].id, { unread: true }).length, 0);
  await receivedBy.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await receivedBy.getByText('Schon in deinen Filmvorschlägen.', { exact: true }).waitFor();
  assert.ok(await activeOffer.isVisible());
});
