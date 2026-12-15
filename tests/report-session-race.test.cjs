'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

async function withReportingPage(run) {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.setDefaultTimeout(5000);
  try {
    await page.addInitScript(() => {
      const nativeInterval = window.setInterval;
      window.setInterval = function (callback, delay) {
        if (delay === 10000) window.reportTick = callback;
        return nativeInterval.apply(window, arguments);
      };
      window.webapis = { avplay: { open() {}, close() {}, stop() {}, setListener() {}, setDisplayRect() {},
        prepareAsync(ok) { setTimeout(ok, 0); }, play() {}, pause() {}, seekTo(ms, ok) { ok(); },
        getCurrentTime() { return window.reportPosition || 30000; }, getDuration() { return 120000; } } };
    });
    await page.route('**/Users/AuthenticateByName', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"AccessToken":"token","User":{"Id":"user"}}' }));
    await page.route('**/Items?*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"Items":[{"Id":"movie-1","Name":"Film"}],"StartIndex":0,"TotalRecordCount":1}' }));
    await page.route('**/Users/user/Items/movie-1', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"Id":"movie-1","Name":"Film","RunTimeTicks":1200000000}' }));
    let playSession = 0;
    await page.route('**/Items/*/PlaybackInfo', (route) => route.fulfill({ json: {
      PlaySessionId: `session-${++playSession}`, MediaSources: [{ Id: 'source', SupportsDirectPlay: true }]
    } }));
    await page.route('**/Sessions/Logout', (route) => route.fulfill({ status: 204, body: '' }));
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('test-password'); await page.locator('#auth-submit').click();
    await page.locator('[data-movie-id="movie-1"]').click();
    await run(page);
  } finally {
    await page.close(); await browser.close(); await new Promise((resolve) => server.close(resolve));
  }
}

async function startPlayback(page) {
  await page.locator('#play-button').click();
  await page.waitForFunction(() => document.getElementById('player-status').textContent === 'Wiedergabe');
}

function playbackTick(page, position) {
  return page.evaluate((ms) => {
    window.reportPosition = ms;
    window.reportTick();
  }, position);
}

function captureReport(route) {
  const { PlaySessionId, PositionTicks } = route.request().postDataJSON();
  return [new URL(route.request().url()).pathname, PlaySessionId, PositionTicks];
}

async function waitForReports(page, reports, count) {
  for (let i = 0; i < 100 && reports.length < count; i += 1) await page.waitForTimeout(20);
  assert.equal(reports.length, count);
}

test('Abmeldung bei ausstehendem Bericht blockiert keine neue Wiedergabe', () => withReportingPage(async (page) => {
    let firstReport;
    let secondReport;
    const reports = [];
    await page.route('**/Sessions/Playing**', async (route) => {
      reports.push(captureReport(route));
      if (reports.length === 1) { firstReport = route; return; }
      if (reports.length === 2) { secondReport = route; return; }
      await route.fulfill({ status: 204, body: '' });
    });
    await startPlayback(page);
    await waitForReports(page, reports, 1);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await page.locator('#profile-button').click(); await page.locator('#auth-logout').click();
    await firstReport.abort().catch(() => {});
    await page.locator('#profile-button').click(); await page.locator('#auth-open').click();
    await page.locator('#auth-password').fill('test-password'); await page.locator('#auth-submit').click();
    await page.locator('[data-movie-id="movie-1"]').click();
    await startPlayback(page);
    await waitForReports(page, reports, 2);
    await page.evaluate(() => {
      for (const position of [31000, 32000, 33000]) {
        window.reportPosition = position;
        window.reportTick();
      }
    });
    await page.keyboard.press('Escape');
    await secondReport.fulfill({ status: 204, body: '' });
    await page.waitForFunction(() => document.getElementById('detail-modal').style.display === 'block');
    await waitForReports(page, reports, 4);
    assert.deepEqual(reports, [
      ['/Sessions/Playing', 'session-1', 300000000],
      ['/Sessions/Playing', 'session-2', 300000000],
      ['/Sessions/Playing/Progress', 'session-2', 330000000],
      ['/Sessions/Playing/Stopped', 'session-2', 330000000]
    ]);
}));

test('Kurze Netzwerkfehler verlieren weder den Fortschritt noch die Endposition', () => withReportingPage(async (page) => {
  const reports = [];
  await page.route('**/Sessions/Playing**', async (route) => {
    reports.push(captureReport(route));
    if (reports.length === 2 || reports.length === 4) { await route.abort('internetdisconnected'); return; }
    await route.fulfill({ status: reports.length === 6 ? 503 : 204, body: '' });
  });
  await startPlayback(page);
  await playbackTick(page, 31000);
  await waitForReports(page, reports, 3);
  const failedProgress = page.waitForEvent('requestfailed', (request) => request.url().endsWith('/Progress'));
  await playbackTick(page, 32000);
  await failedProgress;
  await playbackTick(page, 33000);
  await waitForReports(page, reports, 5);
  await page.evaluate(() => { window.reportPosition = 34000; });
  await page.keyboard.press('Escape');
  await waitForReports(page, reports, 7);
  assert.deepEqual(reports, [
    ['/Sessions/Playing', 'session-1', 300000000],
    ['/Sessions/Playing/Progress', 'session-1', 310000000],
    ['/Sessions/Playing/Progress', 'session-1', 310000000],
    ['/Sessions/Playing/Progress', 'session-1', 320000000],
    ['/Sessions/Playing/Progress', 'session-1', 330000000],
    ['/Sessions/Playing/Stopped', 'session-1', 340000000],
    ['/Sessions/Playing/Stopped', 'session-1', 340000000]
  ]);
}));

test('Neue Wiedergabe verwirft ausstehende Wiederholungen und alte Timer', () => withReportingPage(async (page) => {
  const reports = [];
  await page.route('**/Sessions/Playing**', async (route) => {
    const report = captureReport(route);
    reports.push(report);
    await route.fulfill({ status: report[0].endsWith('/Stopped') ? 503 : 204, body: '' });
  });
  await startPlayback(page);
  await page.evaluate(() => { window.previousReportTick = window.reportTick; });
  const failedStop = page.waitForResponse((response) => response.url().endsWith('/Stopped') && response.status() === 503);
  await page.keyboard.press('Escape');
  await failedStop;
  await startPlayback(page);
  await page.evaluate(() => { window.reportPosition = 98000; window.previousReportTick(); });
  await playbackTick(page, 45000);
  await waitForReports(page, reports, 4);
  await page.waitForTimeout(1100);
  assert.deepEqual(reports, [
    ['/Sessions/Playing', 'session-1', 300000000],
    ['/Sessions/Playing/Stopped', 'session-1', 300000000],
    ['/Sessions/Playing', 'session-2', 300000000],
    ['/Sessions/Playing/Progress', 'session-2', 450000000]
  ]);
}));


