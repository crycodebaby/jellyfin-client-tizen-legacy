'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createPreviewServer } = require('../scripts/preview.cjs');

test('Neue Filme und Gesehenfilter nutzen Jellyfin und sind per Fernbedienung erreichbar', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const requests = [];
  const actorName = 'Alex Star von der langen Schauspielerfamilie';
  let failBrowse = false;
  let emptyFavorites = true;
  let finishBrowse;
  let finishRetry;
  let holdRetry = false;
  const retryResponse = new Promise(resolve => { finishRetry = resolve; });
  const browseFailure = new Promise(resolve => { finishBrowse = resolve; });
  try {
    await page.clock.install({ time: new Date(2026, 0, 1, 23, 30, 0) });
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user', Name: 'Test' } } }));
    await page.route('**/Genres?*', route => route.fulfill({ json: { Items: [{ Id: 'genre1', Name: 'Action' }, { Id: 'genre2', Name: 'Drama' }], StartIndex: 0, TotalRecordCount: 2 } }));
    await page.route('**/Persons?*', route => route.fulfill({ json: { Items: [{ Id: 'actor1', Name: actorName }], StartIndex: 0, TotalRecordCount: 1 } }));
    await page.route('**/Users/user/Items/latest0', route => route.fulfill({ json: { Id: 'latest0', Name: 'Film 0', ProductionYear: 2020, RunTimeTicks: 72000000000, Genres: ['Action', 'Drama'], People: [] } }));
    await page.route('**/Users/user/Items/latest1', route => route.fulfill({ json: { Id: 'latest1', Name: 'Film 1', RunTimeTicks: 72000000000, UserData: { PlaybackPositionTicks: 18000000000 }, People: [] } }));
    await page.route('**/Items?*', async route => {
      const q = new URL(route.request().url()).searchParams;
      requests.push({ sort: q.get('sortBy'), order: q.get('sortOrder'), years: q.get('years'), filter: q.get('filters'), played: q.get('isPlayed'), favorite: q.get('isFavorite'), start: q.get('startIndex'), genre: q.get('genreIds'), actor: q.get('personIds') });
      const latest = q.get('sortBy') === 'DateCreated';
      const favorite = q.get('isFavorite') === 'true';
      const discover = !favorite && ['SortName', 'ProductionYear,SortName'].includes(q.get('sortBy'));
      if (discover && failBrowse) {
        failBrowse = false;
        await browseFailure;
        return route.fulfill({ status: 500 });
      }
      if (discover && holdRetry) { holdRetry = false; await retryResponse; }
      const items = favorite && emptyFavorites ? [] : latest ? Array.from({ length: 5 }, (_, i) => ({ Id: `latest${i}`, Name: `Film ${i}` })) : (favorite || discover ? [{ Id: 'm1', Name: 'Ein Film', UserData: { PlayedPercentage: 35 } }] : []);
      if (favorite && !emptyFavorites && q.get('isPlayed') !== 'false' && q.get('enableUserData') === 'true') {
        items.push({ Id: 'saved-seen', Name: 'Gesehener Favorit', ProductionYear: 2011,
          RunTimeTicks: 1000000000, UserData: { Played: true, PlaybackPositionTicks: 250000000 } });
      }
      if (discover && !q.has('isPlayed')) {
        items.push(
          { Id: 'seen', Name: 'Gesehener Film', ProductionYear: 2011, UserData: { Played: true, PlayedPercentage: 100 } },
          { Id: 'rewatch', Name: 'Ein sehr langer Filmtitel für drei Zeilen', RunTimeTicks: 1000000000,
            UserData: { Played: true, PlayedPercentage: 100, PlaybackPositionTicks: 250000000 } }
        );
      }
      route.fulfill({ json: { Items: items, StartIndex: Number(q.get('startIndex')), TotalRecordCount: items.length } });
    });
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click(); await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test'); await page.locator('#auth-password').fill('password'); await page.locator('#auth-submit').click();
    emptyFavorites = true;
    await page.locator('[data-page="merkliste"]').click();
    await page.locator('#watchlist-browse').waitFor({ state: 'visible' });
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'watchlist-browse');
    assert.equal(await page.locator(':focus').textContent(), 'Filme entdecken');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'discover-search');
    assert.equal(await page.locator('[data-page="filme"]').getAttribute('aria-current'), 'page');
    emptyFavorites = false;
    await page.locator('[data-page="start"]').click();
    await page.locator('#home-shortcut-latest').click();
    await page.locator('#home-latest [data-movie-id="latest0"]').waitFor();
    assert.ok(requests.some(r => r.sort === 'DateCreated' && r.start === '0'));
    await page.locator('#home-latest [data-movie-id="latest0"]').click();
    await page.waitForFunction(() => document.getElementById('detail-metadata').textContent === '2020 · 2 Std. · Endet um 01:30 Uhr · Action · Drama');
    await page.clock.runFor(60000);
    await page.waitForFunction(() => document.getElementById('detail-metadata').textContent.indexOf('01:31 Uhr') !== -1);
    assert.equal(await page.locator('#app').evaluate(node => node.scrollTop), 0);
    assert.ok(await page.locator('#detail-modal').evaluate(node => node.getBoundingClientRect().top >= 0));
    await page.keyboard.press('Escape');
    await page.locator('#home-latest [data-movie-id="latest1"]').click();
    await page.waitForFunction(() => document.getElementById('detail-metadata').textContent === '2 Std. · Endet um 01:01 Uhr');
    await page.keyboard.press('Escape');
    await page.locator('[data-page="merkliste"]').click();
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    const watchedFavorite = page.locator('[data-movie-id="saved-seen"]');
    const watchedMarker = watchedFavorite.locator('.watchlist-watched');
    await watchedMarker.waitFor();
    assert.equal(await watchedMarker.textContent(), '');
    assert.equal(await watchedFavorite.getAttribute('aria-label'), 'Gesehener Favorit, gesehen');
    assert.equal(await page.locator('[data-movie-id="m1"] .watchlist-watched').count(), 0);
    const art = await watchedFavorite.locator('.poster').boundingBox();
    const marker = await watchedMarker.boundingBox();
    const progress = await watchedFavorite.locator('.card-progress').boundingBox();
    assert.ok(marker.y >= art.y + art.height && marker.x > progress.x + progress.width);
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'favorites-filter');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('favorites-filter').textContent === 'Ungesehen');
    await page.waitForTimeout(100);
    assert.ok(requests.some(r => r.favorite === 'true' && r.played === 'false'));
    assert.equal(await page.locator('[data-movie-id="saved-seen"]').count(), 0);
    await page.locator('#profile-button').click();
    await page.locator('#auth-logout').click();
    await page.locator('#profile-button').click();
    await page.locator('#auth-open').click();
    await page.locator('#auth-password').fill('password');
    failBrowse = true;
    await page.locator('#auth-submit').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-page') === 'filme');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'discover-search');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'discover-search');
    finishBrowse();
    await page.locator('#movie-retry').waitFor();
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('data-page'), 'filme');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'movie-retry');
    holdRetry = true;
    await page.keyboard.press('Enter');
    const retry = page.getByRole('button', { name: 'Lädt …' });
    assert.equal(await retry.getAttribute('aria-busy'), 'true');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'movie-retry');
    assert.deepEqual(await retry.evaluate(button => {
      const app = document.getElementById('app');
      const original = app.className;
      const symbol = button.querySelector('svg');
      try {
        return ['full', 'reduced', 'off'].map(mode => {
          app.className = original.replace(/\bmotion-(full|reduced|off)\b/, 'motion-' + mode);
          return getComputedStyle(symbol).animationName;
        });
      } finally { app.className = original; }
    }), ['smairys-orbit', 'none', 'none']);
    finishRetry();
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    assert.equal(await page.locator('#movie-retry').getAttribute('aria-busy'), null);
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'm1');
    assert.equal(await page.locator('#movie-retry').isVisible(), false);
    await page.locator('[data-movie-id="seen"]').focus();
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-filter');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'seen');
    assert.equal(await page.locator('#favorites-filter').textContent(), 'Alle Filme');
    await page.locator('#favorites-filter').click(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'favorites-filter');
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    assert.ok(requests.some(r => r.sort === 'SortName' && r.favorite === null && r.played === 'false'));
    assert.equal(await page.locator('#favorites-filter').isVisible(), true);
    await page.locator('#genre-filter').waitFor({ state: 'visible' });
    await page.locator('#genre-filter').click();
    await page.locator('[data-genre-id="genre1"]').waitFor();
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'genre1');
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'genre2');
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-apply');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('genre-filter').textContent === '2 Genres');
    await page.waitForTimeout(100);
    assert.ok(requests.some(r => r.genre === 'genre1,genre2' && r.played === 'false'));
    await page.locator('#collection-actor-filter').click(); await page.locator('#collection-actor-search').fill('Alex'); await page.clock.runFor(400); await page.locator('[data-actor-id=actor1]').click();
    assert.ok(requests.some(r => r.genre === 'genre1,genre2' && r.actor === 'actor1'));
    assert.equal(await page.locator('#focused-filter-value').textContent(), actorName);
    await page.locator('#genre-filter').focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'period-filter');
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    assert.equal(await page.locator('#period-filter').textContent(), 'Vor 1970');
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    const classicYears = Array.from({ length: 90 }, (_, i) => 1880 + i).join(',');
    assert.ok(requests.some(r => r.years === classicYears && r.genre === 'genre1,genre2' && r.actor === 'actor1' && r.played === 'false'));
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'sort-filter');
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    assert.equal(await page.locator('#sort-filter').textContent(), 'Älteste zuerst');
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    assert.ok(requests.some(r => r.sort === 'ProductionYear,SortName' && r.order === 'Ascending' && r.years === classicYears));
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    assert.ok(requests.some(r => r.sort === 'ProductionYear,SortName' && r.order === 'Descending' && r.years === classicYears));
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'sort-filter');
    assert.equal(await page.locator('#sort-filter').textContent(), 'Neueste zuerst');
    await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
    assert.ok(requests.some(r => r.sort === 'DateCreated' && r.genre === 'genre1,genre2' && r.played === 'false' && r.years === classicYears));
    await page.locator('#discover-search').click();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'search-input');
    assert.equal(await page.locator('[aria-current="page"]').getAttribute('data-page'), 'filme');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'discover-search');
    assert.equal(await page.locator('#collection-actor-filter').textContent(), actorName);
    assert.equal(await page.locator('#sort-filter').textContent(), 'Zuletzt hinzugefügt');
    assert.equal(await page.locator('#period-filter').textContent(), 'Vor 1970');
    await page.locator('[data-page="merkliste"]').click();
    await page.locator('[data-page="filme"]').click();
    assert.equal(await page.locator('#genre-filter').textContent(), '2 Genres');
    assert.equal(await page.locator('#collection-actor-filter').textContent(), actorName);
    assert.equal(await page.locator('#sort-filter').textContent(), 'Zuletzt hinzugefügt');
    await page.locator('#favorites-filter').click();
    await page.getByRole('button', { name: 'Angefangen', exact: true }).click();
    await page.locator('#section-cards [data-movie-id="latest0"]').waitFor();
    assert.ok(requests.some(r => r.filter === 'IsResumable' && r.years === classicYears && r.actor === 'actor1'));
    const requestCount = requests.length;
    await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'favorites-filter');
    assert.equal(await page.locator('#filter-reset').isVisible(), false);
    await page.waitForTimeout(100);
    assert.ok(requests.slice(requestCount).some(r => r.sort === 'SortName' && r.genre === null && r.actor === null && r.played === null && r.years === null && r.filter === null));
    await page.locator('[data-movie-id="seen"] .home-played').waitFor({ state: 'visible' });
    for (const [id, marker] of [['seen', '.home-played'], ['m1', '.card-progress']]) {
      const card = page.locator(`[data-movie-id="${id}"]`);
      assert.ok(await card.evaluate((node, selector) =>
        node.querySelector(selector).getBoundingClientRect().top >= node.querySelector('.poster').getBoundingClientRect().bottom, marker));
    }
    assert.equal(await page.locator('[data-movie-id="seen"] .card-progress').count(), 0);
    assert.equal(await page.locator('[data-movie-id="m1"] .home-played').count(), 0);
    const rewatch = page.locator('[data-movie-id="rewatch"]');
    assert.match(await rewatch.getAttribute('class'), /\bis-watched\b/);
    assert.doesNotMatch(await page.locator('[data-movie-id="m1"]').getAttribute('class'), /\bis-watched\b/);
    assert.equal(await rewatch.locator('.home-played').textContent(), 'Gesehen');
    assert.equal(await rewatch.locator('.home-progress').evaluate(node => node.style.width), '25%');
    assert.ok(await rewatch.evaluate(card => {
      const poster = card.querySelector('.poster').getBoundingClientRect();
      const badge = card.querySelector('.home-played').getBoundingClientRect();
      const progress = card.querySelector('.card-progress').getBoundingClientRect();
      const nextRow = document.querySelector('.movie-row-preview').getBoundingClientRect();
      return poster.bottom < badge.top && badge.bottom < progress.top &&
        badge.right <= poster.right && progress.bottom < nextRow.top;
    }));
    await page.locator('#sort-filter').click();
    await page.getByRole('button', { name: 'Älteste zuerst', exact: true }).click();
    await page.locator('#section-cards [data-movie-id="m1"]').waitFor();
    assert.ok(requests.some(r => r.order === 'Ascending' && r.sort === 'ProductionYear,SortName' &&
      r.years.split(',').at(0) === '1880' && r.years.split(',').at(-1) === '2099' && r.actor === null && r.genre === null));

  } finally { finishBrowse(); finishRetry(); await browser.close(); await new Promise(resolve => server.close(resolve)); }
});

test('Genre-Raster behält beim Laden den Fokus und stellt ihn nach einer Wiederholung wieder her', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const longGenre = 'Historische Abenteuerkomödien und fantastische Jugendbuchverfilmungen';
  const genres = Array.from({ length: 31 }, (_, index) => ({
    Id: `genre${index}`, Name: index === 0 ? 'Action' : (index === 1 || index === 27 ? longGenre : `Genre ${index}`)
  }));
  let initialAttempts = 0;
  let failInitial, finishInitialRetry;
  const initialFailure = new Promise(resolve => { failInitial = resolve; });
  const initialRetry = new Promise(resolve => { finishInitialRetry = resolve; });
  let nextPageAttempts = 0;
  try {
    await page.route('**/Users/AuthenticateByName', route => route.fulfill({ json: { AccessToken: 'token', User: { Id: 'user', Name: 'Test' } } }));
    await page.route('**/Items?*', route => route.fulfill({ json: { Items: [], StartIndex: 0, TotalRecordCount: 0 } }));
    await page.route('**/Genres?*', async route => {
      const query = new URL(route.request().url()).searchParams;
      const start = Number(query.get('startIndex'));
      if (start === 0 && ++initialAttempts === 1) {
        await initialFailure;
        return route.fulfill({ status: 503 });
      }
      if (start === 0) { await initialRetry; }
      if (start > 0 && ++nextPageAttempts === 1) { return route.fulfill({ status: 503 }); }
      const items = genres.slice(start, start + Number(query.get('limit')));
      return route.fulfill({ json: { Items: items, StartIndex: start, TotalRecordCount: genres.length } });
    });
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Test');
    await page.locator('#auth-password').fill('password'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="filme"]').click();
    await page.locator('#genre-filter').click();
    const cancel = page.locator('#genre-close');
    const cancelTop = (await cancel.boundingBox()).y;
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-close');
    assert.equal(await page.locator('#genre-status').textContent(), 'Genres werden geladen …');
    failInitial();
    await page.locator('#genre-retry').waitFor();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-close');
    assert.equal((await cancel.boundingBox()).y, cancelTop);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    for (let i = 0; i < 3; i += 1) { await page.keyboard.press('ArrowUp'); }
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-apply');
    finishInitialRetry();
    const action = page.getByRole('button', { name: 'Action', exact: true });
    await action.waitFor();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'genre-apply');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'genre0');
    assert.equal(await action.locator('svg').count(), 1);
    await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter');
    assert.equal(await action.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#genre-focused-name').textContent(), longGenre);
    await page.keyboard.press('ArrowLeft');
    for (let row = 0; row < 9; row += 1) { await page.keyboard.press('ArrowDown'); }
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'genre27');
    await page.locator('#genre-retry').waitFor();
    assert.equal(await page.locator('#genre-status').textContent(), 'Genres konnten nicht geladen werden.');
    assert.equal(await page.locator('#genre-focused-name').textContent(), longGenre);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.locator('[data-genre-id="genre30"]').waitFor({ state: 'attached' });
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'genre27');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-genre-id'), 'genre30');
    assert.equal(await action.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Enter'); await page.keyboard.press('Escape');
    assert.equal(await page.locator('#genre-filter').textContent(), 'Alle Genres');
    await page.locator('#genre-filter').click();
    await page.locator('[data-genre-id="genre30"]').click();
    await page.locator('#genre-apply').click();
    await page.locator('#discover-search').click();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#genre-filter').textContent(), 'Genre 30');
    assert.equal(nextPageAttempts, 2);
  } finally {
    failInitial(); finishInitialRetry();
    await browser.close(); await new Promise(resolve => server.close(resolve));
  }
});


test('Gemeinsame Suche zeigt Filme und Schauspieler, blättert Personen und erhält den Rückweg', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const base = 'http://127.0.0.1:' + server.address().port;
  let failActors = false, failMovies = false;
  let releaseSlow;
  const slow = new Promise(resolve => { releaseSlow = resolve; });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route('**/Users/AuthenticateByName', r => r.fulfill({ json: { AccessToken: 'test', User: { Id: 'viewer', Name: 'Vorschau' } } }));
    await page.route('**/Users/viewer/Items/*', r => {
      const id = new URL(r.request().url()).pathname.split('/').pop();
      return r.fulfill({ json: { Id: id, Name: id.startsWith('actor') ? 'Clint Beispiel' : 'Film Beispiel', Overview: 'Eine Biografie aus den lokalen Testdaten.' } });
    });
    await page.route('**/Items?*', r => {
      const query = new URL(r.request().url()).searchParams;
      if (query.has('searchTerm') && failMovies) return r.fulfill({ status: 503 });
      return r.fulfill({ json: { Items: [{ Id: 'movie1', Name: 'Film Beispiel', ProductionYear: 1971, ImageTags: { Primary: 'poster' } }], StartIndex: Number(query.get('startIndex') || 0), TotalRecordCount: 1 } });
    });
    await page.route('**/Persons?*', async r => {
      const query = new URL(r.request().url()).searchParams;
      const term = query.get('searchTerm');
      if (term === 'Slow') await slow;
      const start = Number(query.get('startIndex') || 0);
      const total = term === 'Fast' ? 1 : 7;
      if (failActors) return r.fulfill({ status: 503 });
      try {
        await r.fulfill({ json: { Items: Array.from({ length: Math.min(5, total - start) }, (_, i) => ({
          Id: 'actor' + (start + i), Name: (term === 'Fast' ? 'Fast' : 'Clint Beispiel') + ' ' + (start + i + 1), ImageTags: { Primary: 'portrait' }
        })), StartIndex: start, TotalRecordCount: total } });
      } catch (error) { if (term !== 'Slow') throw error; }
    });
    await page.route('**/Images/**', r => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320"><rect width="240" height="320" fill="#735d49"/><circle cx="120" cy="85" r="48" fill="#d8b99c"/><path d="M28 320V210a92 92 0 0 1 184 0v110" fill="#26333e"/></svg>' }));
    await page.goto(base + '/?preview=1');
    await page.locator('#profile-button').click(); await page.locator('#settings-open').click();
    await page.locator('#server-url').fill(base); await page.locator('#settings-back').click();
    await page.locator('#auth-open').click(); await page.locator('#auth-user').fill('Vorschau');
    await page.locator('#auth-password').fill('test'); await page.locator('#auth-submit').click();
    await page.locator('[data-page="filme"]').click(); await page.locator('#discover-search').click();
    await page.locator('#search-input').fill('East');
    await page.locator('#search-actors [data-actor-id="actor0"]').waitFor();
    await page.locator('#section-cards [data-movie-id="movie1"]').waitFor();
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-movie-id'), 'movie1');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'actor0');
    const actorsBox = await page.locator('#search-actors').boundingBox();
    const filmBox = await page.locator('#section-cards').boundingBox();
    assert.ok(actorsBox.y >= filmBox.y + filmBox.height);
    assert.ok(actorsBox.y + actorsBox.height < 1080);
    await page.screenshot({ path: '.build/combined-search-preview.png' });
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'actor5');
    await page.keyboard.press('Enter');
    await page.locator('#person-name').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'actor5');
    assert.equal(await page.locator('#search-input').inputValue(), 'East');
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'actor4');
    failActors = true;
    await page.locator('#search-input').fill('Retry');
    await page.locator('#search-actors-retry').waitFor();
    assert.equal(await page.locator('#section-cards [data-movie-id]').count(), 1);
    failActors = false;
    await page.locator('#search-actors-retry').click();
    await page.waitForFunction(() => document.activeElement.getAttribute('data-actor-id') === 'actor0');
    failMovies = true;
    await page.locator('#search-input').fill('ActorOnly');
    await page.locator('#search-actors [data-actor-id="actor0"]').waitFor();
    await page.waitForFunction(() => document.getElementById('empty-state').textContent === 'Suche fehlgeschlagen.');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'actor0');
    const onlyActors = await page.locator('#search-actors-section').boundingBox();
    assert.ok(onlyActors.y < 600, 'Ohne Filmantwort rücken die Schauspieler nach oben');
    await page.keyboard.press('Enter');
    await page.locator('#person-name').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    assert.equal(await page.locator(':focus').getAttribute('data-actor-id'), 'actor0');
    assert.equal(await page.locator('#empty-state').textContent(), 'Suche fehlgeschlagen.');
    failMovies = false;
    await page.locator('#search-input').fill('Slow');
    await page.waitForRequest(r => r.url().includes('/Persons?') && new URL(r.url()).searchParams.get('searchTerm') === 'Slow');
    await page.locator('#search-input').fill('Fast');
    await page.waitForFunction(() => document.getElementById('search-actors-count').textContent === '1');
    releaseSlow();
    await page.locator('#search-actors').evaluate(() => new Promise(resolve => setTimeout(resolve, 50)));
    assert.equal(await page.locator('#search-actors .media-card').count(), 1);
    assert.match(await page.locator('#search-actors').textContent(), /Fast/);
    await page.locator('#search-input').fill('');
    assert.equal(await page.locator('#search-actors-section').isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    releaseSlow();
    await browser.close(); await new Promise(resolve => server.close(resolve));
  }
});
