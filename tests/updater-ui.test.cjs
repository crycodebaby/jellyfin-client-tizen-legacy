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
  let suppliedVersion = '0.1.54';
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
      assert.equal(target, '0.1.55');
      installs++;
      return route.fulfill({ status: 202, json: { available: target, job: { state: 'installing' } } });
    }
    await checks;
    if (current === '0.1.55') {
      return route.fulfill({ json: { available: '', job: { state: 'done', version: '0.1.55' } } });
    }
    return route.fulfill({ json: { available: '0.1.55', job: null } });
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
  assert.equal(await page.locator('#update-panel').isVisible(), true);
  await page.waitForFunction(() => document.getElementById('update-panel-title').textContent === 'Wird installiert');
  assert.equal(await page.locator('#update-panel-title').textContent(), 'Wird installiert');
  assert.equal(await page.locator('#update-step-1').getAttribute('aria-current'), 'step');
  assert.equal(await page.locator('#update-panel-version').textContent(), 'Smairys · Version 0.1.55');
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'update-panel');
  assert.equal(installs, 1);
  await page.screenshot({ path: '.build/update-installing-preview.png' });

  suppliedVersion = '0.1.55';
  bootstrapping = false;
  await page.reload();
  await page.waitForFunction(() => document.getElementById('app-update-status').textContent === 'Update installiert');
  assert.equal(await page.locator('#app-update').isVisible(), false);
  assert.equal(await page.locator('#update-panel').isVisible(), false);
});

async function stagedUpdate(t) {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.clock.install();
  const base = 'http://127.0.0.1:' + server.address().port;
  const fixture = { page, phase: '', offline: false, installs: 0 };
  await page.route('**/device-defaults.js', route => route.fulfill({ contentType: 'application/javascript', body:
    'window.tizen={application:{getCurrentApplication:function(){return {appInfo:{version:"0.1.54"}};}}};window.SMAIRYS_DEVICE_DEFAULTS=' +
    JSON.stringify({ appUpdate: { url: base, id: 'test', token: 'b'.repeat(64) } }) + ';' }));
  await page.route('**/v1/**', route => {
    if (fixture.offline) return route.abort();
    if (route.request().url().endsWith('/install')) { fixture.installs++; fixture.phase = 'checking'; }
    return route.fulfill({ json: { available: '0.1.55', job: fixture.phase ? { state: fixture.phase, version: '0.1.55', reason: fixture.phase === 'failed' ? 'certificate' : '' } : null } });
  });
  await page.goto(base + '/?preview=1');
  await page.locator('#app-update').waitFor();
  await page.locator('#app-update').click();
  await page.waitForFunction(() => document.getElementById('update-panel-title').textContent === 'Alles wird geprüft');
  fixture.poll = async () => {
    await page.clock.runFor(2600);
    await page.waitForFunction(() => document.getElementById('update-panel').style.display === 'block');
  };
  return fixture;
}

test('Update zeigt echte Phasen, bleibt lesbar und gibt nach Fehlern den Fokus zurück', async t => {
  const f = await stagedUpdate(t);
  const { page } = f;
  for (const [phase, title, step] of [['installing', 'Wird installiert', 1], ['starting', 'Gleich wieder da', 2], ['recovering', 'Update wird geprüft', 1]]) {
    f.phase = phase; await f.poll();
    await page.waitForFunction(title => document.getElementById('update-panel-title').textContent === title, title);
    assert.equal(await page.locator('#update-step-' + step).getAttribute('aria-current'), 'step');
    await page.keyboard.press('Enter');
    assert.equal(f.installs, 1);
  }
  await page.evaluate(() => { document.getElementById('app').className = 'motion-full'; });
  assert.notEqual(await page.locator('.update-activity span').first().evaluate(el => getComputedStyle(el).animationName), 'none');
  await page.evaluate(() => { document.getElementById('app').className = 'motion-reduced'; });
  assert.equal(await page.locator('.update-activity span').first().evaluate(el => getComputedStyle(el).animationName), 'none');
  f.phase = 'failed'; await f.poll();
  await page.locator('#update-dismiss').waitFor();
  assert.equal(await page.locator('#update-panel-copy').textContent(), 'Signatur am PC prüfen.');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'update-dismiss');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.waitForFunction(() => document.getElementById('app').style.transform !== 'scale(1)');
  const box = await page.locator('.update-sheet').boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 1366 && box.y + box.height <= 768);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#update-panel').isVisible(), false);
  assert.equal(await page.locator(':focus').getAttribute('id'), 'app-update');
});

test('Verlorene Update-Verbindung sperrt die Oberfläche nicht dauerhaft und behauptet keinen Abbruch', async t => {
  const f = await stagedUpdate(t);
  f.offline = true;
  await f.poll();
  const { page } = f;
  await page.waitForFunction(() => document.getElementById('update-panel-title').textContent === 'Verbindung unterbrochen');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#update-panel').isVisible(), true);
  for (let i = 0; i < 7; i++) { await page.clock.runFor(2600); await page.waitForTimeout(10); }
  await page.locator('#update-dismiss').waitFor();
  assert.match(await page.locator('#update-panel-copy').textContent(), /könnte noch aktualisieren/);
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#update-panel').isVisible(), false);
  assert.equal(f.installs, 1);
});
