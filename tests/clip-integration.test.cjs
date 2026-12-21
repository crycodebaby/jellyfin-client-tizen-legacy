'use strict';const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');const http=require('node:http');const {spawnSync}=require('node:child_process');const {createRelay}=require('../companion/relay.cjs');
const ffmpeg=process.env.SMAIRYS_TEST_FFMPEG,ffprobe=process.env.SMAIRYS_TEST_FFPROBE;
test('Clip-Dienst erstellt, listet und streamt nur für berechtigten Benutzer',{skip:!ffmpeg||!ffprobe?'FFmpeg nicht konfiguriert':false},async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'smairys-clip-api-')),media=path.join(temp,'media'),clips=path.join(temp,'clips');await fs.mkdir(media);await fs.mkdir(clips);const source=path.join(media,'film.mkv');const generated=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-f','lavfi','-i','testsrc=size=96x64:rate=10','-f','lavfi','-i','sine=frequency=440','-t','4','-c:v','mpeg4','-g','10','-c:a','pcm_s16le',source],{windowsHide:true});assert.equal(generated.status,0);
 const jelly=http.createServer((req,res)=>{let token=/Token="([^"]+)"/.exec(req.headers.authorization||'');token=token&&token[1];res.setHeader('content-type','application/json');if(!['alice-token','bob-token'].includes(token)){res.statusCode=401;return res.end('{}')}if(req.url==='/Users/Me')return res.end(JSON.stringify({Id:token==='alice-token'?'alice':'bob'}));if(req.url.startsWith('/Users/')&&req.url.includes('/Items/film'))return res.end(JSON.stringify({Id:'film',Type:'Movie',MediaSources:[{Id:'source',Path:source,RunTimeTicks:40000000,MediaStreams:[{Type:'Audio',Index:1}]}]}));res.statusCode=404;res.end('{}')});await new Promise(r=>jelly.listen(0,'127.0.0.1',r));const relay=createRelay({host:'127.0.0.1',port:0,clips:{root:clips,ffmpeg,ffprobe,server:'http://127.0.0.1:'+jelly.address().port,mediaRoots:[media]}});await new Promise(r=>relay.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+relay.address().port;
 async function post(endpoint,token,body){return fetch(base+'/api/tv/clips/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,Origin:'null'},body:JSON.stringify(body)})}
 try {let created=await post('create','alice-token',{itemId:'film',mediaSourceId:'source',audioIndex:1,start:1,end:3});assert.equal(created.status,200);let id=(await created.json()).id;let state;for(let i=0;i<100;i++){let r=await post('status','alice-token',{id,itemId:'film'});state=(await r.json()).state;if(state==='ready'||state==='failed')break;await new Promise(r=>setTimeout(r,30))}assert.equal(state,'ready');let list=await post('list','alice-token',{itemId:'film'});assert.equal((await list.json()).length,1);let other=await post('list','bob-token',{itemId:'film'});assert.equal((await other.json()).length,0);assert.equal((await post('status','bob-token',{id,itemId:'film'})).status,400);assert.equal((await post('ticket','bob-token',{id,itemId:'film'})).status,400);let t=(await (await post('ticket','alice-token',{itemId:'film',id})).json()).ticket;let file=await fetch(base+'/api/tv/clips/content/'+t,{headers:{Range:'bytes=0-31'}});assert.equal(file.status,206);assert.equal((await file.arrayBuffer()).byteLength,32);assert.equal((await post('create','invalid',{itemId:'film',mediaSourceId:'source',audioIndex:1,start:1,end:3})).status,400);
 }finally{await new Promise(r=>relay.close(r));await new Promise(r=>jelly.close(r));await fs.rm(temp,{recursive:true,force:true})}
});

test('Parallele Clip-Wiederholung und Dienstneustart behalten den fertigen Auftrag', {skip:!ffmpeg||!ffprobe?'FFmpeg nicht konfiguriert':false}, async () => {
  const {createClipApi} = require('../companion/clip-api.cjs');
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'smairys-clip-retry-'));
  let api;
  try {
    const media = path.join(temp, 'media');
    await fs.mkdir(media);
    const source = path.join(media, 'film.mkv');
    const generated = spawnSync(ffmpeg, ['-loglevel','error','-f','lavfi','-i','testsrc=size=96x64:rate=10','-f','lavfi','-i','sine=frequency=440','-t','4','-c:v','mpeg4','-g','10','-c:a','pcm_s16le',source], {windowsHide:true});
    assert.equal(generated.status, 0);
    const options = {
      root:path.join(temp,'clips'), jobDatabase:path.join(temp,'jobs.sqlite'), server:'http://127.0.0.1:8096',
      mediaRoots:[media], ffmpeg, ffprobe,
      fetch:async (url, request) => ({ok:true,json:async()=>url.endsWith('/Users/Me') ?
        {Id:request.headers.Authorization.includes('bob-token')?'bob':'alice'} :
        {Id:'film',Type:'Movie',MediaSources:[{Id:'source',Path:source,RunTimeTicks:40000000,MediaStreams:[{Type:'Audio',Index:1}]}]}})
    };
    const auth = {token:'alice-token'};
    const clip = {itemId:'film',mediaSourceId:'source',audioIndex:1,start:1,end:3};
    api = createClipApi(options);
    const [first, repeat] = await Promise.all([api.submit(auth, clip), api.submit(auth, clip)]);
    assert.deepEqual(repeat, first);
    let status;
    for (let i=0; i<100; i++) {
      status = await api.status(auth, clip.itemId, first.id);
      if (status.state === 'ready' || status.state === 'failed') break;
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    assert.equal(status.state, 'ready');
    api.close();
    api = null;
    api = createClipApi(options);
    assert.equal((await api.status(auth, clip.itemId, first.id)).state, 'ready');
    await assert.rejects(api.status({token:'bob-token'}, clip.itemId, first.id), /not found/);
    assert.deepEqual(await api.submit(auth, clip), first);
    assert.equal((await api.list(auth, clip.itemId)).length, 1);
  } finally {
    if (api) api.close();
    await fs.rm(temp,{recursive:true,force:true});
  }
});
