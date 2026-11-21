'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

for (const [fixture, longTitle, year] of [
  ['Louis', 'Louis und seine außerirdischen Kohlköpfe', 1981],
  ['Axis-Sally', 'Axis Sally - Das Tribunal der Nazispionin', 2021]
]) {
test('Personenfilmografie hält lange Titel und Status außerhalb der nächsten Posterreihe: ' + fixture, async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const movies = Array.from({ length: 16 }, (_, i) => ({ Id: 'movie-' + i, Name: i === 10 ? longTitle : 'Film ' + i, ProductionYear: year, RunTimeTicks: 72000000000, UserData: { Played: i === 11, PlaybackPositionTicks: i === 12 ? 2400000000 : 0 } }));
  try {
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user', Name: 'Test' } } }));
    await page.route('**/Items?*', route => {
      const q = new URL(route.request().url()).searchParams;
      const start = Number(q.get('startIndex') || 0);
      return route.fulfill({ json: { Items: movies.slice(start, start + Number(q.get('limit') || 20)), StartIndex: start, TotalRecordCount: movies.length } });
    });
    await page.route('**/Users/user/Items/movie-0', route => route.fulfill({ json: { ...movies[0], People: [{ Id: 'actor', Name: 'Testperson', Type: 'Actor' }] } }));
    await page.route('**/Users/user/Items/actor', route => route.fulfill({ json: { Id: 'actor', Name: 'Testperson' } }));
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test'); await page.locator('#auth-password').fill('test'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="filme"]').click();
    await page.locator('#section-cards [data-movie-id="movie-0"]').click();
    await page.locator('#cast-list [data-actor-id="actor"]').click();
    await page.locator('.is-person-page .movie-row-active [data-movie-id="movie-0"]').waitFor();
    await page.locator('.movie-row-active [data-movie-id="movie-0"]').focus();
    for (const id of ['movie-5', 'movie-10']) {
      await page.keyboard.press('ArrowDown');
      await page.waitForFunction(id => document.activeElement.getAttribute('data-movie-id') === id, id);
    }
    await page.locator('.movie-row-preview .poster').waitFor();
    async function spacing() {
      await page.waitForFunction(() => document.querySelector('.movie-row-active').getAnimations().every(animation => animation.playState === 'finished'));
      return page.evaluate(() => {
        const active = document.querySelector('.movie-row-active');
        const preview = document.querySelector('.movie-row-preview .poster');
        const title = active.querySelector('.card-title');
        return { titleLines: title.offsetHeight / parseFloat(getComputedStyle(title).lineHeight), gap: preview.getBoundingClientRect().top - Math.max(...Array.from(active.querySelectorAll('.card-metadata'), el => el.getBoundingClientRect().bottom)) };
      });
    }
    const long = await spacing();
    assert.ok(long.titleLines > 2.9, 'Der reproduzierte Titel muss drei Zeilen belegen');
    await page.screenshot({ path: '.build/person-row-spacing-' + fixture + '.png' });
    assert.ok(long.gap >= 23, 'Dreizeiliger Titel: ' + JSON.stringify(long));
    // Returning to a shorter row must also recalculate its natural spacing.
    await page.keyboard.press('ArrowUp');
    await page.waitForFunction(() => document.activeElement.getAttribute('data-movie-id') === 'movie-5');
    assert.ok((await spacing()).gap >= 23);
    // The same contract holds when the desktop preview is scaled down.
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => document.activeElement.getAttribute('data-movie-id') === 'movie-10');
    assert.ok((await spacing()).gap >= 15);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
});
}
