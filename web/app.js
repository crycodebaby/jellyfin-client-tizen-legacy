'use strict';

const main = document.querySelector('#view');
const form = document.querySelector('#login-form');
const loginStatus = document.querySelector('#login-status');
const retry = document.querySelector('#restore-retry');
const client = window.SMAIRYS_JELLYFIN.create(location.origin + '/jellyfin', { browser: true });
const sessionKey = 'smairys-web-session';
const classicYears = Array.from({ length: 128 }, (_, index) => 1880 + index);
const pageSize = 24;
let profile;
let current;
let revision = 0;
let searchTimer;
let pendingReads = [];
let playerOpen = false;
let loginRequest;
let lastFocus;
const player = window.createWebPlayer(() => history.back(), handleSessionError);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function button(text, className, action) {
  const node = el('button', className, text);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

function note(text, type = '') {
  const node = el('p', 'state ' + type, text);
  node.setAttribute('role', type === 'error' ? 'alert' : 'status');
  return node;
}

function viewLabel(node, text) {
  const header = el('h1', 'view-title', text);
  header.tabIndex = -1;
  node.append(header);
  return header;
}

function textError(error) {
  if (error?.status === 502 || ['timeout', 'network', 'open'].includes(error?.type)) {
    return 'Jellyfin ist gerade nicht erreichbar.';
  }
  if (error?.status === 403) return 'Jellyfin hat den Zugriff verweigert.';
  return 'Die Daten konnten gerade nicht geladen werden.';
}

function sessionStorageRead() {
  try { return JSON.parse(sessionStorage.getItem(sessionKey)); }
  catch { return null; }
}

function saveSession(value) {
  try {
    if (value) sessionStorage.setItem(sessionKey, JSON.stringify(value));
    else sessionStorage.removeItem(sessionKey);
  } catch { /* The active session remains usable in memory. */ }
}

function setLoginMessage(text, isError = false) {
  loginStatus.textContent = text;
  loginStatus.hidden = !text;
  loginStatus.classList.toggle('error', isError);
}

function loginBusy(busy) {
  form.querySelector('button').disabled = busy;
  form.setAttribute('aria-busy', String(busy));
}

function renderLogin(message = '') {
  revision++;
  cancelReads();
  playerOpen = false;
  player.close();
  profile = null;
  lastFocus = null;
  current = null;
  document.body.dataset.view = 'login';
  document.querySelector('#header').hidden = true;
  document.querySelector('#login').hidden = false;
  main.hidden = true;
  main.replaceChildren();
  retry.hidden = true;
  loginBusy(false);
  setLoginMessage(message, Boolean(message));
  history.replaceState(null, '');
  window.scrollTo(0, 0);
}

function handleSessionError(error) {
  if (error?.type !== 'unauthorized') return false;
  saveSession(null);
  renderLogin('Deine Sitzung ist abgelaufen. Melde dich erneut an.');
  document.querySelector('#username').focus();
  return true;
}

function signedIn(user) {
  profile = user;
  saveSession(client.exportSession());
  document.querySelector('#password').value = '';
  document.querySelector('#login').hidden = true;
  document.querySelector('#header').hidden = false;
  main.hidden = false;
  history.replaceState({ name: 'home', scroll: 0 }, '');
  show(history.state);
}

function restore(saved) {
  loginRequest?.abort();
  loginBusy(true);
  retry.hidden = true;
  setLoginMessage('Mediathek wird verbunden …');
  loginRequest = client.restoreSession(saved, (error, user) => {
    loginBusy(false);
    if (!error) return signedIn(user);
    if (error.type === 'invalid-session' || error.type === 'arguments') {
      saveSession(null);
      setLoginMessage('Melde dich erneut an, um weiterzuschauen.', true);
    } else {
      setLoginMessage(textError(error), true);
      retry.hidden = false;
    }
  });
}

function cancelReads() {
  clearTimeout(searchTimer);
  for (const handle of pendingReads) handle.abort();
  pendingReads = [];
}

function read(method, args, done) {
  const owner = revision;
  const handle = client[method](...args, (error, data) => {
    pendingReads = pendingReads.filter((entry) => entry !== handle);
    if (owner !== revision || handleSessionError(error)) return;
    done(error, data);
  });
  pendingReads.push(handle);
}

function memorize(focusKey) {
  if (!current) return;
  const focused = focusKey || document.activeElement?.dataset.focusKey;
  history.replaceState({ ...current, scroll: window.scrollY, focusKey: focused || '' }, '');
}

function navigate(next, focusKey) {
  memorize(focusKey);
  history.pushState({ ...next, scroll: 0 }, '');
  show(history.state, true);
}

function back() { history.back(); }

function image(url, className, priority = false) {
  const art = el('span', className);
  if (url) {
    const img = el('img');
    img.src = url;
    img.alt = '';
    img.loading = priority ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => img.remove(), { once: true });
    art.append(img);
  }
  return art;
}

function card(item, isPerson, scope) {
  const name = isPerson ? item.name : item.title;
  const focusKey = scope + '-' + item.id;
  const node = button('', isPerson ? 'person-card' : 'poster-card',
    () => navigate({ name: isPerson ? 'person' : 'movie', id: item.id }, focusKey));
  node.dataset.focusKey = focusKey;
  node.append(image(item.imageUrl, isPerson ? 'person-art' : 'poster-art'),
    el('span', 'poster-title', name));
  if (!isPerson) {
    const meta = el('span', 'poster-meta');
    if (item.year) meta.append(el('span', '', String(item.year)));
    if (item.isPlayed) meta.append(el('span', 'watched', '✓ Gesehen'));
    else if (item.playedPercentage > 0) {
      const progress = el('progress', 'progress');
      progress.max = 100;
      progress.value = item.playedPercentage;
      progress.setAttribute('aria-label', 'Wiedergabefortschritt');
      meta.append(progress);
    }
    node.append(meta);
  }
  return node;
}

function restoreFocus() {
  if (!current?.focusKey) return;
  const node = [...main.querySelectorAll('[data-focus-key]')].find((item) => item.dataset.focusKey === current.focusKey);
  if (!node) return;
  const top = current.scroll || 0;
  current.focusKey = '';
  requestAnimationFrame(() => {
    if (!node.isConnected) return;
    node.focus({ preventScroll: true });
    window.scrollTo(0, top);
    const box = node.getBoundingClientRect();
    const rail = node.closest('.home-rail .poster-grid')?.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) node.scrollIntoView({ block: 'center', inline: 'nearest' });
    else if (rail && (box.left < rail.left || box.right > rail.right)) {
      node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
}

function section(options) {
  const { title, method, args = [], size = pageSize, people = false, hideEmpty = false,
    empty = 'Hier sind noch keine Filme.', scope = method, variant = '', onPage } = options;
  const region = el('section', 'film-section ' + variant);
  const heading = el('div', 'section-heading');
  heading.append(el('h2', '', title));
  const grid = el('div', people ? 'people-grid' : 'poster-grid');
  const feedback = el('div', 'section-feedback');
  region.append(heading, grid, feedback);
  let offset = 0;
  const restoreCount = current.pages?.[scope] || 0;

  function load(moveFocus = false) {
    feedback.replaceChildren(note('Wird geladen …'));
    read(method, [ ...args, offset, size ], (error, result) => {
      if (!region.isConnected) return;
      feedback.replaceChildren();
      if (error) {
        const retry = button('Erneut versuchen', 'secondary', () => load(true));
        feedback.append(note(textError(error), 'error'), retry);
        if (moveFocus && document.activeElement === document.body) retry.focus();
        onPage?.(null);
        return;
      }
      if (!result.items.length && offset === 0) {
        if (hideEmpty) region.hidden = true;
        else feedback.append(note(empty, 'empty'));
      }
      for (const item of result.items) grid.append(card(item, people, scope));
      const firstAdded = grid.children[offset];
      offset += result.items.length;
      current.pages = { ...current.pages, [scope]: offset };
      if (result.items.length && offset < Math.min(result.total, restoreCount)) {
        load(moveFocus);
        return;
      }
      if (result.items.length && offset < result.total) {
        const more = button('Weitere anzeigen', 'secondary more', () => load(true));
        more.setAttribute('aria-label', 'Weitere anzeigen – ' + title);
        feedback.append(more);
      }
      if (current.focusKey) restoreFocus();
      else if (firstAdded && moveFocus && document.activeElement === document.body) firstAdded.focus();
      onPage?.(result);
    });
  }
  return { region, load };
}

function addSection(parent, options) {
  const { region, load } = section(options);
  parent.append(region);
  load();
}

function hero() {
  const display = el('section', 'hero');
  const copy = el('div', 'hero-copy');
  const hour = new Date().getHours();
  const greetings = hour < 5 ? 'Noch wach' : hour < 11 ? 'Guten Morgen' :
    hour < 17 ? 'Hallo' : 'Guten Abend';
  const name = profile.name ? ', ' + profile.name : '';
  viewLabel(copy, greetings + name + (hour < 5 ? '?' : '.'));
  copy.append(el('p', '', hour < 5 ? 'Für gute Geschichten ist es nie zu spät.' : 'Welcher Film läuft heute?'),
    button('Filme ansehen', 'primary', () => navigate({ name: 'movies' })));
  display.append(image('/assets/home-classics.jpg', 'hero-art', true), copy);
  return display;
}

function home() {
  const banner = hero();
  main.append(banner);
  addSection(main, { title: 'Weiterschauen', method: 'resumeMovies', size: 6, hideEmpty: true, variant: 'home-rail' });
  const classics = section({
    title: 'Old but Gold', method: 'classicMovies', size: 6, hideEmpty: true, variant: 'home-rail'
  });
  classics.region.querySelector('.section-heading').append(el('span', 'section-caption', 'Bis einschließlich 2007'));
  main.append(classics.region);
  classics.load();
  let artworkChosen = false;
  addSection(main, {
    title: 'Zuletzt hinzugefügt', method: 'latestMovies', size: 6, variant: 'home-rail',
    onPage(page) {
      if (artworkChosen || !page) return;
      const movie = page.items.find((item) => item.backdropUrl);
      if (!movie) return;
      artworkChosen = true;
      const art = image(movie.backdropUrl, 'hero-art', true);
      const photo = art.querySelector('img');
      photo.addEventListener('load', () => banner.querySelector('.hero-art').replaceWith(art), { once: true });
    }
  });
  addSection(main, { title: 'Zuletzt gesehen', method: 'recentlyPlayedMovies', size: 6, hideEmpty: true, variant: 'home-rail' });
}

function browse(isFavorite) {
  viewLabel(main, isFavorite ? 'Merkliste' : 'Filme');
  addSection(main, {
    title: isFavorite ? 'Gemerkte Filme' : 'Alle Filme',
    method: isFavorite ? 'favorites' : 'filterMovies',
    empty: isFavorite ? 'Gemerkte Filme erscheinen hier. Öffne einen Film und wähle „Merken“.' : 'In dieser Mediathek sind keine Filme verfügbar.'
  });
}

function search() {
  viewLabel(main, 'Suche');
  const searchForm = el('form', 'search-form');
  searchForm.setAttribute('role', 'search');
  const input = el('input');
  input.id = 'search-query';
  input.type = 'search';
  input.maxLength = 200;
  input.placeholder = 'Filme und Schauspieler';
  input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Filme und Schauspieler suchen');
  input.value = current.query || '';
  const submit = el('button', 'primary', 'Suchen');
  submit.type = 'submit';
  const clear = button('Löschen', 'quiet', () => {
    input.value = '';
    update();
    input.focus();
  });
  searchForm.append(input, submit, clear);
  const results = el('div', 'search-results');
  main.append(searchForm, results);

  function run(query) {
    results.replaceChildren();
    clear.hidden = !input.value;
    if (!query) {
      results.append(note('Suche nach einem Filmtitel oder einem Namen.', 'empty'));
      return;
    }
    const summary = note('Suche läuft …');
    results.append(summary);
    let responses = 0;
    let total = 0;
    let errors = 0;
    function onPage(page) {
      if (responses >= 2) return;
      responses++;
      if (page) total += page.total;
      else errors++;
      if (responses === 2) {
        summary.textContent = total ? (total === 1 ? '1 Treffer' : total + ' Treffer') :
          errors ? 'Die Suche ist gerade unvollständig.' : 'Keine Treffer für „' + query + '“.';
        summary.classList.toggle('visually-hidden', Boolean(total));
      }
    }
    addSection(results, { title: 'Filme', method: 'searchMovies', args: [query], size: 12, hideEmpty: true, onPage });
    addSection(results, { title: 'Schauspieler', method: 'searchPeople', args: [query], size: 12, hideEmpty: true, people: true, onPage });
  }

  function update(delay = 0) {
    cancelReads();
    revision++;
    const query = input.value.trim();
    current = { ...current, query, focusKey: '', scroll: 0, pages: {} };
    history.replaceState(current, '');
    clear.hidden = !input.value;
    results.replaceChildren(query ? note('Suche wird vorbereitet …') : note('Suche nach einem Filmtitel oder einem Namen.', 'empty'));
    if (query) searchTimer = setTimeout(() => run(query), delay);
  }
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    update();
  });
  input.addEventListener('input', () => update(260));
  run(input.value);
  if (!current.focusKey && !current.scroll) input.focus({ preventScroll: true });
}

function time(seconds) {
  const mins = Math.floor(seconds / 60);
  return mins >= 60 ? Math.floor(mins / 60) + ' Std. ' + mins % 60 + ' Min.' : mins + ' Min.';
}

function date(value) {
  const iso = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(value);
  return iso ? iso[3] + '.' + iso[2] + '.' + iso[1] : '';
}

function playMovie(movie, position, control) {
  if (playerOpen) return;
  lastFocus = control;
  memorize();
  history.pushState({ ...current, watching: true }, '');
  playerOpen = true;
  player.open(movie, position, client);
}

function movieDetail(id) {
  return detail(id, false);
}

function detail(id, person) {
  main.append(button('← Zurück', 'back-button quiet', back));
  const body = el('div', 'detail-content');
  main.append(body);
  function load() {
    body.replaceChildren(note('Wird geladen …'));
    read(person ? 'personDetails' : 'movieDetails', [id], (error, item) => {
      body.replaceChildren();
      if (error) {
        body.append(note(textError(error), 'error'), button('Erneut versuchen', 'secondary', load));
        return;
      }
      const layout = el('section', 'detail');
      const copy = el('div', 'detail-copy');
      const title = viewLabel(copy, person ? item.name : item.title);
      const metadata = person ? [date(item.born) && 'Geboren ' + date(item.born),
        date(item.died) && 'Gestorben ' + date(item.died), item.birthplace] :
        [item.year, item.durationSeconds ? time(item.durationSeconds) : '', ...(item.genres || [])];
      if (metadata.filter(Boolean).length) copy.append(el('p', 'detail-meta', metadata.filter(Boolean).join(' · ')));
      const controls = el('div', 'actions');
      if (!person) {
        let resume = item.resumeSeconds > 0 && !item.isPlayed ? item.resumeSeconds : 0;
        const primary = button(resume ? 'Fortsetzen' : 'Abspielen', 'primary', () => playMovie(item, resume, primary));
        primary.dataset.focusKey = 'play';
        const restart = button('Von Anfang an', 'secondary', () => playMovie(item, 0, restart));
        restart.dataset.focusKey = 'restart';
        restart.hidden = !resume;
        const status = note('');
        status.hidden = true;
        const favorite = button(item.isFavorite ? 'Von Merkliste entfernen' : 'Merken', 'secondary', () => {
          favorite.disabled = true;
          read('setFavorite', [item.id, !item.isFavorite], (failure) => {
            favorite.disabled = false;
            status.hidden = !failure;
            if (failure) {
              status.textContent = textError(failure);
              status.classList.add('error');
              return;
            }
            item.isFavorite = !item.isFavorite;
            favorite.textContent = item.isFavorite ? 'Von Merkliste entfernen' : 'Merken';
          });
        });
        controls.append(primary, restart, favorite);
        copy.append(controls, status);
        body.addEventListener('refresh-progress', () => {
          read('movieDetails', [id], (failure, fresh) => {
            if (failure) return;
            resume = fresh.resumeSeconds > 0 && !fresh.isPlayed ? fresh.resumeSeconds : 0;
            primary.textContent = resume ? 'Fortsetzen' : 'Abspielen';
            restart.hidden = !resume;
            if (restart.hidden && document.activeElement === restart) primary.focus();
          });
        });
      }
      const description = person ? item.overview : item.description;
      if (description) copy.append(el('p', 'description', description));
      layout.append(image(item.imageUrl, 'detail-art', true), copy);
      body.append(layout);
      if (person) {
        addSection(body, { title: 'In deiner Mediathek', method: 'actorMovies', args: [id] });
      } else if (item.people.length) {
        const cast = el('section', 'film-section');
        cast.append(el('h2', '', 'Besetzung'));
        const grid = el('div', 'people-grid');
        for (const actor of item.people) grid.append(card(actor, true, 'cast'));
        cast.append(grid);
        body.append(cast);
      }
      if (current.focusKey) restoreFocus();
      else if (document.activeElement === document.body) title.focus({ preventScroll: true });
    });
  }
  load();
}

function show(next, focus = false) {
  cancelReads();
  revision++;
  current = { ...next };
  document.body.dataset.view = next.name;
  for (const control of document.querySelectorAll('.nav [data-route]')) {
    if (control.dataset.route === next.name) control.setAttribute('aria-current', 'page');
    else control.removeAttribute('aria-current');
  }
  main.replaceChildren();
  if (next.name === 'home') home();
  else if (next.name === 'movies' || next.name === 'favorites') browse(next.name === 'favorites');
  else if (next.name === 'search') search();
  else if (next.name === 'person') detail(next.id, true);
  else if (next.name === 'movie') movieDetail(next.id);
  if (focus && next.name !== 'search') main.querySelector('h1, .back-button')?.focus({ preventScroll: true });
  window.scrollTo(0, next.scroll || 0);
}

// Keep the existing movie filter and change only its Web home presentation.
client.classicMovies = (offset, limit, callback) =>
  client.filterMovies(offset, limit, callback, { years: classicYears, filter: 'unplayed', sort: 'newest' });

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const username = document.querySelector('#username').value.trim();
  const field = document.querySelector('#password');
  if (!username || form.querySelector('button').disabled) return;
  loginBusy(true);
  retry.hidden = true;
  setLoginMessage('Anmeldung läuft …');
  loginRequest?.abort();
  loginRequest = client.login(username, field.value, (error, user) => {
    field.value = '';
    loginBusy(false);
    if (!error) return signedIn(user);
    alertLogin(error);
  });
});

function alertLogin(error) {
  setLoginMessage(error.status === 401 ? 'Prüfe Benutzername und Passwort.' : textError(error), true);
}

retry.addEventListener('click', () => {
  const saved = sessionStorageRead();
  if (saved) restore(saved);
});
document.querySelector('#logout').addEventListener('click', () => {
  client.logout();
  saveSession(null);
  renderLogin();
  document.querySelector('#username').focus();
});
for (const control of document.querySelectorAll('[data-route]')) {
  control.addEventListener('click', (event) => {
    event.preventDefault();
    if (current?.name !== control.dataset.route) navigate({ name: control.dataset.route });
    else if (current.name === 'search') document.querySelector('#search-query').focus();
    else window.scrollTo(0, 0);
  });
}
history.scrollRestoration = 'manual';
window.addEventListener('popstate', (event) => {
  if (!profile) return;
  const target = event.state || { name: 'home' };
  if (playerOpen) {
    playerOpen = false;
    const closing = player.close();
    if (target.name === 'movie' && target.id === current.id) {
      lastFocus?.focus();
      const detailBody = main.querySelector('.detail-content');
      closing.then(() => {
        if (detailBody?.isConnected) detailBody.dispatchEvent(new Event('refresh-progress'));
      });
      return;
    }
  }
  if (target.watching) history.replaceState({ ...target, watching: false }, '');
  show(target);
});
window.addEventListener('pagehide', () => {
  if (!playerOpen) return;
  playerOpen = false;
  player.close();
  history.replaceState(current, '');
});

const saved = sessionStorageRead();
if (saved) restore(saved);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
