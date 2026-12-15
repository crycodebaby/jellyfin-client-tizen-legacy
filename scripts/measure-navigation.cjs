'use strict';

// Desktop-only measurements. The browser cannot measure TV input or paint latency.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('./preview.cjs');

async function measureFlow(page, base) {
  const delayMs = 160;
  const films = Array.from({ length: 12 }, (_, i) => ({
    Id: 'movie' + i, Name: 'Testfilm ' + i, UserData: { PlaybackPositionTicks: 150000000 }
  }));
  const requests = [];
  const delay = () => new Promise(resolve => setTimeout(resolve, delayMs));

  await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'test', User: { Id: 'fixture' } } }));
  await page.route('**/Genres?*', route => route.fulfill({ json: { Items: [], TotalRecordCount: 0, StartIndex: 0 } }));
  await page.route('**/Items?*', async route => {
    const params = new URL(route.request().url()).searchParams;
    const start = Number(params.get('startIndex'));
    const limit = Number(params.get('limit'));
    requests.push(params.get('filters') === 'IsResumable' ? 'resume' : params.has('isPlayed') ? 'watched' : 'catalog');
    await delay();
    return route.fulfill({ json: { Items: films.slice(start, start + limit), TotalRecordCount: films.length, StartIndex: start } });
  });
  await page.route('**/Users/fixture/Items/movie0', async route => {
    requests.push('detail');
    await delay();
    return route.fulfill({ json: { ...films[0], People: [{ Id: 'person', Name: 'Testperson', Type: 'Actor' }] } });
  });
  await page.route('**/Items/movie0/LocalTrailers?*', route => {
    requests.push('trailers');
    return route.fulfill({ json: [] });
  });
  await page.goto(base + '/?preview=1');
  await page.locator('#profile-button').click();
  await page.locator('#settings-open').click();
  await page.locator('#server-url').fill(base);
  await page.locator('#settings-back').click();
  await page.locator('#auth-open').click();
  await page.locator('#auth-user').fill('Testprofil');
  await page.locator('#auth-password').fill('test');
  await page.locator('#auth-submit').click();
  await page.locator('.movie-row-active [data-movie-id="movie0"]').waitFor();

  const measurements = [];
  async function measure(name, action, ready) {
    const before = requests.length;
    const start = performance.now();
    await action();
    await ready.waitFor();
    measurements.push({ name, readyMs: Math.round(performance.now() - start), requests: requests.slice(before) });
  }
  const nav = name => page.locator('[data-page="' + name + '"]').click();
  const startCard = page.locator('#home-resume [data-movie-id="movie0"]');
  const filmCard = page.locator('.movie-row-active [data-movie-id="movie0"]');
  const castCard = page.locator('.cast-card');

  await measure('start-first', () => nav('start'), startCard);
  await page.locator('#home-recent-toggle').waitFor();
  await measure('films-return', () => nav('filme'), filmCard);
  await measure('start-return', () => nav('start'), startCard);
  await measure('films-return', () => nav('filme'), filmCard);
  await measure('detail-first', () => filmCard.click(), castCard);
  await page.waitForFunction(() => document.querySelector('.cast-card') && document.getElementById('cast-status').textContent === '');
  await page.keyboard.press('Escape');
  await measure('detail-return', () => filmCard.click(), castCard);
  for (const entry of measurements.filter(entry => entry.name.endsWith('-return'))) {
    assert.ok(!entry.requests.includes('catalog') && !entry.requests.includes('resume') && !entry.requests.includes('detail'), entry.name + ' hat Daten erneut angefragt');
  }
  return { fixture: 'desktop Chromium', delayMs, measurements };
}

async function main() {
  const server = createPreviewServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    const base = 'http://127.0.0.1:' + server.address().port;
    if (process.argv.includes('--flow')) {
      console.log(JSON.stringify(await measureFlow(page, base), null, 2));
      return;
    }
    await page.goto(base + '/?preview=1', { waitUntil: 'load' });
    await page.waitForFunction(() => document.activeElement && document.activeElement.getAttribute('data-page') === 'start');
    const result = await page.evaluate(() => {
      const timings = [];
      for (let i = 0; i < 30; i += 1) {
        const key = i % 2 ? 37 : 39;
        const started = performance.now();
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode: key, which: key }));
        timings.push(performance.now() - started);
        const expected = i % 2 ? 'start' : 'filme';
        if (document.activeElement.getAttribute('data-page') !== expected) throw new Error('Fokusabweichung bei Eingabe ' + (i + 1));
      }
      timings.sort((a, b) => a - b);
      return { inputs: timings.length, meanMs: timings.reduce((a, b) => a + b, 0) / timings.length, p95Ms: timings[Math.ceil(timings.length * 0.95) - 1], maxMs: timings[timings.length - 1] };
    });
    console.log(JSON.stringify(result));
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
