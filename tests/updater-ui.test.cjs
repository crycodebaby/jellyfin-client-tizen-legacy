'use strict';

const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');
const { test } = require('node:test');

test('Update bleibt beim Start optional und funktioniert per TV-Tasten bis zur Versionsbestätigung', async t => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const base = 'http://127.0.0.1:' + server.address().port;
  let suppliedVersion = '0.1.47';
  let bootstrapping = true;
  let installs = 0;
  let allowCheck;
  const checks = new Promise(resolve => { allowCheck = resolve; });
  await page.route('**/device-defaults.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.tizen={application:{getCurrentApplication:function(){return {appInfo:{version:' +
      JSON.stringify(suppliedVersion) + '}};}}}; window.SMAIRYS_DEVICE_DEFAULTS=' +
      JSON.stringify(bootstrapping ? { appUpdate: { url: base, id: 'test', token: 'a'.repeat(64) } } : {}) + ';'
  }));
  await page.route('**/v1/**', async route => {
    const { current, target } = route.request().postDataJSON();
    assert.equal(route.request().headers()['x-smairys-tv'], 'test');
    if (route.request().url().endsWith('/install')) {
      assert.equal(target, '0.1.48');
      installs++;
      return route.fulfill({ status: 202, json: { available: target, job: { state: 'installing' } } });
    }
    await checks;
    if (current === '0.1.48') {
      return route.fulfill({ json: { available: '', job: { state: 'done', version: '0.1.48' } } });
    }
    return route.fulfill({ json: { available: '0.1.48', job: null } });
  });

  await page.goto(base + '/?preview=1');
  await page.waitForFunction(() => document.activeElement.getAttribute('data-page') === 'start');
  assert.equal(await page.locator('#app-update').isVisible(), false);
  allowCheck();
  await page.locator('#app-update').waitFor();
  await page.keyboard.press('ArrowUp');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'profile-button');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'app-update');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('app-update-status').textContent === 'Wird aktualisiert …');
  assert.equal(installs, 1);

  suppliedVersion = '0.1.48';
  bootstrapping = false;
  await page.reload();
  await page.waitForFunction(() => document.getElementById('app-update-status').textContent === 'Update installiert');
  assert.equal(await page.locator('#app-update').isVisible(), false);
});
