'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs/promises');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { chromium } = require('playwright');
const { createWebServer } = require('../web/server.cjs');

const user = { Id: 'sample-user', Name: 'Kinogast' };
const token = 'sample-session-token';
const passphrase = 'sample-test-passphrase';
const movie = {
  Id: 'island', Name: 'Geschichten von den fernen Blumeninseln',
  Overview: 'Ein Ausflug auf eine unbekannte Insel.', ProductionYear: 2005,
  ImageTags: { Primary: 'island-poster' }, RunTimeTicks: 72000000000,
  UserData: { PlaybackPositionTicks: 3000000000, IsFavorite: true },
  People: [{ Id: 'actor', Name: 'Lina Nord', Type: 'Actor' }]
};
const latest = { Id: 'river', Name: 'Reise am Fluss', ProductionYear: 2024 };
const stale = { Id: 'desert', Name: 'Stiller Wüstenfilm' };
const staleActor = { Id: 'lost-actor', Name: 'Nora Sand' };
const poster = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="60"><rect width="40" height="60" fill="#344758"/></svg>';
const ffmpeg = process.env.SMAIRYS_TEST_FFMPEG;

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function sendJson(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) body += chunk;
  return JSON.parse(body);
}

function sendVideo(response, media, range) {
  const headers = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes' };
  const requested = /^bytes=(\d+)-(\d*)$/.exec(range || '');
  if (!requested) {
    response.writeHead(200, { ...headers, 'Content-Length': media.length });
    return response.end(media);
  }
  const start = Number(requested[1]);
  const end = requested[2] ? Math.min(Number(requested[2]), media.length - 1) : media.length - 1;
  const body = media.subarray(start, end + 1);
  response.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${media.length}`, 'Content-Length': body.length });
  return response.end(body);
}

async function listen(t, server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

async function setupProxy(t, media) {
  const requests = [];
  const slowSearchStarted = deferred();
  const releaseSlowSearch = deferred();
  const slowSearchFinished = deferred();
  const pendingSearchPaths = new Set();
  const completedSearchPaths = new Set();
  const fixture = {
    requests, slowSearchStarted, releaseSlowSearch, slowSearchFinished,
    sessionValid: true
  };
  const featured = media ? { ...movie, RunTimeTicks: 80000000, UserData: { ...movie.UserData, PlaybackPositionTicks: 30000000 } } : movie;
  t.after(() => releaseSlowSearch.resolve());

  const upstream = await listen(t, http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://fixture.invalid');
    const query = url.searchParams;
    const authorization = request.headers.authorization || '';
    const record = { method: request.method, path: url.pathname, query, authorization, range: request.headers.range };
    requests.push(record);
    const send = (data) => sendJson(response, 200, data);
    const page = (items) => send({ Items: items, TotalRecordCount: items.length, StartIndex: Number(query.get('startIndex')) });

    if (url.pathname === '/System/Info/Public') {
      send({ Id: 'sample-server', ServerName: 'Testmediathek', Version: '10.11.0', ProductName: 'Jellyfin' });
    } else if (url.pathname === '/Users/AuthenticateByName') {
      record.body = await readJson(request);
      if (record.body.Username === user.Name && record.body.Pw === passphrase) {
        send({ User: user, AccessToken: token });
      } else {
        sendJson(response, 401, { message: 'Invalid credentials' });
      }
    } else if (/^\/Items\/[^/]+\/Images\//.test(url.pathname)) {
      response.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      response.end(poster);
    } else if (url.pathname === '/Videos/island/stream' && media?.mp4) {
      if (query.get('ApiKey') !== token) return sendJson(response, 401, { message: 'Invalid playback token' });
      sendVideo(response, media.mp4, record.range);
    } else if (url.pathname === '/Videos/island/stream') {
      response.writeHead(206, { 'Accept-Ranges': 'bytes', 'Content-Range': 'bytes 2-4/10', 'Content-Type': 'video/mp4' });
      response.end('234');
    } else if (url.pathname === '/Videos/island/master.m3u8') {
      response.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      response.end('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000\nmain.m3u8?api_key=sample-session-token\n');
    } else if (url.pathname === '/Videos/island/main.m3u8') {
      response.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      response.end(media?.playlist || '#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\nhls1/main/0.ts?api_key=sample-session-token\n#EXT-X-ENDLIST\n');
    } else if (url.pathname.startsWith('/Videos/island/hls1/main/')) {
      const segment = url.pathname.split('/').at(-1);
      response.writeHead(200, { 'Content-Type': 'video/mp2t' });
      response.end(media?.segments?.get(segment) || 'media segment');
    } else if (!fixture.sessionValid || !authorization.includes(`Token="${token}"`)) {
      sendJson(response, 401, { message: 'Invalid session' });
    } else if (url.pathname === `/Users/${user.Id}`) {
      send(user);
    } else if (url.pathname === `/Users/${user.Id}/Items/${movie.Id}`) {
      send(featured);
    } else if (media && url.pathname === `/Items/${movie.Id}/PlaybackInfo`) {
      record.body = await readJson(request);
      const source = media.mp4 ? { SupportsDirectPlay: true } : { SupportsTranscoding: true, TranscodingUrl: '/Videos/island/master.m3u8' };
      send({ PlaySessionId: 'sample-play-session', MediaSources: [{ Id: 'sample-source', ...source }] });
    } else if (media && /^\/Sessions\/Playing(?:\/(?:Progress|Stopped))?$/.test(url.pathname)) {
      record.body = await readJson(request);
      response.writeHead(204).end();
    } else if (url.pathname === '/Items' || url.pathname === '/Persons' || url.pathname === '/Genres') {
      const term = query.get('searchTerm');
      if (term === 'Wüste') {
        pendingSearchPaths.add(url.pathname);
        if (pendingSearchPaths.size === 2) slowSearchStarted.resolve();
        await releaseSlowSearch.promise;
        page([url.pathname === '/Persons' ? staleActor : stale]);
        completedSearchPaths.add(url.pathname);
        if (completedSearchPaths.size === 2) slowSearchFinished.resolve();
      } else if (term === 'Fluss') {
        page(url.pathname === '/Persons' ? [{ Id: 'actor', Name: 'Lina Nord' }] : [latest]);
      } else if (url.pathname !== '/Items' || query.get('includeItemTypes') === 'BoxSet') {
        page([]);
      } else if (query.get('sortBy') === 'DateCreated') {
        page([latest]);
      } else {
        page([featured]);
      }
    } else if (request.method === 'POST' && url.pathname === '/Sessions/Logout') {
      response.writeHead(204).end();
    } else {
      sendJson(response, 404, { message: 'Fixture route not found' });
    }
  }));
  const base = await listen(t, createWebServer({ upstream }));
  return { base, fixture };
}

async function setup(t, { touch = false, media } = {}) {
  const { base, fixture } = await setupProxy(t, media);
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: touch });
  page.setDefaultTimeout(5000);
  await page.goto(base);
  return { base, page, fixture };
}

async function signIn(page, password = passphrase) {
  await page.getByLabel('Benutzername', { exact: true }).fill(user.Name);
  await page.getByLabel('Passwort', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
}

test('Web-Anmeldung erlaubt einen neuen Versuch und stellt die geprüfte Sitzung wieder her', { timeout: 25000 }, async (t) => {
  const { page, fixture } = await setup(t);
  const failed = page.waitForResponse((response) => response.url().endsWith('/Users/AuthenticateByName') && response.status() === 401);
  await signIn(page, 'wrong');
  await failed;
  await page.getByRole('status').filter({ hasText: /Anmeld|Passwort|Zugang/i }).waitFor();
  await signIn(page);
  await page.getByRole('heading', { name: 'Weiterschauen', exact: true }).waitFor();
  assert.deepEqual(fixture.requests.filter(({ path }) => path === '/Users/AuthenticateByName').map(({ body }) => body.Pw), ['wrong', passphrase]);
  assert.ok(fixture.requests.some(({ path, authorization }) => path === '/Items' && authorization.includes(token)));
  assert.equal(await page.evaluate((password) => JSON.stringify(localStorage).includes(password) || JSON.stringify(sessionStorage).includes(password), passphrase), false);

  const restored = page.waitForResponse((response) => new URL(response.url()).pathname === `/jellyfin/Users/${user.Id}` && response.ok());
  await page.reload();
  await restored;
  await page.getByRole('heading', { name: 'Weiterschauen', exact: true }).waitFor();
  assert.equal(fixture.requests.filter(({ path }) => path === '/Users/AuthenticateByName').length, 2);

  fixture.sessionValid = false;
  const expired = page.waitForResponse((response) => new URL(response.url()).pathname === `/jellyfin/Users/${user.Id}` && response.status() === 401);
  await page.reload();
  await expired;
  await page.getByLabel('Benutzername', { exact: true }).waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Weiterschauen', exact: true }).isVisible(), false);
});

test('Mediathek bleibt im schmalen und breiten Fenster bedienbar', { timeout: 25000 }, async (t) => {
  const { page } = await setup(t, { touch: true });
  await signIn(page);
  await page.getByRole('heading', { name: 'Weiterschauen', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Old but Gold', exact: true }).waitFor();
  await page.getByRole('heading', { name: 'Zuletzt hinzugefügt', exact: true }).waitFor();
  for (const [width, height] of [[320, 680], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `Kein horizontaler Seitenüberlauf bei ${width}px`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('navigation').getByRole('button', { name: 'Filme', exact: true }).tap();
  await page.getByText(movie.Name, { exact: true }).first().tap();
  await page.getByText(movie.Overview, { exact: true }).waitFor();
  await page.getByRole('button', { name: /Fortsetzen/ }).waitFor();
  await page.getByRole('button', { name: /Zurück/ }).tap();
  await page.getByText(movie.Name, { exact: true }).first().waitFor();
  assert.equal(await page.getByText(movie.Overview, { exact: true }).isVisible(), false);
  const favorites = page.waitForResponse((response) => new URL(response.url()).searchParams.get('isFavorite') === 'true' && response.ok());
  await page.getByRole('navigation').getByRole('button', { name: 'Merkliste', exact: true }).tap();
  await favorites;
  await page.getByText(movie.Name, { exact: true }).first().waitFor();
});

test('Eine neue Suche verdrängt verspätete Film- und Personentreffer', { timeout: 25000 }, async (t) => {
  const { page, fixture } = await setup(t);
  await signIn(page);
  await page.getByRole('button', { name: 'Suchen', exact: true }).click();
  const search = page.getByLabel('Filme und Schauspieler suchen', { exact: true });
  await search.fill('Wüste');
  await search.press('Enter');
  await fixture.slowSearchStarted.promise;
  await search.fill('Fluss');
  await search.press('Enter');
  await page.getByText(latest.Name, { exact: true }).waitFor();
  await page.getByText('Lina Nord', { exact: true }).waitFor();
  fixture.releaseSlowSearch.resolve();
  await fixture.slowSearchFinished.promise;
  const staleResult = page.getByText(stale.Name, { exact: true }).or(page.getByText(staleActor.Name, { exact: true })).first();
  await staleResult.waitFor({ state: 'visible', timeout: 400 }).then(() => assert.fail('Ein verspäteter Treffer überschreibt die aktuelle Suche'), (error) => {
    assert.equal(error.name, 'TimeoutError');
  });
  assert.equal(await search.inputValue(), 'Fluss');
  assert.equal(await page.getByText(latest.Name, { exact: true }).isVisible(), true);
  assert.equal(await page.getByText('Lina Nord', { exact: true }).isVisible(), true);
});

test('Web-Proxy erhält Bereichsanfragen und partielle Videoantworten', { timeout: 20000 }, async (t) => {
  const { base, fixture } = await setupProxy(t);
  const response = await fetch(`${base}/jellyfin/Videos/island/stream?static=true`, { headers: { Range: 'bytes=2-4' } });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), 'bytes 2-4/10');
  assert.equal(response.headers.get('accept-ranges'), 'bytes');
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(await response.text(), '234');
  const request = fixture.requests.find(({ path }) => path === '/Videos/island/stream');
  assert.equal(request.range, 'bytes=2-4');
  assert.equal(request.query.get('static'), 'true');
});

test('Web-Proxy liefert relative HLS-Wiedergabelisten und Segmente derselben Herkunft', { timeout: 20000 }, async (t) => {
  const { base, fixture } = await setupProxy(t);
  const master = await fetch(`${base}/jellyfin/Videos/island/master.m3u8?ApiKey=${token}`);
  assert.equal(master.status, 200);
  assert.equal(master.headers.get('content-type'), 'application/vnd.apple.mpegurl');
  const playlist = await fetch(new URL((await master.text()).split('\n')[2], master.url));
  assert.equal(playlist.status, 200);
  const segment = await fetch(new URL((await playlist.text()).split('\n')[3], playlist.url));
  assert.equal(segment.status, 200);
  assert.equal(segment.headers.get('content-type'), 'video/mp2t');
  assert.equal(segment.headers.get('cache-control'), 'no-store');
  assert.equal(await segment.text(), 'media segment');
  const request = fixture.requests.find(({ path }) => path === '/Videos/island/hls1/main/0.ts');
  assert.equal(request.query.get('api_key'), token);
});

async function generateMedia(t, method) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'smairys-web-playback-'));
  const filename = path.join(directory, method === 'DirectPlay' ? 'film.mp4' : 'main.m3u8');
  t.after(async () => {
    for (const file of await fs.readdir(directory)) await fs.rm(path.join(directory, file));
    await fs.rmdir(directory);
  });
  const format = method === 'DirectPlay' ? ['-movflags', '+faststart'] : ['-g', '30', '-sc_threshold', '0', '-f', 'hls',
    '-hls_time', '2', '-hls_playlist_type', 'vod', '-hls_segment_filename', path.join(directory, '%d.ts')];
  const generated = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=128x72:rate=15',
    '-f', 'lavfi', '-i', 'sine=frequency=440', '-t', '8', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', ...format, filename], { windowsHide: true });
  assert.ifError(generated.error);
  assert.equal(generated.status, 0, generated.stderr?.toString());
  if (method === 'DirectPlay') return { mp4: await fs.readFile(filename) };
  const original = await fs.readFile(filename, 'utf8');
  const playlist = original.replace(/^(\d+\.ts)$/gm, `hls1/main/$1?api_key=${token}`);
  const segments = new Map();
  for (const file of await fs.readdir(directory)) {
    if (file.endsWith('.ts')) segments.set(file, await fs.readFile(path.join(directory, file)));
  }
  return { playlist, segments };
}

for (const [format, method] of [['MP4', 'DirectPlay'], ['HLS', 'Transcode']]) test(`Browser setzt ${format} fort und meldet Start, Pause und Stopp`, { timeout: 30000, skip: !ffmpeg && 'FFmpeg nicht konfiguriert' }, async (t) => {
  const { page, fixture } = await setup(t, { media: await generateMedia(t, method) });
  await signIn(page);
  await page.getByText(movie.Name, { exact: true }).first().click();
  const playing = page.waitForResponse((response) => response.url().endsWith('/Sessions/Playing') && response.status() === 204);
  await page.getByRole('button', { name: 'Fortsetzen', exact: true }).click();
  const video = page.locator('video');
  const fallback = page.getByRole('button', { name: 'Wiedergabe starten' });
  await page.waitForFunction(() => document.querySelector('video').readyState >= 2);
  if (await fallback.isVisible()) await fallback.click();
  await playing;
  const start = fixture.requests.find(({ path }) => path === '/Sessions/Playing');
  assert.equal(start.body.PlaySessionId, 'sample-play-session');
  assert.equal(start.body.PlayMethod, method);
  assert.ok(start.body.PositionTicks >= 30000000 && start.body.PositionTicks < 45000000);
  assert.equal(start.body.IsPaused, false);

  const pause = page.waitForResponse((response) => response.url().endsWith('/Sessions/Playing/Progress') && response.status() === 204);
  await video.evaluate((media) => media.pause());
  await pause;
  assert.equal(fixture.requests.find(({ path }) => path === '/Sessions/Playing/Progress').body.IsPaused, true);
  const stop = page.waitForResponse((response) => response.url().endsWith('/Sessions/Playing/Stopped') && response.status() === 204);
  await page.getByRole('button', { name: /Zurück zum Film/ }).click();
  await stop;
  await page.getByRole('button', { name: 'Fortsetzen', exact: true }).waitFor();
  const stopped = fixture.requests.find(({ path }) => path === '/Sessions/Playing/Stopped');
  assert.ok(stopped.body.PositionTicks >= start.body.PositionTicks && stopped.body.PositionTicks < 80000000);
  if (method === 'Transcode') assert.ok(fixture.requests.some(({ path }) => path.startsWith('/Videos/island/hls1/main/')));
});
