'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const net = require('node:net');
const { root } = require('./runtime-files.cjs');

function readConfig(file) {
  const config = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  const privateIp = /^(?:10\.|172\.(?:1[6-9]|2\d|3[01])\.|192\.168\.)/;
  if (![config.bind, config.peer].every(ip => net.isIPv4(ip) && privateIp.test(ip)) ||
      config.bind === config.peer || !Number.isInteger(config.port) || config.port < 1024 || config.port > 65535 ||
      !/^[a-f0-9]{64}$/.test(config.token)) throw new Error('Ungültige private Messkonfiguration.');
  return config;
}

function measuredDefaults(source, file) {
  const {bind, port, token} = readConfig(file);
  return source + '\nwindow.SMAIRYS_DEVICE_DEFAULTS.playbackMeasurement = ' +
    JSON.stringify({url: `http://${bind}:${port}`, token}) + ';\n';
}

function createProbe(config, record) {
  let count = 0;
  const phases = ['details', 'source', 'start', 'clock', 'buffer', 'seek'];
  const outcomes = ['ok', 'cached', 'direct', 'hls', 'timeout', 'network', 'unauthorized', 'parse', 'unavailable', 'http', 'abort'];
  return http.createServer({requestTimeout:5000, headersTimeout:5000}, (req, res) => {
    const finish = code => { res.writeHead(code, {'Cache-Control':'no-store'}); res.end(); };
    if (req.headers.host !== `${config.bind}:${config.port}`) return finish(403);
    const peer = req.socket.remoteAddress;
    if (req.method === 'GET' && req.url === '/health' && peer === config.bind) return finish(204);
    if (peer !== config.peer || req.url !== '/measure' || (req.headers.origin && req.headers.origin !== 'null')) return finish(403);
    if (req.headers.origin === 'null') {
      res.setHeader('Access-Control-Allow-Origin', 'null');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Methods', 'POST');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      return finish(204);
    }
    const token = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
    if (req.method !== 'POST' || !token ||
        !crypto.timingSafeEqual(Buffer.from(token[1]), Buffer.from(config.token))) return finish(403);
    if (count >= 240) return finish(429);
    let body = '', tooLarge = false;
    req.on('data', chunk => {
      if (body.length + chunk.length > 512) tooLarge = true;
      if (!tooLarge) body += chunk;
    });
    req.on('end', () => {
      if (tooLarge) return finish(413);
      let data;
      try { data = JSON.parse(body); } catch { return finish(400); }
      if (!data || Object.keys(data).length !== 5 || typeof data.run !== 'string' || !/^[a-z0-9]{2,32}$/.test(data.run) ||
          !['hls','auto'].includes(data.mode) || !phases.includes(data.phase) ||
          !outcomes.includes(data.outcome) || !Number.isInteger(data.ms) || data.ms < 0 || data.ms > 600000) return finish(400);
      if (count >= 240) return finish(429);
      count += 1;
      try { record({ at: new Date().toISOString(), run:data.run, mode:data.mode, phase:data.phase, ms:data.ms, outcome:data.outcome }); }
      catch { return finish(503); }
      return finish(204);
    });
  });
}

if (require.main === module) {
  const config = readConfig(process.argv[2]);
  const dir = path.join(root, '.build');
  fs.mkdirSync(dir, {recursive:true});
  const log = path.join(dir, 'playback-measurements.jsonl');
  const server = createProbe(config, entry => fs.appendFileSync(log, JSON.stringify(entry) + '\n', {mode:0o600}));
  server.listen(config.port, config.bind, () => console.log('Privater TV-Messempfänger aktiv.'));
}

module.exports = {createProbe, measuredDefaults};
