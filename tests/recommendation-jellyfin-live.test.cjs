'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { openRecommendationInbox } = require('../companion/recommendation-inbox.cjs');
const { createRecommendationApi } = require('../companion/recommendation-service.cjs');
const { jellyfinAvailable, startJellyfinFixture } = require('./recommendation-jellyfin-fixture.cjs');

test('Filmvorschläge folgen echten Jellyfin-Bibliotheks- und Altersfreigaben und geben eine abspielbare Quelle frei', {
  skip: !jellyfinAvailable && 'Pfad zum Jellyfin- und FFmpeg-Testprogramm fehlt',
  timeout: 120000
}, async t => {
  let inbox;
  t.after(() => { if (inbox) { inbox.close(); } });
  const { origin, sandbox, movie, profiles, senderToken, recipientToken, clientHeader, api, setAccess, lower } = await startJellyfinFixture(t);
  const [sender, recipient] = profiles;
  const ids = [movie.Id, ...Array.from({ length: 8 }, (_, index) => (index + 1).toString(16).padStart(32, '0'))];
  async function visibleInBatch() {
    const query = new URLSearchParams({ UserId: recipient.id, Recursive: 'true',
      IncludeItemTypes: 'Movie', EnableImages: 'false', EnableUserData: 'false', EnableTotalRecordCount: 'false' });
    return (await api('/Items?' + query, { token: recipientToken })).Items.map(item => lower(item.Id));
  }
  await setAccess(false);
  assert.deepEqual(await visibleInBatch(), []);
  const dbPath = path.join(sandbox, 'recommendations.sqlite');
  let now = Date.now();
  const clock = () => now;
  const makeApi = () => createRecommendationApi({ inbox, serverId: 'live-fixture', jellyfinUrl: origin, profiles });
  inbox = openRecommendationInbox(dbPath, { clock });
  let handle = makeApi();
  assert.deepEqual(await handle('/send', { recipientId: recipient.id, filmId: movie.Id, operationId: 'real-rights-check' }, senderToken), { outcome: 'sent' });
  for (let index = 0; index < 25; index++) {
    if (index % 6 === 0) { now += 24 * 60 * 60 * 1000; }
    assert.equal(inbox.submit({ serverId: 'live-fixture', senderId: lower(sender.id), recipientId: lower(recipient.id),
      filmId: (index + 1).toString(16).padStart(32, '0'), operationId: 'removed-' + index }), 'sent');
  }
  assert.deepEqual(await handle('/inbox', {}, recipientToken), { items: [], next: null });
  await setAccess(true);
  inbox.close();
  inbox = null;
  inbox = openRecommendationInbox(dbPath, { clock });
  handle = makeApi();
  const authorized = (await handle('/inbox', {}, recipientToken)).items;
  assert.equal(authorized.length, 1);
  const [accessible] = authorized;
  assert.ok(accessible, 'Bibliotheksfreigabe macht den gespeicherten Vorschlag sichtbar');
  assert.equal(accessible.film.id, lower(movie.Id));
  await assert.rejects(() => handle('/film', { id: accessible.id }, senderToken), { status: 404 });
  await assert.rejects(() => handle('/acknowledge', { id: accessible.id }, senderToken), { status: 404 });
  assert.equal((await handle('/film', { id: accessible.id }, recipientToken)).film.id, lower(movie.Id));
  const movieDetails = await api('/Users/' + sender.id + '/Items/' + movie.Id, { token: senderToken });
  assert.equal(movieDetails.OfficialRating, 'R');
  assert.deepEqual(await visibleInBatch(), [lower(movie.Id)]);
  await setAccess(true, 5);
  assert.deepEqual(await visibleInBatch(), []);
  assert.deepEqual(await handle('/inbox', { unread: true }, recipientToken), { items: [], next: null });
  await assert.rejects(() => handle('/film', { id: accessible.id }, recipientToken), { status: 404 });
  await setAccess(true);
  assert.equal((await handle('/film', { id: accessible.id }, recipientToken)).film.id, lower(movie.Id));
  const stream = await fetch(origin + '/Videos/' + movie.Id + '/stream.mp4?static=true', {
    headers: { Authorization: clientHeader + ', Token="' + recipientToken + '"', Range: 'bytes=0-63' }
  });
  assert.equal(stream.status, 206);
  assert.ok((await stream.arrayBuffer()).byteLength > 0);
  await setAccess(false);
  await assert.rejects(() => handle('/film', { id: accessible.id }, recipientToken), { status: 404 });
  assert.deepEqual(await handle('/inbox', {}, recipientToken), { items: [], next: null });
});
