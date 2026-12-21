'use strict';
const crypto=require('node:crypto');
const {createClipWorker,validateClipRequest}=require('./clip-worker.cjs');
const {createClipReader}=require('./clip-reader.cjs');
const {createClipCatalog}=require('./clip-catalog.cjs');
const {createJellyfinClipResolver}=require('./clip-jellyfin.cjs');
const {DatabaseSync}=require('node:sqlite');

const retryWindow = 5 * 60 * 1000;
const statusRetention = 24 * 60 * 60 * 1000;

// Internal API; transport and origin enforcement are supplied by the caller.
function createClipApi(options) {
  const resolver=createJellyfinClipResolver(options);
  const worker=createClipWorker({root:options.root,ffmpeg:options.ffmpeg,ffprobe:options.ffprobe,resolveSource:resolver,recordFailure:options.recordFailure});
  const reader=createClipReader(options.root,async(auth,itemId)=>{const user=await resolver.authorizeMovie(auth,itemId);return {id:user.id};});
  const catalog = createClipCatalog(options.root);
  const database = new DatabaseSync(options.jobDatabase || ':memory:');
  database.exec(`CREATE TABLE IF NOT EXISTS clip_jobs (
    id TEXT PRIMARY KEY, owner TEXT NOT NULL, item TEXT NOT NULL, fingerprint TEXT NOT NULL, created INTEGER NOT NULL
  ); CREATE INDEX IF NOT EXISTS clip_jobs_retry ON clip_jobs(fingerprint, created);`);
  const recent = database.prepare('SELECT id FROM clip_jobs WHERE fingerprint = ? AND created >= ? ORDER BY created DESC LIMIT 1');
  const activeJob = database.prepare('SELECT id FROM clip_jobs WHERE id = ? AND owner = ? AND item = ?');
  const addJob = database.prepare('INSERT INTO clip_jobs (id, owner, item, fingerprint, created) VALUES (?, ?, ?, ?, ?)');
  const removeJob = database.prepare('DELETE FROM clip_jobs WHERE id = ?');
  const prune = database.prepare('DELETE FROM clip_jobs WHERE created < ?');
  const requests = new Map(), tickets = new Map();
  const now=options.now||Date.now;
  function clean(){for(const [id,t] of tickets)if(t.expires<=now())tickets.delete(id);}

  async function jobState(owner, item, id) {
    const live = worker.status(id);
    if (live && live.state !== 'ready') return live.state;
    return await catalog.read(owner, item, id) ? 'ready' : 'failed';
  }

  async function submit(auth,body){
    validateClipRequest(body);
    const user=await resolver.authorizeMovie(auth,body.itemId);
    const fingerprint = crypto.createHash('sha256').update(JSON.stringify([
      user.id, body.itemId, body.mediaSourceId, body.audioIndex, body.start, body.end
    ])).digest('hex');
    if (requests.has(fingerprint)) return requests.get(fingerprint);
    const request = (async () => {
      prune.run(now() - statusRetention);
      const previous = recent.get(fingerprint, now() - retryWindow);
      if (previous && await jobState(user.id, body.itemId, previous.id) !== 'failed') return {id:previous.id};
      try { await resolver.resolveAuthorizedSource(user, body); }
      catch (error) {
        if (typeof options.recordFailure === 'function') options.recordFailure('preflight');
        throw error;
      }
      const id = crypto.randomBytes(16).toString('hex');
      addJob.run(id, user.id, body.itemId, fingerprint, now());
      try { worker.submit(auth, body, id); }
      catch (error) { removeJob.run(id); throw error; }
      return {id};
    })();
    requests.set(fingerprint, request);
    try { return await request; }
    finally { requests.delete(fingerprint); }
  }
  async function status(auth,itemId,id){
    const user = await resolver.authorizeMovie(auth, itemId);
    prune.run(now() - statusRetention);
    if (!activeJob.get(id, user.id, itemId)) throw Error('not found');
    return {id, state:await jobState(user.id, itemId, id)};
  }
  async function list(auth,itemId){return reader.list(auth,itemId);}
  async function ticket(auth,itemId,id,peer){
    clean();if(tickets.size>=100)throw Error('busy');
    const probe=await reader.open(auth,itemId,id);probe.stream.destroy();
    const key=crypto.randomBytes(32).toString('base64url');tickets.set(key,{auth:{token:auth.token},itemId,id,peer,expires:now()+600000});return {ticket:key};
  }
  async function open(key,peer,range){
    clean();const ticket=tickets.get(key);if(!ticket||ticket.peer!==peer)throw Error('unauthorized');
    return reader.open(ticket.auth,ticket.itemId,ticket.id,range);
  }
  return {submit,status,list,ticket,open,close:()=>database.close()};
}
module.exports={createClipApi};
