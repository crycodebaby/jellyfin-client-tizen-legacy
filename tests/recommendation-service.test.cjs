'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { openRecommendationInbox } = require('../companion/recommendation-inbox.cjs');
const { setTimeout: delay } = require('node:timers/promises');
const { createRecommendationApi, createRecommendationServer } = require('../companion/recommendation-service.cjs');

const sender = 'a'.repeat(32);
const recipient = 'b'.repeat(32);
const outsider = 'c'.repeat(32);
const film = 'd'.repeat(32);
const profiles = [{ id: sender, name: 'Konto A', recipients: [recipient] },
  { id: recipient, name: 'Konto B', recipients: [] }];
const command = process.env.SMAIRYS_TEST_OPENSSL || 'openssl';
const opensslAvailable = spawnSync(command, ['version'], { windowsHide: true }).status === 0;

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise(resolve => server.close(resolve));
}

function sendTo(port, ca, suffix, token, body, origin = 'null', method = 'POST') {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const request = https.request({
      hostname: '127.0.0.1', port, path: '/api/recommendations/' + suffix, method, ca,
      headers: { Origin: origin, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data) }
    }, response => {
      let raw = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { raw += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body: raw && JSON.parse(raw) }));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.end(data);
  });
}

test('Filmvorschläge über vertrauensgeprüftes HTTPS mit echten HTTP-Anfragen an einen synthetischen Jellyfin-Server', {
  skip: !opensslAvailable && 'OpenSSL für temporäres Testzertifikat fehlt'
}, async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'smairys-recommendations-'));
  const key = path.join(root, 'test.key');
  const cert = path.join(root, 'test.pem');
  const database = path.join(root, 'inbox.sqlite');
  const connections = [];
  let inbox;
  t.after(async () => {
    for (const connection of connections.toReversed()) { await close(connection); }
    if (inbox) { inbox.close(); }
    for (const file of [key, cert, database]) { fs.rmSync(file, { force: true }); }
    fs.rmdirSync(root);
  });
  const certResult = spawnSync(command, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', key, '-out', cert, '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=IP:127.0.0.1'],
  { windowsHide: true, stdio: 'ignore' });
  assert.equal(certResult.status, 0);
  const tls = { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
  const configFile = path.join(root, 'test-service.json');
  const cli = path.resolve(__dirname, '../companion/recommendation-service.cjs');
  const fileConfig = { bind: '127.0.0.1', port: 8791, jellyfinUrl: 'http://127.0.0.1:8096',
    serverId: 'test-server', database, profiles, tls: { key, cert } };
  try {
    fs.writeFileSync(configFile, '\uFEFF' + JSON.stringify(fileConfig));
    const preflight = spawnSync(process.execPath, [cli, '--check-config', configFile], { windowsHide: true });
    assert.equal(preflight.status, 0);
    assert.equal(fs.existsSync(database), false);
    fs.writeFileSync(configFile, JSON.stringify({ ...fileConfig, bind: '127.0.0.999' }));
    const invalid = spawnSync(process.execPath, [cli, '--check-config', configFile], { windowsHide: true });
    assert.equal(invalid.status, 1);
  } finally { fs.rmSync(configFile, { force: true }); }

  let recipientCanSee = false;
  let senderCanSee = true;
  let upstreamFailure = false;
  let recipientDisabled = false;
  let publicName = 'Konto B neu';
  const extraFilms = new Set();
  const hiddenFromRecipient = new Set();
  const servedPaths = [];
  const upstream = http.createServer((request, response) => {
    const token = /Token="([^"]+)"/.exec(request.headers.authorization || '')?.[1];
    const user = ({ 'profile-a': sender, 'profile-b': recipient, 'profile-c': outsider })[token];
    servedPaths.push({ user, path: request.url });
    function json(status, body) {
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(body));
    }
    if (!user) { return json(401, {}); }
    if (upstreamFailure) { return json(503, {}); }
    if (request.url === '/Users/Me') { return json(200, { Id: user, Policy: { IsDisabled: user === recipient && recipientDisabled } }); }
    if (request.url === '/Users/Public') { return json(200, [{Id:recipient, Name:publicName},{Id:outsider,Name:'Nicht freigegeben'}]); }
    const metadata = id => ({ Id: id, Name: 'Beispielfilm', Type: 'Movie', ProductionYear: 2007, ImageTags: { Primary: 'demo' },
      Path: 'internal-path', UserData: { Played: true } });
    const canSee = id => (id === film || extraFilms.has(id)) &&
      (user !== recipient || (recipientCanSee && !hiddenFromRecipient.has(id))) && (user !== sender || senderCanSee);
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname === '/Items') {
      if (url.searchParams.get('UserId') !== user) { return json(403, {}); }
      const ids = [film, ...extraFilms];
      return json(200, { Items: ids.filter(canSee).map(metadata) });
    }
    const id = request.url.startsWith('/Users/' + user + '/Items/') && request.url.split('/').pop();
    return canSee(id) ? json(200, metadata(id)) : json(404, {});
  });
  connections.push(upstream);
  const upstreamPort = await listen(upstream);
  const day = 24 * 60 * 60 * 1000;
  let now = Date.now();
  inbox = openRecommendationInbox(database, { clock: () => now });
  const server = createRecommendationServer({ inbox, tls, profiles, serverId: 'test-server', jellyfinUrl: 'http://127.0.0.1:' + upstreamPort });
  connections.push(server);
  const port = await listen(server);
  const call = (route, user, body = {}, origin, method) => sendTo(port, tls.cert, route, user, body, origin, method);

  const contacts = await call('contacts', 'profile-a');
  const health = await new Promise((resolve, reject) => {
    https.get({ hostname: '127.0.0.1', port, path: '/api/recommendations/health', ca: tls.cert }, response => {
      let raw = '';
      response.setEncoding('utf8');
      response.on('data', chunk => { raw += chunk; });
      response.on('end', () => resolve([response.statusCode, JSON.parse(raw)]));
      response.on('error', reject);
    }).on('error', reject);
  });
  assert.deepEqual(health, [200, { service: 'smairys-recommendations', ok: true }]);
  assert.deepEqual(contacts.body, { contacts: [{ id: recipient, name: 'Konto B neu' }] });
  publicName = 'Konto B umbenannt';
  assert.deepEqual((await call('contacts', 'profile-a')).body, { contacts: [{ id: recipient, name: 'Konto B umbenannt' }] });
  assert.equal(contacts.headers['cache-control'], 'private, no-store');
  assert.equal(contacts.headers['access-control-allow-origin'], 'null');
  assert.equal((await call('inbox', 'invalid')).status, 401);
  assert.equal((await call('inbox', 'profile-c')).status, 403);
  assert.equal((await call('inbox', 'profile-a', { recipientId: recipient })).status, 400);
  assert.equal((await call('inbox', 'profile-a', {}, 'https://other.invalid')).status, 403);
  assert.equal((await call('inbox', 'profile-a', '', 'null', 'OPTIONS')).status, 204);
  assert.equal((await call('inbox', 'profile-a', ' '.repeat(2049))).status, 413);

  const proposal = { recipientId: recipient, filmId: film, operationId: 'test-action' };
  assert.equal((await call('send', 'profile-a', { ...proposal, senderId: outsider })).status, 400);
  assert.equal((await call('send', 'profile-a', { ...proposal, recipientId: outsider })).status, 404);
  assert.deepEqual((await call('send', 'profile-a', proposal)).body, { outcome: 'sent' });
  assert.deepEqual((await call('send', 'profile-a', proposal)).body, { outcome: 'sent' });
  assert.deepEqual((await call('inbox', 'profile-a')).body, { items: [], next: null });
  assert.deepEqual((await call('inbox', 'profile-b')).body, { items: [], next: null });
  assert.ok(servedPaths.some(entry => entry.user === recipient && entry.path === '/Users/' + recipient + '/Items/' + film));

  recipientCanSee = true;
  senderCanSee = false;
  assert.deepEqual((await call('send', 'profile-a', proposal)).body, { outcome: 'sent' });
  assert.equal((await call('send', 'profile-a', { ...proposal, operationId: 'without-access' })).status, 404);
  senderCanSee = true;
  const { items } = (await call('inbox', 'profile-b')).body;
  assert.equal(items.length, 1);
  const id = items[0].id;
  assert.deepEqual(items[0], { id, senderName: 'Konto A', recipientName: 'Konto B', acknowledged: false,
    film: { id: film, title: 'Beispielfilm', year: 2007, posterTag: 'demo' } });
  assert.equal((await call('acknowledge', 'profile-a', { id })).status, 404);
  assert.equal((await call('film', 'profile-a', { id })).status, 404);
  assert.equal((await call('film', 'profile-b', { id })).status, 200);
  assert.deepEqual((await call('acknowledge', 'profile-b', { id })).body, { ok: true });
  assert.equal((await call('inbox', 'profile-b')).body.items[0].acknowledged, true);
  assert.deepEqual((await call('inbox', 'profile-b', { unread: true })).body, { items: [], next: null });

  upstreamFailure = true;
  assert.equal((await call('inbox', 'profile-b')).status, 503);
  upstreamFailure = false;
  recipientCanSee = false;
  assert.equal((await call('film', 'profile-b', { id })).status, 404);
  assert.deepEqual((await call('inbox', 'profile-b')).body, { items: [], next: null });
  recipientDisabled = true;
  assert.equal((await call('inbox', 'profile-b')).status, 403);
  recipientDisabled = false;
  recipientCanSee = true;
  for (let i = 0; i < 27; i += 1) {
    if (i % 6 === 0) { now += day; }
    const candidate = (i + 1).toString(16).padStart(32, 'f');
    if (i !== 0) { extraFilms.add(candidate); }
    assert.equal(inbox.submit({ serverId: 'test-server', senderId: sender, recipientId: recipient, filmId: candidate, operationId: 'page-' + i }), 'sent');
  }
  const first = (await call('inbox', 'profile-b')).body;
  await call('acknowledge', 'profile-b', { id: first.items[1].id });
  const second = (await call('inbox', 'profile-b', { after: first.next })).body;
  assert.equal(first.next, first.items.at(-1).id);
  assert.equal(first.items.length, 24);
  assert.equal(second.next, null);
  assert.equal(second.items.length, 3);
  assert.equal(new Set([...first.items, ...second.items].map(record => record.id)).size, 27);
  assert.equal((await call('inbox', 'profile-a', { after: first.next })).status, 409);
  assert.equal((await call('inbox', 'profile-b', { after: 'invalid' })).status, 400);
  assert.equal((await call('offer', 'profile-b', { waiting: first.items[2].id })).status, 400);
  const lastFilm = second.items.at(-1).film.id;
  hiddenFromRecipient.add(lastFilm);
  const allowedCheckpoint = (await call('offer', 'profile-b')).body.checkpoint;
  assert.equal(allowedCheckpoint, second.items.at(-2).id);
  hiddenFromRecipient.delete(lastFilm);
  const initialOffer = (await call('offer', 'profile-b')).body;
  assert.equal(initialOffer.items[0].id, first.items[2].id);
  assert.equal(initialOffer.checkpoint, second.items.at(-1).id);
  assert.ok(inbox.listForRecipient('test-server', recipient, { unread: true }).length > 24);
  assert.deepEqual((await call('offer', 'profile-b', { after: initialOffer.checkpoint, waiting: initialOffer.items[0].id })).body, initialOffer);
  assert.deepEqual((await call('offer', 'profile-a', { after: initialOffer.checkpoint, waiting: initialOffer.items[0].id })).body.items, []);
  await call('acknowledge', 'profile-b', { id: initialOffer.items[0].id });
  assert.deepEqual((await call('offer', 'profile-b', { after: initialOffer.checkpoint })).body, { items: [], checkpoint: initialOffer.checkpoint });
  now += day;
  const attempts = [...extraFilms].slice(0, 7).map((filmId, index) => ({ recipientId: recipient, filmId, operationId: 'quota-' + index }));
  for (const attempt of attempts.slice(0, 6)) {
    assert.deepEqual((await call('send', 'profile-a', attempt)).body, { outcome: 'sent' });
  }
  const freshOffer = (await call('offer', 'profile-b', { after: initialOffer.checkpoint })).body;
  assert.equal(freshOffer.items[0].film.id, attempts[0].filmId);
  assert.equal(freshOffer.checkpoint, freshOffer.items[0].id);
  const pendingOffer = (await call('offer', 'profile-b', { followup: true, after: freshOffer.checkpoint })).body;
  assert.equal(pendingOffer.items[0].film.id, attempts[1].filmId);
  const limited = await call('send', 'profile-a', attempts[6]);
  assert.equal(limited.status, 200);
  assert.deepEqual(limited.body, { outcome: 'limited' });
  assert.deepEqual((await call('send', 'profile-a', attempts[0])).body, { outcome: 'sent' });
});

test('Großer Bestand ausgeblendeter Vorschläge blockiert bei langsamem Jellyfin keinen sichtbaren Film', { timeout: 10000 }, async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'smairys-slow-inbox-'));
  const database = path.join(directory, 'test.sqlite');
  let now = Date.now();
  const inbox = openRecommendationInbox(database, { clock: () => now });
  t.after(() => { inbox.close(); fs.rmSync(database); fs.rmdirSync(directory); });
  const day = 24 * 60 * 60 * 1000;
  for (let i = 0; i < 84; i++) {
    if (i % 6 === 0) { now += day; }
    assert.equal(inbox.submit({ serverId: 'slow-fixture', senderId: sender, recipientId: recipient,
      filmId: (i + 1).toString(16).padStart(32, '0'), operationId: 'slow-' + i }), 'sent');
  }
  now += day;
  assert.equal(inbox.submit({ serverId: 'slow-fixture', senderId: sender, recipientId: recipient, filmId: film, operationId: 'visible' }), 'sent');
  let batchCalls = 0;
  let detailCalls = 0;
  const metadata = id => ({ Id: id, Type: 'Movie', Name: id === film ? 'Sichtbarer Film' : 'Verborgener Testfilm' });
  const misleadingHit = '1'.padStart(32, '0');
  const handle = createRecommendationApi({ inbox, serverId: 'slow-fixture', profiles, jellyfinUrl: 'http://127.0.0.1:8096',
    async request(resource, options) {
      const url = new URL(resource);
      assert.match(options.headers.Authorization, /Token="test-recipient"/);
      if (url.pathname === '/Users/Me') { return Response.json({ Id: recipient }); }
      await delay(550, null, { signal: options.signal });
      if (url.pathname === '/Items') {
        batchCalls++;
        assert.equal(url.searchParams.get('UserId'), recipient);
        assert.equal(url.searchParams.get('Limit'), '500');
        assert.equal(url.searchParams.has('Ids'), false);
        return Response.json({ Items: [film, misleadingHit].map(metadata) });
      }
      detailCalls++;
      const id = url.pathname.split('/').pop();
      return id === film ? Response.json(metadata(id)) : Response.json({}, { status: 404 });
    },
  });
  const response = await handle('/inbox', {}, 'test-recipient');
  assert.deepEqual(response.items.map(item => item.film.title), ['Sichtbarer Film']);
  assert.equal(response.next, null);
  assert.equal(batchCalls, 1);
  assert.equal(detailCalls, 2);
});
