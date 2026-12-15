'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');
const { createRelay } = require('../companion/relay.cjs');

test('TV-Profil und Handy tauschen Filme und einen Wiedergabewunsch aus', async (t) => {
 const preview=createPreviewServer(), relay=createRelay({host:'127.0.0.1',port:8787});
 try { await new Promise((resolve,reject)=>relay.once('error',reject).listen(8787,'127.0.0.1',resolve)); }
 catch(e) { if(e.code==='EADDRINUSE') return t.skip('Port 8787 ist belegt'); throw e; }
 await new Promise(resolve=>preview.listen(0,'127.0.0.1',resolve));
 const tvUrl=`http://127.0.0.1:${preview.address().port}`;
 const browser=await chromium.launch({headless:true}); const tv=await browser.newPage({viewport:{width:1920,height:1080}}); const phone=await browser.newPage({viewport:{width:390,height:844}}); let pairToken='', pairCalls=0;
 try {
  await tv.addInitScript(()=>{window.webapis={avplay:{state:'NONE',open(){this.state='IDLE'},close(){this.state='NONE'},stop(){this.state='IDLE'},setListener(){},setDisplayRect(){},prepareAsync(ok){this.state='READY';setTimeout(ok,0)},play(){this.state='PLAYING'},pause(){this.state='PAUSED'},seekTo(ms,ok){setTimeout(ok,0)},getState(){return this.state},getCurrentTime(){return 1000},getDuration(){return 120000},getTotalTrackInfo(){return []},getCurrentStreamInfo(){return []}}};});
  await tv.route('http://127.0.0.1:8787/**', async route=>{
    const request=route.request(), url=request.url();
    if(url.endsWith('/api/pair') && ++pairCalls === 1) return route.abort('connectionrefused');
    if(url.endsWith('/api/tv/qr')) return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({svg:'<svg xmlns="http://www.w3.org/2000/svg"></svg>'}),headers:{'access-control-allow-origin':'*'}});
    const headers={...request.headers(),origin:'null'}; delete headers.host; delete headers['content-length'];
    const response=await fetch(url,{method:request.method(),headers,body:request.postData() || undefined}); const body=await response.text();
    if(url.endsWith('/api/pair')&&response.ok) pairToken=JSON.parse(body).pairToken;
    await route.fulfill({status:response.status,contentType:'application/json',body,headers:{'access-control-allow-origin':'*'}});
  });
  await tv.route('**/Genres?*', route=>route.fulfill({json:{Items:[],StartIndex:0,TotalRecordCount:0}}));
  await tv.route('**/Users/AuthenticateByName',route=>route.fulfill({json:{AccessToken:'token',User:{Id:'user',Name:'Test'}}}));
  let favorite = false;
  await tv.route('**/Users/user/FavoriteItems/film1', route => {
    favorite = route.request().method() === 'POST';
    return route.fulfill({json:{IsFavorite:favorite}});
  });
  await tv.route('**/Users/user/Items/film1',route=>route.fulfill({json:{Id:'film1',Name:'Ein Film',ProductionYear:2020,RunTimeTicks:54000000000,Overview:'Eine Reise beginnt.',UserData:{IsFavorite:favorite},People:[{Id:'actor1',Type:'Actor',Name:'Kim Beispiel',Role:'Pilotin'}]}}));
  await tv.route('**/Items/film1/PlaybackInfo',route=>route.fulfill({json:{PlaySessionId:'session',MediaSources:[{Id:'source',SupportsDirectPlay:true}]}}));
  await tv.route('**/Sessions/Playing**',route=>route.fulfill({status:204,body:''}));
  await tv.route('**/Items?*',route=>{let p=new URL(route.request().url()).searchParams;return route.fulfill({json:{Items:[{Id:'film1',Name:'Ein Film'}],StartIndex:Number(p.get('startIndex'))||0,TotalRecordCount:1}})});
  await tv.goto(tvUrl + '/?preview=1'); await tv.locator('#profile-button').focus(); await tv.keyboard.press('Enter'); await tv.locator('#settings-open').click(); await tv.locator('#server-url').fill(tvUrl); await tv.locator('#settings-back').click(); await tv.locator('#auth-open').click(); await tv.locator('#auth-user').fill('Test'); await tv.locator('#auth-password').fill('test'); await tv.locator('#auth-submit').click();
  await tv.locator('#profile-button').click(); await tv.locator('#phone-open').click();
  const retry=tv.locator('#phone-retry');
  await retry.waitFor();
  assert.equal(await retry.evaluate(element=>element===document.activeElement),true);
  assert.equal(await tv.locator('#phone-stop').isVisible(),false);
  await tv.keyboard.press('Enter');
  await tv.getByText('QR-Code scannen.').waitFor(); assert.equal(pairToken.length,43);
  assert.equal(await retry.isVisible(),false);
  await phone.goto('http://127.0.0.1:8787/#'+pairToken); await phone.locator('.device-options summary').click(); await phone.locator('#device-name').fill('Mein iPhone'); await phone.locator('#device-form button').click(); await phone.getByText('Name auf dem Fernseher aktualisiert.').waitFor(); await tv.getByText('Mein iPhone verbunden', {exact:true}).waitFor(); const card = phone.getByRole('button',{name:'Ein Film',exact:true});
  assert.equal(await card.locator('h3, p').count(),0);
  await card.click();
  const detail = phone.locator('#film-detail');
  await detail.getByText('Eine Reise beginnt.').waitFor();
  await detail.getByText('2020 · 90 Min.').waitFor();
  await detail.getByText('Kim Beispiel').waitFor();
  await detail.getByText('Pilotin').waitFor();
  await detail.getByRole('button',{name:'Merken',exact:true}).click();
  await detail.getByRole('button',{name:'Gemerkt',pressed:true}).waitFor();
  assert.equal(favorite,true);
  assert.equal(await tv.locator('#player-view').isVisible(),false);
  await detail.getByRole('button',{name:'Zurück zur Liste'}).click();
  assert.equal(await card.evaluate(element=>element===document.activeElement),true);
  await card.click();
  await detail.getByRole('button',{name:'Gemerkt',pressed:true}).click();
  await detail.getByRole('button',{name:'Merken',pressed:false}).waitFor();
  assert.equal(favorite,false);
  await detail.getByRole('button',{name:'Auf Fernseher abspielen'}).click();
  await tv.locator('#player-view').waitFor({state:'visible'}); await tv.waitForFunction(() => ['Wiedergabe','Film konnte nicht geladen werden.','Wiedergabe nicht verfügbar.','Wiedergabe fehlgeschlagen.'].includes(document.getElementById('player-status').textContent), null, {timeout:5000}); assert.equal(await tv.locator('#player-status').textContent(),'Wiedergabe'); await phone.getByText('An den Fernseher gesendet.').waitFor();
 } finally { await browser.close(); await new Promise(resolve=>preview.close(resolve)); await new Promise(resolve=>relay.close(resolve)); }
});
