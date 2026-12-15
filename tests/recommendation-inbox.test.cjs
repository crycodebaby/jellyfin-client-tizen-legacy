'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { openRecommendationInbox } = require('../companion/recommendation-inbox.cjs');

const proposal = { serverId: 'server-a', senderId: 'account-a', recipientId: 'account-b', filmId: 'film-a', operationId: 'action-a' };
const day = 24 * 60 * 60 * 1000;

function fixture(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'smairys-inbox-'));
  const file = path.join(directory, 'inbox.sqlite');
  let time = Date.UTC(2026, 11, 1);
  const handles = new Set();
  function open() {
    const inbox = openRecommendationInbox(file, { clock: () => time });
    handles.add(inbox);
    return inbox;
  }
  function close(inbox) {
    inbox.close();
    handles.delete(inbox);
  }
  t.after(() => {
    handles.forEach(close);
    fs.rmSync(file, { force: true });
    fs.rmdirSync(directory);
  });
  return { open, close, advance: delta => { time += delta; }, now: () => time };
}

test('Filmvorschlag bleibt nach Dienstneustart beim richtigen Profil auf dem richtigen Server', t => {
  const fixtureDb = fixture(t);
  const firstProcess = fixtureDb.open();
  assert.equal(firstProcess.submit(proposal), 'sent');
  fixtureDb.close(firstProcess);

  const nextProcess = fixtureDb.open();
  const [record] = nextProcess.listForRecipient('server-a', 'account-b');
  assert.equal(record.filmId, 'film-a');
  assert.equal(record.acknowledgedAt, null);
  assert.deepEqual(nextProcess.listForRecipient('server-b', 'account-b'), []);
  assert.deepEqual(nextProcess.listForRecipient('server-a', 'account-a'), []);
  assert.deepEqual(nextProcess.listForRecipient('server-a', 'account-b'), [record]);
});

test('Wiederholung und Doppel-OK bleiben auch über getrennte Verbindungen dedupliziert', t => {
  const fixtureDb = fixture(t);
  const tvA = fixtureDb.open();
  const tvB = fixtureDb.open();
  const duplicate = { ...proposal, operationId: 'action-b' };
  assert.equal(tvA.submit(proposal), 'sent');
  assert.equal(tvB.submit(proposal), 'sent');
  assert.equal(tvB.submit({ ...proposal, recipientId: 'account-c' }), 'conflict');
  assert.equal(tvB.submit(duplicate), 'already-suggested');
  assert.equal(tvA.submit({ ...duplicate, filmId: 'film-b' }), 'conflict');
  const [record] = tvA.listForRecipient('server-a', 'account-b');
  assert.equal(tvB.acknowledge('server-a', 'account-b', record.id), true);
  assert.equal(tvA.submit({ ...duplicate, operationId: 'action-after-read' }), 'already-suggested');
  fixtureDb.advance(2 * 60 * 60 * 1000);
  assert.equal(tvA.submit(duplicate), 'already-suggested');
  assert.equal(tvB.listForRecipient('server-a', 'account-b').length, 1);
});

test('Quittierung ist auf den Empfänger begrenzt und bleibt beim zweiten Fernseher stabil', t => {
  const fixtureDb = fixture(t);
  const tvA = fixtureDb.open();
  const tvB = fixtureDb.open();
  tvA.submit(proposal);
  const [record] = tvA.listForRecipient('server-a', 'account-b');
  assert.equal(tvB.acknowledge('server-b', 'account-b', record.id), false);
  assert.equal(tvB.acknowledge('server-a', 'account-a', record.id), false);
  assert.equal(tvA.acknowledge('server-a', 'account-b', record.id), true);
  const at = fixtureDb.now();
  fixtureDb.advance(2000);
  assert.equal(tvB.acknowledge('server-a', 'account-b', record.id), true);
  assert.equal(tvB.listForRecipient('server-a', 'account-b')[0].acknowledgedAt, at);
});

test('Ablauf blendet Einträge aus; die kurze Wiederholfrist schützt vor neuen Dubletten', t => {
  const fixtureDb = fixture(t);
  const inbox = fixtureDb.open();
  assert.throws(() => inbox.submit({ ...proposal, recipientId: proposal.senderId }), TypeError);
  assert.throws(() => inbox.listForRecipient('server-a', '../invalid'), TypeError);
  inbox.submit(proposal);
  const [record] = inbox.listForRecipient('server-a', 'account-b');
  fixtureDb.advance(30 * day);
  assert.deepEqual(inbox.listForRecipient('server-a', 'account-b'), []);
  assert.equal(inbox.acknowledge('server-a', 'account-b', record.id), false);
  assert.equal(inbox.purgeExpired(), 0);
  assert.equal(inbox.submit(proposal), 'sent');
  assert.deepEqual(inbox.listForRecipient('server-a', 'account-b'), []);
  fixtureDb.advance(day);
  assert.equal(inbox.purgeExpired(), 1);
  assert.equal(inbox.purgeExpired(), 0);
});

test('Versandlimits hängen vom letzten Tag und nicht vom Lesestatus oder Archivumfang ab', t => {
  const history = fixture(t);
  const firstDevice = history.open();
  const secondDevice = history.open();
  const suggestions = (prefix, senderId, count) => Array.from({ length: count }, (_, index) => ({
    ...proposal, senderId, filmId: prefix + '-film-' + index, operationId: prefix + '-send-' + index
  }));
  for (let date = 0; date < 20; date++) {
    suggestions('a-' + date, 'account-a', 6).forEach(entry => assert.equal(firstDevice.submit(entry), 'sent'));
    suggestions('c-' + date, 'account-c', 6).forEach(entry => assert.equal(secondDevice.submit(entry), 'sent'));
    history.advance(day);
  }
  const archived = firstDevice.listForRecipient(proposal.serverId, proposal.recipientId);
  assert.equal(archived.length, 240);
  archived.forEach(entry => firstDevice.acknowledge(proposal.serverId, proposal.recipientId, entry.id));
  const fresh = suggestions('fresh', 'account-a', 7);
  fresh.slice(0, 6).forEach(entry => assert.equal(firstDevice.submit(entry), 'sent'));
  assert.equal(secondDevice.submit(fresh[6]), 'busy');
  suggestions('peer', 'account-c', 6).forEach(entry => assert.equal(secondDevice.submit(entry), 'sent'));
  const waiting = suggestions('waiting', 'account-d', 1)[0];
  assert.equal(firstDevice.submit(waiting), 'busy');
  const opened = firstDevice.listForRecipient(proposal.serverId, proposal.recipientId, { unread: true });
  assert.equal(opened.length, 12);
  opened.forEach(entry => secondDevice.acknowledge(proposal.serverId, proposal.recipientId, entry.id));
  assert.equal(firstDevice.submit(waiting), 'busy');
  assert.equal(secondDevice.submit(fresh[0]), 'sent');
  history.advance(day);
  assert.equal(firstDevice.submit(waiting), 'sent');
  assert.equal(secondDevice.listForRecipient(proposal.serverId, proposal.recipientId).length, 253);
});
