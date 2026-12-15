'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');
test('Lokaler Trailer startet nur auf Wunsch und verändert keinen Filmfortschritt', async () => {
 const server=createPreviewServer(); await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base = 'http://127.0.0.1:' + server.address().port;
 const browser=await chromium.launch({headless:true}); const page=await browser.newPage({viewport:{width:1920,height:1080}}); const calls=[];
 let finishDetails;
 const detailsPending = new Promise(resolve => { finishDetails = resolve; });
 let trailerLookups = 0;
 try {
  await page.addInitScript(()=>{window.avplayTest={state:'NONE', open(url){this.url=url;this.state='IDLE'},close(){this.state='NONE'},stop(){this.state='IDLE'},setListener(){},setDisplayRect(){},prepareAsync(ok){this.state='READY';setTimeout(ok,0)},play(){this.state='PLAYING'},pause(){this.state='PAUSED'},seekTo(ms,ok){ok()},getState(){return this.state},getCurrentTime(){return 1000},getDuration(){return 30000},getTotalTrackInfo(){return []},getCurrentStreamInfo(){return []}};window.webapis={avplay:window.avplayTest};});
  await page.route('**/Genres?*', route=>route.fulfill({json:{Items:[],StartIndex:0,TotalRecordCount:0}}));
  await page.route('**/Users/AuthenticateByName',r=>r.fulfill({json:{AccessToken:'token',User:{Id:'user',Name:'Test'}}}));
  await page.route('**/Items?*',r=>{const u=new URL(r.request().url());return r.fulfill({json:{Items:[{Id:'film1',Name:'Film',BackdropImageTags:['test']}],StartIndex:Number(u.searchParams.get('startIndex'))||0,TotalRecordCount:1}})});
  await page.route('**/Users/user/Items/film1',async r=>{
    await detailsPending;
    return r.fulfill({json:{Id:'film1',Name:'Film',RunTimeTicks:1200000000,UserData:{PlaybackPositionTicks:500000000},People:[{Id:'actor1',Name:'Testperson',Type:'Actor'}]}});
  });
  await page.route('**/Items/film1/LocalTrailers?*',r=>{trailerLookups++;return r.fulfill({json:[{Id:'trailer1',Type:'Trailer',Path:'ignored',Url:'https://untrusted.invalid/'}]});});
  await page.route('**/Items/*/PlaybackInfo',r=>{calls.push(new URL(r.request().url()).pathname);return r.fulfill({json:{PlaySessionId:'session',MediaSources:[{Id:'source',SupportsDirectPlay:true}]}})});
  await page.route('**/Sessions/Playing**',r=>{calls.push('report');return r.fulfill({status:204,body:''})});
  await page.goto(base+'/?preview=1'); await page.locator('#profile-button').click(); await page.locator('#settings-open').click();await page.locator('#server-url').fill(base);await page.locator('#settings-back').click();await page.locator('#auth-open').click();await page.locator('#auth-user').fill('Test');await page.locator('#auth-password').fill('test');await page.locator('#auth-submit').click();
  await page.locator('[data-movie-id="film1"]').first().click();
  assert.equal(await page.locator('#cast-status').textContent(), 'Besetzung wird geladen …');
  assert.equal(await page.locator('#detail-backdrop').getAttribute('src'), null);
  assert.equal(trailerLookups, 0);
  finishDetails();
  await page.locator('.cast-card').waitFor({state:'visible'});
  await page.locator('#trailer-button').waitFor({state:'visible'});
  assert.equal(trailerLookups, 1);
  assert.equal(calls.length,0);
  await page.locator('#trailer-button').focus(); await page.keyboard.press('Enter');await page.getByText('Wiedergabe',{exact:true}).waitFor();
  assert.deepEqual(calls,['/Items/trailer1/PlaybackInfo']);assert.ok((await page.evaluate(()=>window.avplayTest.url)).startsWith(base + '/Videos/trailer1/'));
  await page.keyboard.press('Escape');assert.equal(await page.locator(':focus').getAttribute('id'),'trailer-button');assert.equal(calls.includes('report'),false);
 } finally {finishDetails();await browser.close();await new Promise(r=>server.close(r));}
});
