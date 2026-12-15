'use strict';
const {test}=require('node:test'); const assert=require('node:assert/strict'); const {chromium}=require('playwright'); const {createPreviewServer}=require('../scripts/preview.cjs');
test('Rechts und links navigieren über Filmreihen und Datenseiten hinweg',async()=>{
 const server=createPreviewServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1920,height:1080}});
 let rejectNextPage = true;
 let filmRequests = 0;
 let refreshMoviePage;
 let delayRefresh = false;
 try {
  await page.clock.install();
  await page.route('**/Users/AuthenticateByName',r=>r.fulfill({json:{AccessToken:'test-token',User:{Id:'user'}}}));
  await page.route('**/Items?*', route => {
    const params = new URL(route.request().url()).searchParams;
    const start = Number(params.get('startIndex'));
    const limit = Number(params.get('limit'));
    const collection = params.get('includeItemTypes') === 'BoxSet';
    const films = !collection && params.get('sortBy') === 'SortName';
    if (films) filmRequests += 1;
    if (!collection && start === 20 && rejectNextPage) return route.fulfill({ status: 503 });
    const items = collection ? [{ Id: 'col1', Name: 'Sammlung' }] :
      Array.from({ length: Math.max(0, Math.min(limit, 23 - start)) }, (_, index) =>
        ({ Id: 'm' + (start + index), Name: 'Film ' + (start + index) }));
    const fulfill = () => route.fulfill({ json: { Items: items, StartIndex: start, TotalRecordCount: collection ? 1 : 23 } });
    if (films && start === 20 && delayRefresh) {
      delayRefresh = false;
      refreshMoviePage = () => { items[2].Name = 'Aktualisierter Film'; return fulfill(); };
      return;
    }
    return fulfill();
  });
  await page.route('**/Users/user/Items/m20',r=>r.fulfill({json:{Id:'m20',Name:'Film 20',People:[]}}));
  await page.goto(base+'/?preview=1');await page.locator('#profile-button').click();await page.locator('#settings-open').click();await page.locator('#server-url').fill(base);await page.locator('#settings-back').click();await page.locator('#auth-open').click();await page.locator('#auth-user').fill('Test');await page.locator('#auth-password').fill('test');await page.locator('#auth-submit').click();await page.locator('[data-page="filme"]').click();await page.waitForSelector('[data-movie-id="m0"]');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');
  const position = page.locator('.movie-row-active .list-position-vertical');
  await position.waitFor();
  assert.equal(await position.getAttribute('aria-label'), 'Einträge 1 bis 5 von 23');
  assert.equal(await position.locator('.rail-edge-previous').count(), 0);
  assert.equal(await position.locator('.rail-edge-next').textContent(), 'Noch 18');
  for(let i=1;i<=22;i++){
    if (i === 20) {
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('.movie-paging-status').textContent.includes('Erneut → drücken'));
      assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'm19');
      assert.equal(await position.getAttribute('aria-label'), 'Einträge 16 bis 20 von 23');
      rejectNextPage = false;
    }
await page.keyboard.press('ArrowRight');await page.waitForFunction(id=>document.activeElement.getAttribute('data-movie-id')===id,'m'+i);assert.ok(await page.locator('#section-cards button').count()<=5)}
  assert.equal(await position.getAttribute('aria-label'), 'Einträge 21 bis 23 von 23');
  assert.equal(await position.locator('.rail-edge-next').count(), 0);
  assert.equal(await position.locator('.list-end').textContent(), 'Ende');
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction(() => document.activeElement.getAttribute('data-movie-id') === 'm17');
  assert.equal(await position.getAttribute('aria-label'), 'Einträge 16 bis 20 von 23');
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => document.activeElement.getAttribute('data-movie-id') === 'm22');
  await page.keyboard.press('ArrowRight');assert.equal(await page.locator(':focus').getAttribute('data-movie-id'),'m22');
  const beforeReturn = filmRequests;
  await page.locator('[data-page="start"]').click();
  await page.locator('[data-page="filme"]').click();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'm22');
  assert.equal(filmRequests, beforeReturn, 'Die geladene Filmreihe wird ohne eine neue Jellyfin-Anfrage wiederhergestellt');
  await page.locator('[data-page="start"]').click();
  await page.clock.fastForward(61000);
  delayRefresh = true;
  await page.locator('[data-page="filme"]').click();
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'm22');
  for (let i = 0; i < 25 && !refreshMoviePage; i += 1) await page.waitForTimeout(20);
  assert.ok(refreshMoviePage);
  await refreshMoviePage();
  await page.waitForFunction(() => document.activeElement.getAttribute('aria-label') === 'Aktualisierter Film');
  for(let i=21;i>=20;i--){await page.keyboard.press('ArrowLeft');await page.waitForFunction(id=>document.activeElement.getAttribute('data-movie-id')===id,'m'+i)}
  await page.keyboard.press('ArrowLeft');assert.equal(await page.locator(':focus').getAttribute('data-page'),'filme');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');assert.equal(await page.locator(':focus').getAttribute('data-movie-id'),'m20');await page.keyboard.press('Enter');await page.locator('#detail-modal').waitFor({state:'visible'});await page.keyboard.press('Escape');assert.equal(await page.locator(':focus').getAttribute('data-movie-id'),'m20');
  await page.evaluate(()=>document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:10009,which:10009,bubbles:true})));assert.equal(await page.locator(':focus').getAttribute('data-page'),'filme');assert.equal(await page.locator('#section-view').isVisible(),true);await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');assert.equal(await page.locator(':focus').getAttribute('data-movie-id'),'m20');await page.keyboard.press('Escape');assert.equal(await page.locator(':focus').getAttribute('data-page'),'filme');await page.keyboard.press('Escape');assert.equal(await page.locator(':focus').getAttribute('data-page'),'start');
  await page.locator('[data-page="sammlungen"]').click();await page.locator('[data-action="collection-open"]').click();await page.locator('#section-cards [data-movie-id="m0"]').waitFor();for(let i=0;i<5;i++)await page.keyboard.press('ArrowRight');await page.waitForFunction(()=>document.activeElement.getAttribute('data-movie-id')==='m5');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator(':focus').getAttribute('data-page'),'sammlungen');await page.keyboard.press('ArrowDown');assert.equal(await page.locator(':focus').getAttribute('data-movie-id'),'m5');
 } finally {await browser.close();await new Promise(r=>server.close(r));}
});
