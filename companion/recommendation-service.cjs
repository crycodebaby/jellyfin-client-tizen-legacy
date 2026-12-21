'use strict';

const https = require('node:https');
const fs = require('node:fs');
const { isIPv4 } = require('node:net');
const path = require('node:path');
const { openRecommendationInbox } = require('./recommendation-inbox.cjs');

const identifier = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/;
const jellyfinId = /^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i;
const filmId = value => typeof value === 'string' && jellyfinId.test(value);
const normalizedId = value => value.replace(/-/g, '').toLowerCase();
const routes = new Set(['/contacts', '/send', '/inbox', '/offer', '/acknowledge', '/film']);
const bearer = /^Bearer ([A-Za-z0-9._~-]{1,512})$/;

class RequestError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

function createRecommendationApi({ inbox, serverId, jellyfinUrl, profiles, request = fetch }) {
  const jellyfin = new URL(jellyfinUrl);
  if (!['http:', 'https:'].includes(jellyfin.protocol) || jellyfin.username || jellyfin.password || jellyfin.search || jellyfin.hash ||
      typeof serverId !== 'string' || !identifier.test(serverId)) {
    throw new TypeError('invalid Jellyfin configuration');
  }
  if (jellyfin.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(jellyfin.hostname)) {
    throw new TypeError('HTTP Jellyfin must be local to the service');
  }
  const directory = new Map();
  for (const profile of profiles) {
    if (!profile || !filmId(profile.id) || typeof profile.name !== 'string' || !profile.name.trim() ||
        profile.name.length > 80 || !Array.isArray(profile.recipients) || !profile.recipients.every(filmId)) {
      throw new TypeError('invalid recommendation profile configuration');
    }
    const id = normalizedId(profile.id);
    if (directory.has(id)) { throw new TypeError('duplicate recommendation profile'); }
    directory.set(id, { id, name: profile.name.trim(), recipients: new Set(profile.recipients.map(normalizedId)) });
  }
  for (const profile of directory.values()) {
    if (profile.recipients.has(profile.id) || [...profile.recipients].some(id => !directory.has(id))) {
      throw new TypeError('invalid recommendation contact');
    }
  }
  const upstreamBase = jellyfin.href.replace(/\/+$/, '');

  async function get(resource, token, signal, itemLookup = false) {
    let response;
    try {
      response = await request(upstreamBase + resource, {
        headers: { Authorization: 'MediaBrowser Client="Smairys%20Filmvorschlaege", Device="Server", DeviceId="smairys-recommendations", Version="1.0", Token="' + token + '"' },
        redirect: 'error',
        signal
      });
    } catch {
      throw new RequestError(503, 'unavailable');
    }
    if (itemLookup && [403, 404].includes(response.status)) { return null; }
    if ([401, 403, 404].includes(response.status)) { throw new RequestError(401, 'unauthorized'); }
    if (!response.ok) { throw new RequestError(503, 'unavailable'); }
    try {
      return await response.json();
    } catch {
      throw new RequestError(503, 'unavailable');
    }
  }

  async function profileFor(token, signal) {
    const user = await get('/Users/Me', token, signal);
    const profile = user && filmId(user.Id) && directory.get(normalizedId(user.Id));
    if (!profile || (user.Policy && user.Policy.IsDisabled)) { throw new RequestError(403, 'unavailable'); }
    if (validDisplayName(user.Name)) profile.name = user.Name.trim();
    return profile;
  }

  function validDisplayName(name) {
    return typeof name === 'string' && name.trim().length > 0 && name.length <= 80;
  }

  async function contactsFor(profile, token, signal) {
    const ids = [...profile.recipients];
    if (!ids.length) return [];
    let users;
    try { users = await get('/Users/Public', token, AbortSignal.any([signal, AbortSignal.timeout(1200)])); }
    catch { users = []; }
    const liveNames = new Map();
    if (Array.isArray(users)) {
      for (const user of users) {
        if (!user || !filmId(user.Id) || !validDisplayName(user.Name)) continue;
        const id = normalizedId(user.Id);
        if (profile.recipients.has(id)) liveNames.set(id, user.Name.trim());
      }
    }
    return ids.map(id => ({ id, name: liveNames.get(id) || directory.get(id).name }));
  }

  function inboxView(record, profile, film) {
    return { id: record.id, senderName: directory.get(record.senderId).name, recipientName: profile.name,
      film, acknowledged: record.acknowledgedAt !== null };
  }

  async function visibleFilm(profile, id, token, signal) {
    const film = await get('/Users/' + profile.id + '/Items/' + id, token, signal, true);
    if (!film || film.Type !== 'Movie' || !filmId(film.Id) || normalizedId(film.Id) !== id ||
        typeof film.Name !== 'string' || !film.Name.trim()) { return null; }
    const tag = film.ImageTags && film.ImageTags.Primary;
    return { id, title: film.Name.slice(0, 300),
      year: Number.isInteger(film.ProductionYear) ? film.ProductionYear : null,
      posterTag: typeof tag === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(tag) ? tag : null };
  }

  async function readableRecord(profile, recordId, token, signal) {
    const record = inbox.findForRecipient(serverId, profile.id, recordId);
    const sender = record && directory.get(record.senderId);
    if (!record || !sender || !sender.recipients.has(profile.id)) { return null; }
    const film = await visibleFilm(profile, record.filmId, token, signal);
    const current = film && inbox.findForRecipient(serverId, profile.id, recordId);
    return current ? inboxView(current, profile, film) : null;
  }

  function sendOutcome(outcome) {
    if (outcome === 'conflict') { throw new RequestError(409, 'conflict'); }
    return { outcome: outcome === 'busy' ? 'limited' : outcome };
  }

  function allowedSender(profile, record) {
    const sender = directory.get(record.senderId);
    return sender && sender.recipients.has(profile.id);
  }

  async function shortlist(profile, records, token, signal) {
    const unseen = new Set(records.map(record => record.filmId));
    if (unseen.size <= 24) { return records; }
    const pageSize = 500;
    const query = new URLSearchParams({ UserId: profile.id, Recursive: 'true', IncludeItemTypes: 'Movie',
      EnableImages: 'false', EnableUserData: 'false', EnableTotalRecordCount: 'false', Limit: String(pageSize) });
    for (let page = 0; page < 4; page++) {
      query.set('StartIndex', String(page * pageSize));
      const response = await get('/Items?' + query, token, signal);
      if (!Array.isArray(response?.Items)) { throw new RequestError(503, 'unavailable'); }
      response.Items.forEach(item => { if (filmId(item?.Id)) { unseen.delete(normalizedId(item.Id)); } });
      if (!unseen.size) { return records; }
      if (response.Items.length < pageSize) { return records.filter(record => !unseen.has(record.filmId)); }
    }
    return records;
  }

  async function visibleRecords(profile, records, token, signal, limit, unread, films = new Map()) {
    const result = [];
    for (let offset = 0; offset < records.length && result.length < limit; offset += 6) {
      const batch = await Promise.all(records.slice(offset, offset + 6).map(async record => {
        if (!films.has(record.filmId)) { films.set(record.filmId, visibleFilm(profile, record.filmId, token, signal)); }
        const film = await films.get(record.filmId);
        const current = film && inbox.findForRecipient(serverId, profile.id, record.id);
        return current && (!unread || current.acknowledgedAt === null) ? inboxView(current, profile, film) : null;
      }));
      result.push(...batch.filter(Boolean));
    }
    return result.slice(0, limit);
  }

  async function findOffers(profile, { after, waiting, followup }, token, signal) {
    if (waiting) {
      const candidate = await readableRecord(profile, waiting, token, signal);
      if (candidate && !candidate.acknowledged) { return { items: [candidate], checkpoint: after }; }
    }
    const candidates = (inbox.listForRecipient(serverId, profile.id, { after, unread: true }) ||
      inbox.listForRecipient(serverId, profile.id, { unread: true })).filter(record => allowedSender(profile, record));
    const records = await shortlist(profile, candidates, token, signal);
    const films = new Map();
    async function firstVisible(entries) {
      const [match] = await visibleRecords(profile, entries, token, signal, 1, true, films);
      return match;
    }
    if (followup || after) {
      const first = await firstVisible(records);
      return { items: first ? [first] : [], checkpoint: (first && first.id) || after || null };
    }
    const [first, last] = await Promise.all([firstVisible(records), firstVisible(records.toReversed())]);
    return { items: first ? [first] : [], checkpoint: (last && last.id) || (first && first.id) || after || null };
  }

  return async function handle(route, body, token) {
    if (!routes.has(route)) { throw new RequestError(404, 'not found'); }
    if (typeof token !== 'string' || !bearer.test('Bearer ' + token)) {
      throw new RequestError(401, 'unauthorized');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) { throw new RequestError(400, 'invalid'); }
    const keys = Object.keys(body);
    const expected = route === '/send' ? ['recipientId', 'filmId', 'operationId'] :
      route === '/contacts' || route === '/inbox' ? [] : ['id'];
    const isUuid = value => typeof value === 'string' && jellyfinId.test(value);
    if (route === '/inbox' && (keys.some(key => key !== 'after' && key !== 'unread') ||
        (keys.includes('after') && !isUuid(body.after)) || (keys.includes('unread') && typeof body.unread !== 'boolean'))) {
      throw new RequestError(400, 'invalid');
    }
    if (route === '/offer' && (keys.some(key => key === 'followup' ? typeof body.followup !== 'boolean' :
        (key !== 'after' && key !== 'waiting') || !isUuid(body[key])) ||
        (body.waiting && !body.after))) { throw new RequestError(400, 'invalid'); }
    if (route !== '/inbox' && route !== '/offer' && (keys.length !== expected.length ||
        !expected.every(key => Object.prototype.hasOwnProperty.call(body, key)))) { throw new RequestError(400, 'invalid'); }
    if (route === '/send' && (!filmId(body.recipientId) || !filmId(body.filmId) ||
        typeof body.operationId !== 'string' || !identifier.test(body.operationId))) {
      throw new RequestError(400, 'invalid');
    }
    if (route !== '/offer' && expected[0] === 'id' && !isUuid(body.id)) {
      throw new RequestError(400, 'invalid');
    }
    const signal = AbortSignal.timeout(7000);
    const profile = await profileFor(token, signal);
    if (route === '/contacts') {
      return { contacts: await contactsFor(profile, token, signal) };
    }
    if (route === '/send') {
      const submission = { serverId, senderId: profile.id, recipientId: normalizedId(body.recipientId),
        filmId: normalizedId(body.filmId), operationId: body.operationId };
      const previous = inbox.operationOutcome(submission);
      if (previous) { return sendOutcome(previous); }
      if (!profile.recipients.has(submission.recipientId) || !await visibleFilm(profile, submission.filmId, token, signal)) {
        const recorded = inbox.operationOutcome(submission);
        if (recorded) { return sendOutcome(recorded); }
        throw new RequestError(404, 'unavailable');
      }
      return sendOutcome(inbox.submit(submission));
    }
    if (route === '/offer') { return findOffers(profile, body, token, signal); }
    if (route === '/inbox') {
      const page = inbox.listForRecipient(serverId, profile.id, { after: body.after, unread: body.unread });
      if (!page) { throw new RequestError(409, 'inbox changed'); }
      const records = await shortlist(profile, page.filter(record => allowedSender(profile, record)), token, signal);
      const items = await visibleRecords(profile, records, token, signal, 25, body.unread);
      return { items: items.slice(0, 24), next: items.length > 24 ? items[23].id : null };
    }
    if (route === '/acknowledge') {
      if (!inbox.acknowledge(serverId, profile.id, body.id)) { throw new RequestError(404, 'unavailable'); }
      return { ok: true };
    }
    const record = await readableRecord(profile, body.id, token, signal);
    if (!record) { throw new RequestError(404, 'unavailable'); }
    return record;
  };
}

function createRecommendationServer({ tls, ...options }) {
  const api = createRecommendationApi(options);
  let activeRequests = 0;
  function send(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
  }
  const server = https.createServer({ ...tls, minVersion: 'TLSv1.2', requestTimeout: 10000, maxHeaderSize: 8192 }, async (req, res) => {
    const prefix = '/api/recommendations';
    const route = req.url && req.url.startsWith(prefix) ? req.url.slice(prefix.length) : '';
    if (req.method === 'GET' && route === '/health' && !req.headers.origin) {
      return send(res, 200, { service: 'smairys-recommendations', ok: true });
    }
    if (!routes.has(route)) { return send(res, 404, { error: 'not found' }); }
    if (req.headers.origin && req.headers.origin !== 'null') {
      return send(res, 403, { error: 'forbidden' });
    }
    if (req.headers.origin === 'null') {
      res.setHeader('Access-Control-Allow-Origin', 'null');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST' });
      return res.end();
    }
    if (req.method !== 'POST' || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
      return send(res, 405, { error: 'method not allowed' });
    }
    const auth = bearer.exec(req.headers.authorization || '');
    if (!auth) { return send(res, 401, { error: 'unauthorized' }); }
    try {
      let raw = '';
      for await (const chunk of req.setEncoding('utf8').iterator({ destroyOnReturn: false })) {
        if (raw.length + chunk.length > 2048) {
          req.resume();
          return send(res, 413, { error: 'too large' });
        }
        raw += chunk;
      }
      let body;
      try { body = JSON.parse(raw); } catch { return send(res, 400, { error: 'invalid' }); }
      if (activeRequests >= 12) { return send(res, 429, { error: 'busy' }); }
      activeRequests++;
      try {
        const response = await api(route, body, auth[1]);
        return send(res, 200, response);
      } finally {
        activeRequests--;
      }
    } catch (error) {
      if (res.destroyed || req.socket.destroyed) { return; }
      return send(res, error instanceof RequestError ? error.status : 503,
        { error: error instanceof RequestError ? error.message : 'unavailable' });
    }
  });
  return server;
}

if (require.main === module) {
  try {
    const validateOnly = process.argv[2] === '--check-config';
    const config = JSON.parse(fs.readFileSync(process.argv[validateOnly ? 3 : 2], 'utf8').replace(/^\uFEFF/, ''));
    if (!isIPv4(config.bind) || !/^(?:127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(config.bind) ||
        !Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
      throw new TypeError('private bind address and port required');
    }
    if (![config.database, config.tls?.key, config.tls?.cert].every(value => typeof value === 'string' && path.isAbsolute(value))) {
      throw new TypeError('absolute database and certificate paths required');
    }
    const tls = { key: fs.readFileSync(config.tls.key), cert: fs.readFileSync(config.tls.cert) };
    if (validateOnly) {
      createRecommendationServer({ ...config, tls });
      process.stdout.write('Konfiguration für Filmvorschläge ist gültig.\n');
      return;
    }
    const inbox = openRecommendationInbox(config.database);
    const server = createRecommendationServer({ ...config, inbox, tls });
    const cleanup = setInterval(() => {
      try { inbox.purgeExpired(); } catch { process.stderr.write('Filmvorschläge: Bereinigung fehlgeschlagen.\n'); }
    }, 60 * 60 * 1000).unref();
    server.on('close', () => { clearInterval(cleanup); inbox.close(); });
    server.on('error', () => { process.stderr.write('Filmvorschläge: Dienst konnte nicht starten.\n'); process.exitCode = 1; });
    server.listen(config.port, config.bind);
  } catch {
    process.stderr.write('Filmvorschläge: Konfiguration konnte nicht geladen werden.\n');
    process.exitCode = 1;
  }
}

module.exports = { createRecommendationApi, createRecommendationServer };
