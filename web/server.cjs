'use strict';

const fs = require('node:fs/promises');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');
const { pipeline } = require('node:stream');

const root = path.resolve(__dirname, '..');
const files = {
  '/': 'web/index.html',
  '/app.js': 'web/app.js',
  '/player.js': 'web/player.js',
  '/styles.css': 'web/styles.css',
  '/manifest.webmanifest': 'web/manifest.webmanifest',
  '/sw.js': 'web/sw.js',
  '/offline.html': 'web/offline.html',
  '/shared/jellyfin-http.js': 'jellyfin-http.js',
  '/shared/jellyfin-client.js': 'jellyfin-client.js',
  '/shared/hls.js': 'node_modules/hls.js/dist/hls.light.min.js',
  '/branding/app-icon.png': 'branding/app-icon.png',
  '/branding/tv-mark.png': 'branding/tv-mark.png',
  '/assets/home-classics.jpg': 'assets/home-classics.jpg',
  '/assets/home-latest.jpg': 'assets/home-latest.jpg'
};
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.png': 'image/png', '.jpg': 'image/jpeg'
};

const readRoutes = /^\/(?:System\/Info\/Public|Items|Persons|Users\/[\w-]+(?:\/Items\/[\w-]+)?|Items\/[\w-]+\/Images\/(?:Primary|Backdrop\/\d+)|Videos\/[\w-]+\/(?:stream(?:\.mp4)?|[\w-]+\.m3u8|hls\d*\/[\w-]+\/-?\d+\.(?:ts|mp4|m4s)))$/i;
const writeRoutes = /^\/(?:Users\/(?:AuthenticateByName|[\w-]+\/FavoriteItems\/[\w-]+)|Items\/[\w-]+\/PlaybackInfo|Sessions\/(?:Logout|Playing(?:\/(?:Progress|Stopped))?))$/i;
const favoriteRoute = /^\/Users\/[\w-]+\/FavoriteItems\/[\w-]+$/i;

function reply(response, code) {
  response.writeHead(code);
  response.end();
}

function mediaProxy(request, response, incoming, upstream) {
  const route = incoming.pathname.slice('/jellyfin'.length);
  const method = request.method;
  const read = method === 'GET' || method === 'HEAD';
  const allowed = read ? readRoutes.test(route) :
    method === 'POST' ? writeRoutes.test(route) : method === 'DELETE' && favoriteRoute.test(route);
  if (!allowed) return reply(response, 404);
  if (!read && Number(request.headers['content-length']) > 65536) return reply(response, 413);
  if (request.headers['sec-fetch-site'] === 'cross-site' || request.headers['sec-fetch-site'] === 'same-site') {
    return reply(response, 403);
  }
  if (!read && request.headers.origin) {
    let originHost;
    try { originHost = new URL(request.headers.origin).host; } catch { return reply(response, 403); }
    if (originHost !== request.headers.host) return reply(response, 403);
  }

  const headers = {};
  for (const name of ['authorization', 'content-type', 'content-length', 'range', 'if-range']) {
    if (request.headers[name] !== undefined) headers[name] = request.headers[name];
  }
  const client = upstream.protocol === 'https:' ? https : http;
  const destination = new URL(upstream);
  destination.pathname = upstream.pathname.replace(/\/$/, '') + route;
  destination.search = incoming.search;
  const outgoing = client.request(destination, { method, headers }, (result) => {
    if (result.statusCode >= 300 && result.statusCode < 400) {
      result.resume();
      return reply(response, 502);
    }
    const forwarded = {};
    for (const name of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'content-encoding']) {
      if (result.headers[name] !== undefined) forwarded[name] = result.headers[name];
    }
    response.writeHead(result.statusCode, forwarded);
    pipeline(result, response, () => {});
  });
  outgoing.setTimeout(30000, () => outgoing.destroy());
  outgoing.on('error', () => {
    if (response.destroyed) return;
    if (!response.headersSent) reply(response, 502);
    else response.destroy();
  });
  response.on('close', () => {
    if (!response.writableFinished) outgoing.destroy();
  });
  if (read) return outgoing.end();

  let bytes = 0;
  request.on('data', (chunk) => {
    bytes += chunk.length;
    if (bytes > 65536 && !outgoing.destroyed) {
      if (!response.headersSent) reply(response, 413);
      outgoing.destroy();
    }
  });
  request.pipe(outgoing);
}

function createWebServer({ upstream = 'http://127.0.0.1:8096' } = {}) {
  upstream = new URL(upstream);
  if (!['http:', 'https:'].includes(upstream.protocol) || upstream.username ||
      upstream.password || upstream.search || upstream.hash) {
    throw new Error('SMAIRYS_JELLYFIN_URL muss eine HTTP(S)-Adresse ohne Zugangsdaten sein.');
  }
  return http.createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    if (!request.url.startsWith('/') || request.url.startsWith('//') || request.url.includes('\\')) {
      return reply(response, 400);
    }
    let incoming;
    try { incoming = new URL(request.url, 'http://localhost'); }
    catch { return reply(response, 400); }
    if (incoming.pathname.startsWith('/jellyfin/')) return mediaProxy(request, response, incoming, upstream);
    if (!['GET', 'HEAD'].includes(request.method)) return reply(response, 405);
    if (!Object.hasOwn(files, incoming.pathname)) return reply(response, 404);
    const file = files[incoming.pathname];
    try {
      const body = await fs.readFile(path.join(root, file));
      response.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Content-Length': body.length });
      response.end(request.method === 'HEAD' ? undefined : body);
    } catch { reply(response, 500); }
  });
}

if (require.main === module) {
  const port = Number(process.env.SMAIRYS_WEB_PORT || 8085);
  createWebServer({ upstream: process.env.SMAIRYS_JELLYFIN_URL }).listen(port, '127.0.0.1', () => {
    console.log(`Smairys Web: http://127.0.0.1:${port}/`);
  });
}

module.exports = { createWebServer };
