'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');
const {createJellyfinClipResolver}=require('../companion/clip-jellyfin.cjs');
test('Clip-Quelle verwendet serverseitige Benutzer- und Filmrechte, Medienfassung und erlaubte Verzeichnisse',async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'smairys-source-'));try{
  const root=path.join(temp,'movies');await fs.mkdir(root);const file=path.join(root,'movie.mkv');await fs.writeFile(file,'fixture');let deny=false,selected=file,requested=[];
  const fake=async(url,opts)=>{requested.push(url);assert.match(opts.headers.Authorization,/Token=/);if(deny)return {ok:false};return {ok:true,json:async()=>url.endsWith('/Users/Me')?{Id:'user-a'}:{Id:'film',Type:'Movie',MediaSources:[{Id:'source',Path:selected,RunTimeTicks:40000000,MediaStreams:[{Type:'Video',Index:0},{Type:'Audio',Index:1}]}]}}};
  const resolve=createJellyfinClipResolver({server:'http://127.0.0.1:8096',mediaRoots:[root],fetch:fake});const clip={itemId:'film',mediaSourceId:'source',audioIndex:1,start:1,end:2};
  const found=await resolve({token:'session-token'},clip);assert.equal(found.userId,'user-a');assert.equal(found.path,await fs.realpath(file));assert.equal(found.durationSeconds,4);assert.match(requested[1],/\/Users\/user-a\/Items\/film/);
  await assert.rejects(()=>resolve({token:'session-token'},{...clip,mediaSourceId:'other'}));await assert.rejects(()=>resolve({token:'session-token'},{...clip,audioIndex:0}));
  const outside=path.join(temp,'outside.mkv');await fs.writeFile(outside,'fixture');selected=outside;await assert.rejects(()=>resolve({token:'session-token'},clip));
  deny=true;await assert.rejects(()=>resolve({token:'session-token'},clip));await assert.rejects(()=>resolve({token:'bad\nvalue'},clip));
 }finally{await fs.rm(temp,{recursive:true,force:true})}
});

test('Bibliotheksverknüpfungen werden neu gelesen und ein Offline-Ordner blockiert keine andere Quelle', async () => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'smairys-library-'));
  try {
    const library = path.join(temp, 'library');
    const media = path.join(temp, 'movies');
    const other = path.join(temp, 'movies-other');
    await Promise.all([library, media, other].map(dir => fs.mkdir(dir)));
    const film = path.join(media, 'movie.mkv');
    await fs.writeFile(film, 'fixture');
    await fs.writeFile(path.join(library, 'offline.mblink'), path.join(temp, 'offline'));
    const linked = path.join(library, 'film.mblink');
    await fs.writeFile(linked, '\uFEFF' + media + '\r\n');
    const volume = (await fs.stat(media, { bigint: true })).dev;
    const fetch = async url => ({ok:true,json:async()=>url.endsWith('/Users/Me') ? {Id:'user'} : {
      Id:'film',Type:'Movie',MediaSources:[{Id:'source',Path:film,RunTimeTicks:40000000,MediaStreams:[{Type:'Audio',Index:1}]}]
    }});
    const config = {server:'http://127.0.0.1:8096',mediaLibrary:{directory:library,volumes:[String(volume)]},mediaRoots:[media],fetch};
    const resolve = createJellyfinClipResolver(config);
    const auth = {token:'session-token'};
    const clip = {itemId:'film',mediaSourceId:'source',audioIndex:1,start:1,end:2};
    assert.equal((await resolve(auth, clip)).path, await fs.realpath(film));
    const wrongVolume = createJellyfinClipResolver({...config,mediaLibrary:{directory:library,volumes:[String(volume+1n)]}});
    await assert.rejects(wrongVolume(auth, clip), /source unavailable/);
    await fs.writeFile(linked, other);
    await assert.rejects(resolve(auth, clip), /source outside library/);
    await fs.writeFile(linked, other + '\r\n' + media);
    await assert.rejects(resolve(auth, clip), /source outside library/);
  } finally { await fs.rm(temp,{recursive:true,force:true}); }
});
