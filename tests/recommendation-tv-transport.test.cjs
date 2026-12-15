'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../recommendations-tv.js'), 'utf8');
const film = { id: 'a'.repeat(32), title: 'Testfilm' };
const item = { id: 'cccccccc-dddd-eeee-ffff-000000000000', senderName: 'Konto A', film, acknowledged: false };
const mediaServer = 'http://jellyfin.example.invalid:8096';
const config = { url: 'https://recommendations.example.invalid', mediaServer };
const alice = { userId: 'account-a', token: 'token-a' };
const bob = { userId: 'account-b', token: 'token-b' };

function harness({ setting = config, storage = new Map() } = {}) {
  const queue = new Map();
  const requests = [];
  const deliveries = [];
  let visible = true;
  const window = {
    localStorage: { getItem(key) { return storage.get(key); }, setItem(key, value) { storage.set(key, value); } },
    setTimeout(callback, delay) { const id = Symbol(delay); queue.set(id, { callback, delay }); return id; },
    clearTimeout(id) { queue.delete(id); }
  };
  vm.runInNewContext(source, { window });
  const api = window.SMAIRYS_RECOMMENDATIONS.create({
    config: setting,
    transport: { request(options, callback) {
      const request = { options, callback, aborted: false, abort() { this.aborted = true; } };
      requests.push(request);
      return request;
    } },
    visible: () => visible, canPoll: () => true,
    onInbox(items, error) { deliveries.push({ items: JSON.parse(JSON.stringify(items)), error }); }
  });
  return {
    api, deliveries, requests, offerQueue: window.SMAIRYS_RECOMMENDATIONS.createOfferQueue(), delays: () => [...queue.values()].map(timer => timer.delay),
    tick() {
      const [id, timer] = queue.entries().next().value;
      queue.delete(id);
      timer.callback();
    },
    show(value) { visible = value; api.visibility(); }
  };
}

test('TV-Transport schickt Sitzungsdaten nur an den zugehörigen konfigurierten HTTPS-Dienst', () => {
  const wrongServer = harness();
  assert.equal(wrongServer.api.setSession(alice, 'http://new.example.invalid'), false);
  assert.deepEqual(wrongServer.requests, []);
  const insecure = harness({ setting: { ...config, url: 'http://recommendations.example.invalid' } });
  assert.equal(insecure.api.setSession(alice, mediaServer), false);
  assert.deepEqual(insecure.requests, []);
  const actual = harness();
  assert.equal(actual.api.setSession(alice, mediaServer), true);
  actual.tick();
  assert.equal(actual.requests[0].options.url, config.url + '/api/recommendations/offer');
  assert.equal(actual.requests[0].options.headers.Authorization, 'Bearer token-a');
  assert.equal(actual.requests[0].options.body, '{}');
});

test('Verspätete Antworten nach Profilwechsel und Standby bleiben ohne Anzeige', () => {
  const tv = harness();
  tv.api.setSession(alice, mediaServer);
  tv.tick();
  const first = tv.requests[0];
  tv.api.setSession(bob, mediaServer);
  assert.equal(first.aborted, true);
  first.callback(null, { items: [item] });
  assert.equal(tv.deliveries.at(-1).items.length, 0);
  tv.tick();
  const sleeping = tv.requests[1];
  assert.equal(sleeping.options.headers.Authorization, 'Bearer token-b');
  tv.show(false);
  assert.equal(sleeping.aborted, true);
  sleeping.callback(null, { items: [item] });
  assert.equal(tv.deliveries.at(-1).items.length, 0);
  assert.deepEqual(tv.delays(), []);
  tv.show(true);
  assert.deepEqual(tv.delays(), [0]);
  tv.tick();
  tv.requests[2].callback(null, { items: [item] });
  assert.equal(tv.deliveries.at(-1).items.length, 1);
});

test('Kurzzeitiger Netzausfall lässt den zuletzt autorisierten Vorschlag stehen, Zugriffsentzug blendet ihn aus', () => {
  const tv = harness();
  tv.api.setSession(alice, mediaServer);
  tv.tick();
  tv.requests[0].callback(null, { items: [{ ...item }], hasMore: true });
  tv.tick();
  tv.requests[1].callback({ type: 'timeout' });
  assert.equal(tv.deliveries.at(-1).items.length, 1);
  assert.equal(tv.deliveries.at(-1).error.type, 'timeout');
  tv.tick();
  tv.requests[2].callback({ type: 'http', status: 403 });
  assert.equal(tv.deliveries.at(-1).items.length, 0);
  assert.equal(tv.deliveries.at(-1).error.status, 403);
});

test('Offline quittierter Vorschlag wird auch nach dem Neustart beim richtigen Profil abgeglichen', () => {
  const storage = new Map();
  const firstRun = harness({ storage });
  firstRun.api.setSession(alice, mediaServer);
  firstRun.api.acknowledge(item.id);
  firstRun.requests[0].callback({ type: 'network' });
  firstRun.api.page('cccccccc-dddd-eeee-ffff-000000000001', (error, items) => {
    assert.equal(error, null);
    assert.equal(items[0].acknowledged, true);
  });
  firstRun.requests[1].callback(null, { items: [{ ...item }] });
  const nextRun = harness({ storage });
  nextRun.api.setSession(bob, mediaServer);
  nextRun.tick();
  nextRun.requests[0].callback(null, { items: [] });
  assert.equal(nextRun.requests.length, 1);
  nextRun.api.setSession(alice, mediaServer);
  nextRun.tick();
  nextRun.requests[1].callback(null, { items: [{ ...item }] });
  assert.equal(nextRun.deliveries.at(-1).items[0].acknowledged, true);
  assert.equal(nextRun.requests[2].options.url, config.url + '/api/recommendations/acknowledge');
  assert.equal(nextRun.requests[2].options.headers.Authorization, 'Bearer token-a');
  nextRun.requests[2].callback(null, { ok: true });
  assert.ok([...storage.values()].every(value => value === '[]'));
});

test('Weitere neue Vorschläge können im selben App-Besuch erscheinen, ein alter Stapel öffnet sich nur einmal', () => {
  const queue = harness().offerQueue;
  const second = { ...item, id: 'cccccccc-dddd-eeee-ffff-000000000001' };
  const later = { ...item, id: 'cccccccc-dddd-eeee-ffff-000000000002' };
  assert.equal(queue.consider([item, second]), true);
  assert.equal(queue.get([item, second]).id, item.id);
  queue.dismiss(item.id);
  assert.equal(queue.consider([item, second]), false);
  assert.equal(queue.consider([second, later]), true);
  assert.equal(queue.get([second, later]).id, later.id);
  assert.equal(queue.consider([second, { ...later, acknowledged: true }]), false);
  queue.reset();
  assert.equal(queue.consider([second]), true);
  assert.equal(queue.get([second]).id, second.id);
});

test('Unbestätigte Sendungen bleiben pro Film und Profil getrennt und überstehen den Neustart', () => {
  const storage = new Map();
  const one = 'a'.repeat(32);
  const two = 'b'.repeat(32);
  const recipient = { id: 'c'.repeat(32), name: 'Konto C' };
  const first = harness({ storage });
  first.api.setSession(alice, mediaServer);
  first.api.rememberDraft(one, recipient, 'operation-a');
  first.api.rememberDraft(two, recipient, 'operation-b');
  const restarted = harness({ storage });
  restarted.api.setSession(bob, mediaServer);
  assert.equal(restarted.api.draftFor(one), undefined);
  restarted.api.setSession(alice, mediaServer);
  assert.equal(restarted.api.draftFor(one).operation, 'operation-a');
  assert.equal(restarted.api.draftFor(two).operation, 'operation-b');
  restarted.api.rememberDraft(one, null);
  assert.equal(restarted.api.draftFor(one), undefined);
  assert.equal(restarted.api.draftFor(two).selected.id, recipient.id);
  assert.ok([...storage.values()].every(value => !value.includes(alice.token) && !value.includes(bob.token)));
});

test('Automatisches Angebot hält die Auswahl bis zur Anzeige und überspringt danach den Altstapel', () => {
  const tv = harness();
  const checkpoint = 'cccccccc-dddd-eeee-ffff-000000000025';
  tv.api.setSession(alice, mediaServer);
  tv.tick();
  tv.requests[0].callback(null, { items: [item], checkpoint });
  tv.tick();
  assert.deepEqual(JSON.parse(tv.requests[1].options.body), { followup: true, after: checkpoint, waiting: item.id });
  tv.api.consumeOffer(item.id);
  tv.requests[1].callback(null, { items: [item], checkpoint });
  tv.tick();
  assert.deepEqual(JSON.parse(tv.requests[2].options.body), { followup: true, after: checkpoint });
  tv.requests[2].callback(null, { items: [], checkpoint });
  assert.deepEqual(tv.deliveries.at(-1).items, []);
  tv.show(false);
  tv.show(true);
  tv.tick();
  assert.deepEqual(JSON.parse(tv.requests[3].options.body), { followup: true, after: checkpoint });
});
