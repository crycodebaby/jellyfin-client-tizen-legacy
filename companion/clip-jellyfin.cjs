'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');

const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value);
function within(root, file) {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative);
}

function localRoot(value) {
  if (typeof value !== 'string' || /[\x00-\x1f]/.test(value) || !path.isAbsolute(value)) return false;
  const normalized = path.resolve(value);
  return normalized !== path.parse(normalized).root && (process.platform !== 'win32' || /^[a-z]:\\/i.test(normalized));
}

async function libraryRoots(directory) {
  const entries = (await fs.readdir(directory, { withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name.endsWith('.mblink'));
  if (!entries.length || entries.length > 64) throw new Error('library unavailable');
  const roots = await Promise.allSettled(entries.map(async entry => {
    const link = path.join(directory, entry.name);
    if ((await fs.lstat(link)).size > 4096) return null;
    const root = (await fs.readFile(link, 'utf8')).replace(/^\uFEFF/, '').trim();
    return localRoot(root) ? path.resolve(root) : null;
  }));
  return roots.filter(result => result.status === 'fulfilled' && result.value).map(result => result.value);
}

function createJellyfinClipResolver(options) {
  const base = new URL(options.server);
  const library = options.mediaLibrary;
  const staticRoots = Array.isArray(options.mediaRoots) && options.mediaRoots.length && options.mediaRoots.every(localRoot);
  if (!['http:','https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash ||
      (library ? (!localRoot(library.directory) || !Array.isArray(library.volumes) || !library.volumes.length ||
        !library.volumes.every(value => typeof value === 'string' && /^\d+$/.test(value) && value !== '0')) : !staticRoots)) {
    throw new Error('invalid configuration');
  }
  const prefix = base.href.replace(/\/+$/, '');
  const request = options.fetch || fetch;
  async function get(resource, token) {
    const response = await request(prefix + resource, {headers:{Authorization:'MediaBrowser Client="Smairys%20Clips", Device="Server", DeviceId="smairys-clips", Version="1.0", Token="'+encodeURIComponent(token)+'"'},redirect:'error',signal:AbortSignal.timeout(8000)});
    if (!response.ok) throw new Error('jellyfin unavailable');
    return response.json();
  }
  async function authorizeMovie(auth, itemId) {
    if (!auth || typeof auth.token !== 'string' || !auth.token || auth.token.length > 4096 || /[\x00-\x1f\x7f"\\]/.test(auth.token) || !safeId(itemId)) throw new Error('unauthorized');
    const user = await get('/Users/Me',auth.token);
    if (!user || !safeId(user.Id)) throw new Error('unauthorized');
    const item = await get('/Users/'+encodeURIComponent(user.Id)+'/Items/'+encodeURIComponent(itemId)+'?fields=MediaSources,Path',auth.token);
    if (!item || item.Id !== itemId || item.Type !== 'Movie') throw new Error('item unavailable');
    return {id:user.Id,item};
  }
  async function resolveSource(auth, clip) {
    return resolveAuthorizedSource(await authorizeMovie(auth, clip.itemId), clip);
  }
  async function resolveAuthorizedSource(authorized, clip) {
    if (!clip || !safeId(clip.mediaSourceId)) throw new Error('unauthorized');
    const item = authorized.item;
    if (!Array.isArray(item.MediaSources)) throw new Error('item unavailable');
    const matches = item.MediaSources.filter(s=>s && s.Id===clip.mediaSourceId);
    if (matches.length !== 1 || typeof matches[0].Path !== 'string' || !path.isAbsolute(matches[0].Path) || !Array.isArray(matches[0].MediaStreams)) throw new Error('source unavailable');
    const source=matches[0], audio=source.MediaStreams.filter(s=>s && s.Type==='Audio' && s.Index===clip.audioIndex);
    if (audio.length !== 1 || !Number.isFinite(source.RunTimeTicks) || source.RunTimeTicks <= 0) throw new Error('source unavailable');
    const durationSeconds = source.RunTimeTicks / 10000000;
    if (clip.end > durationSeconds) throw new Error('source unavailable');
    const roots = library ? await libraryRoots(library.directory) : options.mediaRoots;
    const candidates = roots.filter(root => within(root, source.Path));
    if (!candidates.length) throw new Error('source outside library');
    const file = await fs.realpath(source.Path);
    const media = await fs.stat(file, { bigint: true });
    const checks = await Promise.allSettled(candidates.map(async root => {
      const canonical = await fs.realpath(root);
      if (!within(canonical, file)) return false;
      if (!library) return true;
      if (path.relative(root, canonical) !== '') return false;
      const dir = await fs.stat(canonical, { bigint: true });
      return dir.dev === media.dev && library.volumes.includes(String(dir.dev));
    }));
    if (!media.isFile() || !checks.some(result => result.status === 'fulfilled' && result.value)) throw new Error('source unavailable');
    return {userId:authorized.id,path:file,audioIndex:clip.audioIndex,durationSeconds};
  }
  resolveSource.authorizeMovie = authorizeMovie;
  resolveSource.resolveAuthorizedSource = resolveAuthorizedSource;
  return resolveSource;
}
module.exports = {createJellyfinClipResolver};
