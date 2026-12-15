'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const test = require('node:test');
const vm = require('node:vm');
const { createProbe } = require('../scripts/playback-probe.cjs');

const token = 'a'.repeat(64);

test('the collector only records allowed timings from the configured TV', async t => {
  const records = [];
  const config = { bind: '127.0.0.1', port: 0, peer: '127.0.0.2', token };
  const server = createProbe(config, record => records.push(record));
  await new Promise(resolve => server.listen(0, config.bind, resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  config.port = server.address().port;

  const entry = { run: 'test7', phase: 'source', mode: 'auto', ms: 17, outcome: 'direct' };
  function post(data, bearer = token, localAddress = config.peer) {
    return new Promise((resolve, reject) => {
      const req = http.request({
        hostname: config.bind, port: config.port, path: '/measure', method: 'POST', localAddress,
        headers: { Origin: 'null', Authorization: 'Bearer ' + bearer }
      }, response => { response.resume(); response.on('end', () => resolve(response.statusCode)); });
      req.on('error', reject);
      req.end(JSON.stringify(data));
    });
  }
  assert.equal(await post(entry, 'b'.repeat(64)), 403);
  assert.equal(await post(entry, token, config.bind), 403);
  assert.equal(await post({ ...entry, title: 'Private title' }), 400);
  assert.equal(await post({ ...entry, run: 42 }), 400);
  assert.equal(await post(entry), 204);
  assert.equal(records.length, 1);
  const { at, ...record } = records[0];
  assert.ok(Number.isFinite(Date.parse(at)));
  assert.deepEqual(record, entry);
});

test('TV timings stay disabled by default and each phase is submitted once', () => {
  const source = fs.readFileSync(require.resolve('../playback-measurement.js'), 'utf8');
  const window = {};
  vm.runInNewContext(source, { window });
  assert.equal(window.SMAIRYS_MEASUREMENT.start(false), null);

  let time = 100;
  const sent = [];
  window.performance = { now: () => time };
  window.SMAIRYS_DEVICE_DEFAULTS = { playbackMeasurement: { url: 'http://192.0.2.1:8789', token } };
  window.SMAIRYS_HTTP = { request: options => sent.push(JSON.parse(options.body)) };
  vm.runInNewContext(source, { window });
  const run = window.SMAIRYS_MEASUREMENT.start(true);
  run.begin('clock');
  time += 250;
  run.end('clock', 'ok');
  run.end('clock', 'ok');
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0], { run: sent[0].run, phase: 'clock', mode: 'hls', ms: 250, outcome: 'ok' });
});
