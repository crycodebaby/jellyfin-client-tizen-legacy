'use strict';

const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');
const { test } = require('node:test');

const jellyfinExe = process.env.SMAIRYS_TEST_JELLYFIN;
const ffmpeg = process.env.SMAIRYS_TEST_FFMPEG;
const clientHeader = 'MediaBrowser Client="Smairys%20Integrationstest", Device="Test", DeviceId="smairys-integrationstest", Version="1.0"';

async function unusedLoopbackPort() {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  return port;
}

async function waitFor(getValue, timeout = 30000) {
  const deadline = Date.now() + timeout;
  do {
    const value = await getValue();
    if (value) { return value; }
    await delay(350);
  } while (Date.now() < deadline);
  throw new Error('Jellyfin-Testinstanz ist noch nicht bereit.');
}

async function startJellyfinFixture(t) {
  const temporary = await fs.realpath(os.tmpdir());
  const sandbox = await fs.mkdtemp(path.join(temporary, 'smairys-real-jellyfin-'));
  const config = path.join(sandbox, 'config');
  const media = path.join(sandbox, 'Testbibliothek');
  let process, log;
  t.after(async () => {
    if (process && process.exitCode === null && process.signalCode === null) {
      const exited = once(process, 'exit');
      process.kill();
      await exited;
    }
    if (log) { await log.close(); }
    if (path.dirname(sandbox) === temporary) { await fs.rm(sandbox, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
  });
  await Promise.all([fs.mkdir(config), fs.mkdir(media)]);
  const port = await unusedLoopbackPort();
  await fs.writeFile(path.join(config, 'network.xml'), `<NetworkConfiguration>
  <InternalHttpPort>${port}</InternalHttpPort><PublicHttpPort>${port}</PublicHttpPort>
  <AutoDiscovery>false</AutoDiscovery><EnableUPnP>false</EnableUPnP>
  <EnableRemoteAccess>false</EnableRemoteAccess><EnableIPv6>false</EnableIPv6>
  <LocalNetworkAddresses><string>127.0.0.1</string></LocalNetworkAddresses>
</NetworkConfiguration>`);
  const title = 'Smairys Testfilm (2007)';
  const file = path.join(media, title + '.mp4');
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=160x90:rate=25',
    '-t', '3', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { windowsHide: true });
  await fs.writeFile(path.join(media, title + '.nfo'), '<movie><title>Smairys Testfilm</title><year>2007</year></movie>');
  log = await fs.open(path.join(sandbox, 'startup.log'), 'w');
  process = spawn(jellyfinExe, ['--nowebclient', '--nonetchange', '--datadir', path.join(sandbox, 'data'),
    '--configdir', config, '--cachedir', path.join(sandbox, 'cache'), '--logdir', path.join(sandbox, 'logs'),
    '--ffmpeg', ffmpeg], { cwd: sandbox, stdio: ['ignore', log.fd, log.fd], windowsHide: true });
  const origin = 'http://127.0.0.1:' + port;
  const ready = await waitFor(async () => {
    if (process.exitCode !== null) { throw new Error('Start der getrennten Jellyfin-Instanz fehlgeschlagen: ' + process.exitCode); }
    try {
      const response = await fetch(origin + '/System/Info/Public', { signal: AbortSignal.timeout(600) });
      if (!response.ok) { return false; }
      const info = await response.json();
      return info.StartupWizardCompleted === false && info;
    } catch { return false; }
  });
  assert.equal(ready.StartupWizardCompleted, false, 'Nur die noch unkonfigurierte Testinstanz darf verändert werden');
  t.diagnostic('Jellyfin-Testinstanz: ' + ready.Version);

  async function api(route, { method = 'GET', body, token, status = 200 } = {}) {
    const response = await fetch(origin + route, {
      method, signal: AbortSignal.timeout(10000), redirect: 'error',
      headers: { Authorization: clientHeader + (token ? ', Token="' + token + '"' : ''),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    assert.equal(response.status, status, method + ' ' + route.split('?')[0]);
    return status === 204 ? undefined : response.json();
  }
  const password = randomUUID();
  const login = async username => (await api('/Users/AuthenticateByName', { method: 'POST', body: { Username: username, Pw: password } })).AccessToken;
  await api('/Startup/User');
  await api('/Startup/User', { method: 'POST', status: 204, body: { Name: 'Smairys-Test-Admin', Password: password } });
  await api('/Startup/Complete', { method: 'POST', status: 204 });
  const admin = await login('Smairys-Test-Admin');
  await api('/Library/VirtualFolders?' + new URLSearchParams({ name: 'Smairys Testbibliothek', collectionType: 'movies',
    paths: media, refreshLibrary: 'true' }), { method: 'POST', status: 204, token: admin,
    body: { LibraryOptions: { EnableInternetProviders: false, EnableRealtimeMonitor: false, MetadataFetchers: [], ImageFetchers: [] } } });
  const sender = await api('/Users/New', { method: 'POST', token: admin, body: { Name: 'Pilot-A', Password: password } });
  const recipient = await api('/Users/New', { method: 'POST', token: admin, body: { Name: 'Pilot-B', Password: password } });
  const senderToken = await login(sender.Name);
  const recipientToken = await login(recipient.Name);
  const result = () => api('/Items?recursive=true&includeItemTypes=Movie', { token: senderToken });
  const folder = (await api('/Library/VirtualFolders', { token: admin })).find(entry => entry.Name === 'Smairys Testbibliothek');
  assert.ok(folder?.ItemId);
  assert.ok(folder.Locations?.includes(media), JSON.stringify(folder.Locations));
  await api('/Library/Refresh', { method: 'POST', status: 204, token: admin });
  const movie = await waitFor(async () => (await result()).Items[0]);
  const movieAdmin = await api('/Users/' + sender.Id + '/Items/' + movie.Id, { token: admin });
  await api('/Items/' + movie.Id, { method: 'POST', status: 204, token: admin, body: { ...movieAdmin, OfficialRating: 'R' } });
  const lower = id => id.replace(/-/g, '').toLowerCase();
  const recipients = [recipient.Id];
  const profiles = [{ id: sender.Id, name: sender.Name, recipients }, { id: recipient.Id, name: recipient.Name, recipients: [] }];
  const recipientPolicy = (await api('/Users/' + recipient.Id, { token: admin })).Policy;
  assert.equal(Boolean(recipientPolicy.IsAdministrator), false);
  assert.equal(Boolean((await api('/Users/' + sender.Id, { token: admin })).Policy.IsAdministrator), false);
  async function setAccess(allowed, maxRating = null) {
    await api('/Users/' + recipient.Id + '/Policy', { method: 'POST', token: admin, status: 204,
      body: { ...recipientPolicy, EnableAllFolders: false, EnabledFolders: allowed ? [folder.ItemId] : [], MaxParentalRating: maxRating } });
  }
  return { origin, sandbox, movie, profiles, senderToken, recipientToken, password, clientHeader, api, setAccess, lower };
}

module.exports = { jellyfinAvailable: Boolean(jellyfinExe && ffmpeg), startJellyfinFixture };
