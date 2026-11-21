'use strict';

const { createHash, timingSafeEqual } = require('node:crypto');
const { execFile } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const { isIPv4 } = require('node:net');
const path = require('node:path');
const { promisify } = require('node:util');

const run = promisify(execFile);
const appId = 'SmairysMed.Mediathek';
const versionPattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
const tokenPattern = /^[a-f0-9]{64}$/;
const idPattern = /^[a-z0-9-]{1,32}$/;
const approvalMs = 15000;
const startupMs = 90000;
const interruptedMs = 300000;

function compareVersions(a, b) {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

function privateIp(ip) {
  return isIPv4(ip) && /^(127\.|10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)/.test(ip);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function replaceJson(file, value) {
  const temporary = file + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(value), { mode: 0o600, flush: true });
  fs.renameSync(temporary, file);
}

async function tvIdentity(device, cli, execute = run) {
  if (device.identityMode === 'sdb') {
    const { stdout } = await execute(cli, ['tv', device.address, '--json'], {
      timeout: 8000, windowsHide: true, maxBuffer: 256 * 1024
    });
    const result = JSON.parse(stdout);
    if (result.ok !== true || typeof result.duid !== 'string' || !result.duid) {
      throw new Error('TV identity unavailable');
    }
    return result.duid;
  }
  const result = await fetch('http://' + device.address + ':8001/api/v2/', {
    redirect: 'error', signal: AbortSignal.timeout(4000)
  });
  if (!result.ok) throw new Error('TV unavailable');
  const info = (await result.json()).device;
  return info && info.id;
}

async function readBody(request) {
  const data = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 2048) throw new Error('Request too large');
    data.push(chunk);
  }
  return JSON.parse(Buffer.concat(data).toString('utf8'));
}

function createUpdater(config, hooks = {}) {
  const { directory, cli, devices } = config;
  if (!path.isAbsolute(directory) || !path.isAbsolute(cli) || !Array.isArray(devices) || !devices.length) {
    throw new Error('Invalid updater configuration');
  }
  const registry = new Map();
  const tokens = new Set();
  for (const device of devices) {
    if (!idPattern.test(device.id) || !tokenPattern.test(device.token) || !privateIp(device.address) ||
        !path.isAbsolute(device.signingDirectory) ||
        ![undefined, 'http', 'sdb'].includes(device.identityMode) ||
        (device.identityMode !== 'sdb' && (typeof device.tvIdentity !== 'string' || !device.tvIdentity)) ||
        typeof device.duid !== 'string' || !device.duid ||
        registry.has(device.id) || tokens.has(device.token) ||
        [...registry.values()].some(entry => entry.address === device.address || entry.duid === device.duid ||
          (device.tvIdentity && entry.tvIdentity === device.tvIdentity))) {
      throw new Error('Invalid or duplicate TV pairing');
    }
    registry.set(device.id, { ...device, secret: Buffer.from(device.token, 'hex') });
    tokens.add(device.token);
  }

  const stateDirectory = path.join(directory, 'jobs');
  const presenceDirectory = path.join(directory, 'presence');
  fs.mkdirSync(stateDirectory, { recursive: true });
  fs.mkdirSync(presenceDirectory, { recursive: true });
  const jobPath = id => path.join(stateDirectory, id + '.json');
  const now = hooks.now || Date.now;
  const identity = hooks.identity || (device => tvIdentity(device, cli));
  const certificate = hooks.certificate || (async device => {
    const { stdout } = await run(cli, ['cert', '--data-dir', device.signingDirectory, '--json'], {
      timeout: 4000, windowsHide: true, maxBuffer: 256 * 1024
    });
    const result = JSON.parse(stdout);
    return result.ok === true && result.profiles.some(profile =>
      profile.level === (device.partner ? 'Partner' : 'Public') && profile.usable === true &&
      profile.duids.includes(device.duid));
  });
  const install = hooks.install || (async (file, device) => {
    const args = ['install', file, '--tv', device.address, '--data-dir', device.signingDirectory,
      '--local-ip', config.bind, '--launch', '--no-browser', '--login-timeout', '5'];
    if (device.partner) args.push('--partner');
    if (device.allowDeveloperWarning === true) args.push('--yes');
    await run(cli, args, { timeout: 240000, windowsHide: true, maxBuffer: 1024 * 1024 });
  });
  let active = null;

  function release() {
    try {
      const entry = readJson(path.join(directory, 'release.json'));
      if (entry.appId === appId && versionPattern.test(entry.version) && tokenPattern.test(entry.sha256) &&
          (entry.devices === undefined || (Array.isArray(entry.devices) && entry.devices.length &&
            entry.devices.every(id => registry.has(id))))) return entry;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    return null;
  }

  function getJob(id) {
    try { return readJson(jobPath(id)); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    return null;
  }

  function setJob(id, job, state, reason) {
    const next = { version: job.version, state, changed: now(), reason: reason || '' };
    replaceJson(jobPath(id), next);
    return next;
  }

  function reconcile(id, current) {
    const job = getJob(id);
    if (!job || compareVersions(current, job.version) > 0) return null;
    if (current === job.version && (job.state === 'installing' || job.state === 'starting' ||
        (job.state === 'failed' && job.reason === 'unconfirmed'))) {
      return setJob(id, job, 'done');
    }
    if (job.state === 'starting' && now() - job.changed >= startupMs) {
      return setJob(id, job, 'failed', 'unconfirmed');
    }
    if (job.state === 'checking' && (!active || active.id !== id)) return setJob(id, job, 'failed', 'expired');
    if (job.state === 'installing' && (!active || active.id !== id)) {
      // A CLI child may outlive a service crash. Never issue another install in that window.
      if (now() - job.changed < interruptedMs) return { ...job, state: 'recovering' };
      return setJob(id, job, 'failed', 'unconfirmed');
    }
    return job;
  }

  async function execute(device, entry, expires) {
    let temporary;
    try {
      let observed;
      try { observed = await identity(device); }
      catch { setJob(device.id, entry, 'failed', 'offline'); return; }
      if (observed !== (device.identityMode === 'sdb' ? device.duid : device.tvIdentity)) {
        setJob(device.id, entry, 'failed', 'wrong-device'); return;
      }

      let validCertificate;
      try { validCertificate = await certificate(device); }
      catch { validCertificate = false; }
      if (!validCertificate) { setJob(device.id, entry, 'failed', 'certificate'); return; }

      const candidate = path.join(directory, 'packages', entry.sha256 + '.wgt');
      const bytes = await fs.promises.readFile(candidate);
      if (createHash('sha256').update(bytes).digest('hex') !== entry.sha256) {
        setJob(device.id, entry, 'failed', 'package'); return;
      }
      temporary = await fs.promises.mkdtemp(path.join(stateDirectory, 'install-'));
      const file = path.join(temporary, 'SmairysMediathek.wgt');
      await fs.promises.writeFile(file, bytes, { flag: 'wx', mode: 0o600 });
      const approved = release();
      if (!approved || approved.version !== entry.version || approved.sha256 !== entry.sha256 ||
          (approved.devices && !approved.devices.includes(device.id)) || now() >= expires) {
        setJob(device.id, entry, 'failed', 'expired'); return;
      }

      setJob(device.id, entry, 'installing');
      try { await install(file, device); }
      catch (error) {
        if (getJob(device.id).state !== 'done') {
          if (error.code === 3) setJob(device.id, entry, 'failed', 'developer-mode');
          // A timed-out CLI can leave a child installer alive. Retain the recovery
          // lock before allowing any TV to start another installation.
          else setJob(device.id, entry, 'installing', 'unconfirmed');
        }
        return;
      }
      if (getJob(device.id).state !== 'done') setJob(device.id, entry, 'starting');
    } catch {
      setJob(device.id, entry, 'failed', 'package');
    } finally {
      try {
        if (temporary) {
          await fs.promises.unlink(path.join(temporary, 'SmairysMediathek.wgt')).catch(() => {});
          await fs.promises.rmdir(temporary).catch(() => {});
        }
      } finally { active = null; }
    }
  }

  async function handle(request, response) {
    function send(status, value) {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(value));
    }

    response.setHeader('Cache-Control', 'no-store');
    const source = request.socket.remoteAddress;
    if (![...registry.values()].some(device => device.address === source)) return send(403, {});
    const origin = request.headers.origin;
    if (origin && origin !== 'null') return send(403, {});
    if (!['/v1/check', '/v1/install'].includes(request.url)) return send(404, {});
    if (origin === 'null') {
      response.setHeader('Access-Control-Allow-Origin', 'null');
      response.setHeader('Vary', 'Origin');
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204, { 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Smairys-TV' });
      return response.end();
    }
    if (request.method !== 'POST') return send(405, {});
    const device = registry.get(request.headers['x-smairys-tv']);
    const authorization = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.authorization || '');
    if (!device || device.address !== source || !authorization ||
        !timingSafeEqual(device.secret, Buffer.from(authorization[1], 'hex'))) return send(401, {});
    if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || '')) return send(415, {});

    let input;
    try { input = await readBody(request); }
    catch { return send(400, {}); }
    if (!input || typeof input.current !== 'string' || !versionPattern.test(input.current)) return send(400, {});
    // Local operational evidence without logging tokens or Jellyfin sessions.
    replaceJson(path.join(presenceDirectory, device.id + '.json'), { current: input.current, seen: now() });
    const job = reconcile(device.id, input.current);
    const entry = release();
    const available = entry && (!entry.devices || entry.devices.includes(device.id)) &&
      compareVersions(entry.version, input.current) > 0 ? entry.version : '';

    if (request.url === '/v1/check') return send(200, { available, job });
    if (job && ['checking', 'installing', 'starting', 'recovering'].includes(job.state)) {
      return send(202, { available, job });
    }
    const interrupted = !active && [...registry.keys()].some(id => {
      const previous = getJob(id);
      return previous && previous.state === 'installing' && now() - previous.changed < interruptedMs;
    });
    if (active || interrupted) return send(409, { reason: 'busy' });
    if (!available || available !== input.target) return send(409, { reason: 'changed' });

    const accepted = setJob(device.id, entry, 'checking');
    active = { id: device.id };
    execute(device, entry, now() + approvalMs).catch(() => {
      // A failed persistence operation is treated as an interrupted job on the next check.
      active = null;
    });
    return send(202, { available, job: accepted });
  }

  const listener = (request, response) => {
    handle(request, response).catch(() => {
      if (!response.headersSent) response.writeHead(503, { 'Content-Type': 'application/json' });
      response.end('{}');
    });
  };
  const options = { requestTimeout: 10000, headersTimeout: 5000, maxHeaderSize: 8192 };
  return config.tls
    ? https.createServer({ ...options, cert: fs.readFileSync(config.tls.cert), key: fs.readFileSync(config.tls.key) }, listener)
    : http.createServer(options, listener);
}

if (require.main === module) {
  const config = readJson(process.argv[2]);
  if ((!config.tls && config.allowHttp !== true) || !privateIp(config.bind) ||
      !Number.isInteger(config.port) || config.port < 1024 || config.port > 65535) {
    throw new Error('Configure a private IPv4 bind address and port');
  }
  const server = createUpdater(config);
  server.listen(config.port, config.bind, () => console.log('Smairys Update-Dienst bereit.'));
}

module.exports = { appId, createUpdater, readJson, replaceJson, tvIdentity };
