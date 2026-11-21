'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { appId, createUpdater, replaceJson, tvIdentity } = require('../updater/service.cjs');

const token = 'c'.repeat(64);

async function fixture(t, hooks = {}, deviceOptions = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-updater-test-'));
  const config = { directory, cli: process.execPath, devices: [
    { id: 'test-tv', address: '127.0.0.1', token, tvIdentity: 'screen', duid: 'test', signingDirectory: directory, ...deviceOptions }
  ] };
  const approvals = path.join(directory, 'release.json');
  const payload = Buffer.from('simulated package');
  const sha256 = createHash('sha256').update(payload).digest('hex');
  fs.mkdirSync(path.join(directory, 'packages'));
  const packagePath = path.join(directory, 'packages', sha256 + '.wgt');
  fs.writeFileSync(packagePath, payload);
  replaceJson(approvals, { version: '0.1.48', appId, sha256 });
  const calls = [];
  const server = createUpdater(config, {
    identity: async () => 'screen',
    certificate: async () => true,
    install: async file => { calls.push(fs.readFileSync(file)); },
    ...hooks
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  });

  async function request(action, current = '0.1.47', extra = {}, headers = {}) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/v1/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Smairys-TV': 'test-tv',
        Authorization: 'Bearer ' + token, Origin: 'null', ...headers },
      body: JSON.stringify({ current, target: '0.1.48', ...extra })
    });
    return { code: response.status, ...await response.json() };
  }

  async function wait(state, current) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const response = await request('check', current);
      if (response.job?.state === state) return response.job;
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    assert.fail('Job did not reach ' + state);
  }
  return { request, wait, calls, directory, payload, packagePath, approvals };
}

test('Release erfordert Authentisierung und lehnt fremde Herkunft und veraltete Auswahl ab', async t => {
  const f = await fixture(t);
  assert.equal((await f.request('check')).available, '0.1.48');
  const seen = JSON.parse(fs.readFileSync(path.join(f.directory, 'presence', 'test-tv.json'), 'utf8'));
  assert.deepEqual(Object.keys(seen).sort(), ['current', 'seen']);
  assert.equal(seen.current, '0.1.47');
  assert.equal(typeof seen.seen, 'number');
  assert.equal((await f.request('check', '0.1.100')).available, '');
  assert.equal((await f.request('install', undefined, {}, { Authorization: 'Bearer ' + 'f'.repeat(64) })).code, 401);
  assert.equal((await f.request('install', undefined, {}, { Origin: 'https://example.test' })).code, 403);
  assert.equal((await f.request('install', undefined, { target: '0.1.49' })).code, 409);
  assert.equal(f.calls.length, 0);
});

test('Doppeltes OK führt zu genau einer Installation; erst die neue App bestätigt den Start', async t => {
  const f = await fixture(t);
  const replies = await Promise.all([f.request('install'), f.request('install')]);
  assert.ok(replies.every(reply => reply.code === 202));
  await f.wait('starting');
  assert.deepEqual(f.calls, [f.payload]);
  const old = await f.request('check');
  assert.equal(old.job.state, 'starting');
  const next = await f.request('check', '0.1.48');
  assert.equal(next.job.state, 'done');
  assert.equal(next.available, '');
  assert.equal((await f.request('install', '0.1.48')).code, 409);
});

test('Verbindungsfehler, falscher TV, fehlendes Zertifikat und veränderte Pakete stoppen den Installer', async t => {
  for (const [reason, hooks] of [
    ['offline', { identity: async () => { throw new Error('offline'); } }],
    ['wrong-device', { identity: async () => 'wrong-screen' }],
    ['certificate', { certificate: async () => false }],
    ['package', {}]
  ]) {
    await t.test(reason, async sub => {
      const f = await fixture(sub, hooks);
      if (reason === 'package') fs.writeFileSync(f.packagePath, 'changed');
      assert.equal((await f.request('install')).code, 202);
      assert.equal((await f.wait('failed')).reason, reason);
      assert.equal(f.calls.length, 0);
    });
  }
});

test('Während der Vorprüfung abgelaufene oder zurückgezogene Freigaben werden nie installiert', async t => {
  for (const withdraw of [true, false]) {
    await t.test(withdraw ? 'zurückgezogen' : 'abgelaufen', async sub => {
      let time = 100000;
      let resolveIdentity;
      const identity = new Promise(resolve => { resolveIdentity = resolve; });
      const f = await fixture(sub, { now: () => time, identity: () => identity });
      await f.request('install');
      if (withdraw) fs.unlinkSync(f.approvals);
      else time += 20000;
      resolveIdentity('screen');
      assert.equal((await f.wait('failed')).reason, 'expired');
      assert.equal(f.calls.length, 0);
    });
  }
});

test('Nach Dienstneustart startet der Installer keinen unbekannten alten Auftrag erneut', async t => {
  let time = 100000;
  const f = await fixture(t, { now: () => time });
  const record = path.join(f.directory, 'jobs', 'test-tv.json');
  replaceJson(record, { state: 'checking', version: '0.1.48', changed: time, reason: '' });
  assert.equal((await f.wait('failed')).reason, 'expired');
  replaceJson(record, { state: 'installing', version: '0.1.48', changed: time, reason: '' });
  assert.equal((await f.request('install')).job.state, 'recovering');
  time += 301000;
  assert.equal((await f.wait('failed')).reason, 'unconfirmed');
  assert.equal((await f.request('check', '0.1.48')).job.state, 'done');
  assert.equal(f.calls.length, 0);
});

test('SDB identifiziert alte TVs anhand ihrer Gerätekennung und lehnt unvollständige Antworten ab', async t => {
  const device = { address: '127.0.0.1', identityMode: 'sdb' };
  assert.equal(await tvIdentity(device, 'cli', async (cli, args, options) => {
    assert.equal(cli, 'cli');
    assert.deepEqual(args, ['tv', '127.0.0.1', '--json']);
    assert.equal(options.windowsHide, true);
    assert.equal(options.timeout, 8000);
    return { stdout: JSON.stringify({ ok: true, duid: 'test' }) };
  }), 'test');
  for (const reply of [{ ok: false, duid: 'test' }, { ok: true }, {}]) {
    await assert.rejects(tvIdentity(device, 'cli', async () => ({ stdout: JSON.stringify(reply) })));
  }
  const f = await fixture(t, { identity: async () => 'test' }, { identityMode: 'sdb', tvIdentity: undefined });
  await f.request('install');
  await f.wait('starting');
  assert.equal(f.calls.length, 1);
  const wrong = await fixture(t, { identity: async () => 'different-tv' }, { identityMode: 'sdb', tvIdentity: undefined });
  await wrong.request('install');
  assert.equal((await wrong.wait('failed')).reason, 'wrong-device');
  assert.equal(wrong.calls.length, 0);
});

test('Unklarer CLI-Abbruch sperrt Wiederholung bis zum Ende des Wiederherstellungsfensters', async t => {
  let time = 100000;
  const f = await fixture(t, { now: () => time, install: async () => { throw new Error('timeout'); } });
  await f.request('install');
  await f.wait('recovering');
  assert.equal((await f.request('install')).job.state, 'recovering');
  time += 301000;
  assert.equal((await f.wait('failed')).reason, 'unconfirmed');
});
