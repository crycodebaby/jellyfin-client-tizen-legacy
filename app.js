(function () {
  'use strict';

  var items = [
    { title: 'Fernes Licht', kind: 'Film', category: 'filme', art: 'horizon', description: 'Ein Beispiel für einen Film in deiner Mediathek.' },
    { title: 'Nachtlinie', kind: 'Film', category: 'filme', art: 'night', description: 'Ein Beispiel für einen Film in deiner Mediathek.' },
    { title: 'Die Weite', kind: 'Film', category: 'filme', art: 'tide', description: 'Ein Beispiel für einen Film in deiner Mediathek.' },
    { title: 'Neue Horizonte', kind: 'Serie', category: 'serien', art: 'orbit', description: 'Ein Beispiel für eine Serie in deiner Mediathek.' },
    { title: 'Spuren im Sand', kind: 'Film', category: 'filme', art: 'dunes', description: 'Ein Beispiel für einen Film in deiner Mediathek.' },
    { title: 'Zwischen Welten', kind: 'Sammlung', category: 'sammlungen', art: 'collection', description: 'Ein Beispiel für eine Sammlung in deiner Mediathek.' },
    { title: 'Darsteller A', kind: 'Person', category: 'personen', art: 'portrait', description: 'Eine Beispielperson für die spätere Entdeckung von Darstellern.' },
    { title: 'Darsteller A & B', kind: 'Duo', category: 'personen', art: 'duo', description: 'Ein Beispiel für zwei Darsteller und ihre gemeinsamen Filme.' }
  ];
  var pages = {
    klassiker: { title: 'Old but Gold', description: '', heading: '' },
    filme: { title: 'Filme', description: 'Deine Filmwelt an einem Ort.', heading: 'Filme entdecken' },
    serien: { title: 'Serien', description: 'Geschichten, die weitergehen.', heading: 'Serien entdecken' },
    sammlungen: { title: 'Sammlungen', description: 'Filmreihen und besondere Geschichten.', heading: 'Deine Sammlungen' },
    suche: { title: 'Suche', description: 'Finde, wonach dir gerade ist.', heading: 'Ergebnisse' },
    merkliste: { title: 'Merkliste', description: 'Für später aufgehoben.', heading: 'Deine Auswahl' }
  };
  var page = 'start';
  var modal = '';
  var focused = null;
  var returnFocus = null;
  var activeItem = 0;
  var saved = {};
  var request = null;
  var requestVersion = 0;
  var requestStarted = 0;
  var orbitTimer = null;
  var pressed = null;
  var pageRevision = 0;
  var motionMode = 'reduced';
  var motionManual = false;
  var motionPreference = null;
  var motionPreferenceHandler = null;
  var jellyfin = null;
  var phoneBridge = null;
  var phoneDeviceName = '';
  var phoneMovie = null;
  var authRequest = null;
  var authRevision = 0;
  var quickTimer = null;
  var quickStarted = 0;
  var homeRevision = 0;
  var homeDirty = false;
  var homeCacheLifetime = 30000;
  var homeRestore = null;
  var homeRefreshFocus = null;
  var introTimer = null;
  var welcomeTimer = null;
  var welcomePending = false;
  var welcomeReturnFocus = null;
  var hiddenSince = null;
  var introAwayMs = 5 * 60 * 1000;
  var homeRails = [{ id: 'resume', method: 'resumeMovies', start: 0, total: 0, items: [], request: null }, { id: 'latest', method: 'latestMovies', start: 0, total: 0, items: [], request: null }, { id: 'recent', method: 'recentlyPlayedMovies', start: 0, total: 0, items: [], request: null }];
  var movieRequest = null;
  var movieBackground = false;
  var moviePreviewRequest = null;
  var detailRequest = null;
  var trailerRequest = null, trailerId = '', playerIsTrailer = false;
  var favoriteFilter = 'all';
  var genreItems = [], genreRequest = null, genreRevision = 0, genreTotal = null, genreError = false;
  var genrePageSize = 30, genreSelectionLimit = 20;
  var discoverSort = 'title', discoverStatus = 'all', discoverPeriod = 'all', discoverOptionsTrigger = null;
  var discoverChoices = {
    'sort-filter': [['title', 'Titel A–Z'], ['oldest', 'Älteste zuerst'], ['newest', 'Neueste zuerst'], ['added', 'Zuletzt hinzugefügt']],
    'favorites-filter': [['all', 'Alle Filme'], ['unplayed', 'Ungesehen'], ['played', 'Gesehen'], ['resumable', 'Angefangen']],
    'period-filter': [['all', 'Alle Jahre'], ['classic', 'Vor 1970'], ['1970', '1970er'], ['1980', '1980er'], ['1990', '1990er'], ['2000', '2000er'], ['2010', '2010er'], ['2020', '2020er']]
  };
  var selectedGenres = [], draftGenres = [];
  var filmBrowseFilters = null;
  var filmBrowseSnapshot = null;
  var filmBrowseDirty = false;
  var favoriteRequest = null;
  var detailRevision = 0;
  var detailClock = null;
  var detailClockItem = null;
  var detailFavorite = false;
  var previewCache = null;
  var favoriteListDirty = false;
  var castItems = [];
  var castStart = 0;
  var castPageSize = 5;
  var castFocus = null;
  var castRestoreFocus = false;
  var peopleRequest = null;
  var peopleRevision = 0;
  var peopleTimer = null;
  var searchActorId = '';
  var searchPersonRole = '';
  var actorSeriesTotal = null, actorMovieCount = null;
  var searchMode = 'movies';
  var searchActorRequest = null;
  var searchActorResults = [];
  var searchActorStart = 0, searchActorTotal = 0;
  var searchActorTerm = '';
  var discoverSearchOrigin = null;
  var seriesContext = null;
  var actorOrigin = null;
  var collectionId = '';
  var collectionName = '';
  var collectionNext = null, collectionNextRequest = null, collectionNextFor = '';
  var collectionActorId = '', collectionActorName = '', collectionActorRequest = null, collectionActorTimer = null, collectionActorRevision = 0;
  var actorBrowseStart = 0, actorBrowseTotal = 0;
  var actorPageSize = 6, actorLastIndex = 0, actorLetter = '';
  var actorRankRequest = null, rankedActors = null, actorResultsRanked = false, actorInitialFocus = false;
  var genreFocusIndex = 0, genreColumn = 0;
  var suggestedCollection = null;
  var collectionOrigin = null;
  var collectionFocusPending = false;
  var castRestoreId = '';
  var castRestoreRole = '';
  var peopleStart = 0;
  var peopleTotal = 0;
  var movieRevision = 0;
  var movieItems = [];
  var movieStart = 0;
  var movieTotal = 0;
  var moviePages = [];
  var moviePageSize = 20;
  var moviePageLifetime = 60000;
  var movieNeedsRefresh = false;
  var activeMovieId = null;
  var playerController = null;
  var playerAdapter = null;
  var playerRequest = null;
  var playerInfo = null;
  var playerRevision = 0;
  var playerTimer = null;
  var playerHideTimer = null;
  var playerTimelineTimer = null;
  var tizen9Player = (window.SMAIRYS_DEVICE_DEFAULTS || {}).tvTarget === 'tizen9';
  var playerMeasurement = null;
  var playerLoadDeadline = null, playerClockDeadline = null, playerAwaitingClock = false;
  var playerRetry = null, playerDetails = null, playerForceHls = false;
  var playerSeekTarget = null, playerNextSeek = null;
  var playerSeekCheckpoint = null, playerSeekSettleTimer = null, playerSeekRecovery = null;
  var playerStarted = false;
  var playerPosition = 0;
  var playerResumePending = false;
  var playerResumeTarget = 0;
  var playerResumeSeekStarted = false;
  var playerReportsSuppressed = false;
  var playerTrackMenu = '';
  var playerTrackChoices = [];
  var seekDirection = 1, seekRate = 0, seekRunTimer = null, seekWaitingSince = 0;
  var timelineSeekHold = null;
  var timelineScrubTarget = null, timelineScrubTimer = null;
  var timelineSeekPending = false, timelineSeekDuration = 0;
  var clipSelection = null, clipOriginalPosition = 0, clipRestorePending = false, clipSeekTimer = null, clipSeekPending = false, clipSeekDirty = false, clipRequest = null, clipListRevision = 0, playerIsClip = false;
  var clipJobs = Object.create(null);
  var clipCreateRequest = null;
  var clipLastKey = 0, clipLastKeyTime = 0, clipKeyRepeats = 0;
  var playerLanguageApplied = false;
  var subtitleEnabled = false;
  var subtitleTimer = null;
  var subtitleCues = null;
  var subtitlePoll = null;
  var subtitleServerIndex = null;
  var playerReports = [];
  var playerReportRequest = null;
  var playerReportTimer = null;
  var playerReportRevision = 0;
  var playerReportRetryDelays = [1000, 3000, 7000];
  var diagnostics = window.SMAIRYS_DIAGNOSTICS || null;
  var homeView = document.getElementById('home-view');
  var sectionView = document.getElementById('section-view');
  var searchInput = document.getElementById('search-input');
  var serverInput = document.getElementById('server-url');
  var rememberedConnection = null;
  var restoreRequest = null;
  var restoreRevision = 0;
  var restoreTimer = null, restoreRetries = 0;
  var loginVisible = false, loginRevision = 0, loginRequest = null, loginQrRequest = null, loginTimer = null, loginClient = null, retryLoginQr = null;
  var viewportStableWidth = 0, viewportStableHeight = 0;
  var loginPairToken = '', loginPairBase = '';
  var loginBusy = false;
  var previewMode = /(?:^|[?&])preview=1(?:&|$)/.test(window.location.search);

  function initializeConnection() {
    var saved = null;
    var defaults = window.SMAIRYS_DEVICE_DEFAULTS || {};
    try { saved = JSON.parse(window.localStorage.getItem('smairys.connection') || 'null'); } catch (error) {}
    try {
      if (!saved || typeof saved.server !== 'string' || saved.server.length > 1024 || typeof saved.username !== 'string' || saved.username.length > 256) { saved = null; }
      if (saved) {
        var migrate = Object.prototype.hasOwnProperty.call(saved, 'password');
        saved = { server: window.SMAIRYS_JELLYFIN.normalizeAddress(saved.server), username: saved.username };
        if (migrate) { rememberConnection(saved.server, saved.username); }
      }
    } catch (error) { saved = null; }
    if (!saved && typeof defaults.server === 'string' && defaults.server.length <= 1024) {
      try { saved = { server: window.SMAIRYS_JELLYFIN.normalizeAddress(defaults.server), username: typeof defaults.username === 'string' ? defaults.username : '' }; } catch (error) {}
    }
    if (saved) {
      rememberedConnection = saved;
      serverInput.value = saved.server;
      document.getElementById('auth-user').value = saved.username;
    }
  }

  function rememberConnection(server, username) {
    rememberedConnection = { server: server, username: username };
    try { window.localStorage.setItem('smairys.connection', JSON.stringify(rememberedConnection)); } catch (error) {}
  }

  function clearStoredSession() {
    try { window.localStorage.removeItem('smairys.session'); return true; } catch (error) { return false; }
  }

  function storedProfiles() {
    try {
      var profiles = JSON.parse(window.localStorage.getItem('smairys.profiles') || '[]');
      return Array.isArray(profiles) ? profiles.filter(function (p) { return p && p.session && p.session.userId && typeof p.username === 'string'; }) : [];
    } catch (error) { return []; }
  }

  function writeProfiles(profiles) {
    window.localStorage.setItem('smairys.profiles', JSON.stringify(profiles));
  }

  function profilesForServer() {
    var server = serverInput.value.trim().replace(/\/+$/, '');
    return storedProfiles().filter(function (profile) { return profile.server === server; });
  }

  function appendProfileIdentity(button, name, id) {
    var avatar = document.createElement('span');
    var label = document.createElement('span');
    var i, color = 0;
    for (i = 0; i < id.length; i += 1) { color = (color * 31 + id.charCodeAt(i)) % 6; }
    avatar.className = 'profile-avatar avatar-tone-' + color;
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = name.trim().charAt(0).toUpperCase() || '?';
    label.className = 'profile-row-name';
    label.textContent = name;
    button.appendChild(avatar);
    button.appendChild(label);
  }

  function renderProfiles(actions, profiles) {
    actions = actions || document.getElementById('profile-rows');
    profiles = profiles || profilesForServer();
    var removing = actions.id === 'profile-removal';
    var zone = actions.id === 'welcome-profiles' ? 'welcome' : (actions.id === 'login-profiles' ? 'login' : 'connection');
    var active = jellyfin && typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null;
    var i, entry, button;
    actions.textContent = '';
    actions.returnTile = null;
    for (i = 0; i < profiles.length; i += 1) {
      entry = profiles[i];
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'action-button action-secondary profile-row';
      button.setAttribute('data-zone', zone);
      button.setAttribute('data-action', removing ? 'profile-remove' : 'profile-switch');
      button.setAttribute(removing ? 'data-remove-id' : 'data-profile-id', entry.session.userId);
      appendProfileIdentity(button, entry.username, String(entry.session.userId));
      if (removing) { button.setAttribute('aria-label', entry.username + ' abmelden'); }
      if (active && active.userId === entry.session.userId) {
        var status = document.createElement('span');
        status.className = 'profile-active';
        status.textContent = '✓ Aktiv';
        button.appendChild(status);
        button.setAttribute('aria-current', 'true');
      }
      actions.appendChild(button);
    }
  }

  function refreshProfileNames() {
    var client = jellyfin;
    var server = serverInput.value.trim().replace(/\/+$/, '');
    if (!isConnected() || !client.publicProfiles) { return; }
    client.publicProfiles(function (error, users) {
      if (error || client !== jellyfin || !isConnected()) { return; }
      var profiles = storedProfiles();
      var active = client.exportSession();
      var changed = false;
      var rows = document.getElementById('profile-rows').children;
      profiles.forEach(function (profile) {
        if (profile.server !== server) { return; }
        var current = users.filter(function (user) { return user.Id === profile.session.userId; })[0];
        if (!current || current.Name.trim() === profile.username) { return; }
        profile.username = current.Name.trim();
        changed = true;
        if (active && active.userId === profile.session.userId && modal === 'connection' &&
            isDisplayed(document.getElementById('profile-main'))) {
          document.getElementById('auth-user').value = profile.username;
          document.getElementById('auth-logout').textContent = profile.username + ' abmelden';
          updateHomeGreeting();
        }
        Array.prototype.forEach.call(rows, function (row) {
          if (row.getAttribute('data-profile-id') !== profile.session.userId) { return; }
          row.querySelector('.profile-row-name').textContent = profile.username;
          row.querySelector('.profile-avatar').textContent = profile.username.charAt(0).toUpperCase();
        });
      });
      if (changed) {
        try { writeProfiles(profiles); } catch (ignore) {}
      }
    });
  }

  function showProfileRemoval(open) {
    var rows = document.getElementById('profile-removal');
    var button = document.getElementById('forget-profile');
    renderProfiles(rows, open ? profilesForServer() : []);
    rows.style.display = rows.firstChild ? 'block' : 'none';
    button.setAttribute('aria-expanded', rows.firstChild ? 'true' : 'false');
    if (open) { focusElement(rows.firstChild || button); }
  }

  function clearWelcomeTimer() {
    if (welcomeTimer !== null) { window.clearTimeout(welcomeTimer); welcomeTimer = null; }
  }

  function closeWelcome() {
    clearWelcomeTimer();
    document.getElementById('welcome-modal').style.display = 'none';
    document.getElementById('welcome-profiles').textContent = '';
    if (modal === 'welcome') {
      cancelProfileSwitch();
      modal = '';
      focusElement(welcomeReturnFocus || currentNav());
    }
    welcomeReturnFocus = null;
  }

  function showWelcome(allowProfiles) {
    if (!isConnected() || modal || loginVisible || document.hidden || document.webkitHidden) { return; }
    var panel = document.getElementById('welcome-modal');
    var controls = document.getElementById('welcome-profiles');
    var profiles = allowProfiles ? profilesForServer() : [];
    var name = document.getElementById('auth-user').value.trim().substring(0, 32);
    var choose = profiles.length > 1;
    clearWelcomeTimer();
    document.getElementById('welcome-title').textContent = name ? 'Willkommen, ' + name : 'Willkommen';
    document.getElementById('welcome-status').textContent = '';
    panel.setAttribute('role', choose ? 'dialog' : 'status');
    if (choose) { panel.setAttribute('aria-modal', 'true'); } else { panel.removeAttribute('aria-modal'); }
    panel.className = choose ? 'modal-layer' : 'modal-layer is-passive';
    panel.style.display = 'block';
    if (choose) {
      welcomeReturnFocus = focused;
      modal = 'welcome';
      renderProfiles(controls, profiles);
      focusElement(controls.querySelector('[aria-current]') || controls.firstChild);
    }
    welcomeTimer = window.setTimeout(closeWelcome, choose ? 6000 : 1000);
  }

  function finishIntro() {
    if (introTimer !== null) { window.clearTimeout(introTimer); introTimer = null; }
    document.getElementById('startup-intro').style.display = 'none';
    if (welcomePending && isConnected()) { welcomePending = false; showWelcome(true); }
  }

  function playIntro() {
    if (motionMode === 'off') { finishIntro(); return; }
    document.getElementById('startup-intro').style.display = 'block';
    introTimer = window.setTimeout(finishIntro, motionMode === 'full' ? 680 : 400);
  }

  function interruptIntro() {
    if (introTimer !== null || welcomePending) { welcomePending = false; finishIntro(); }
    if (modal !== 'welcome' && welcomeTimer !== null) { closeWelcome(); }
  }

  var updater = null;
  var updateBodyTimer = null;
  var updatePanelOpen = false;
  var updatePanelBusy = false;
  var updateReturnFocus = null;

  function closeUpdatePanel() {
    if (updatePanelBusy) { return; }
    updatePanelOpen = false;
    document.getElementById('update-panel').style.display = 'none';
    focusElement(updateReturnFocus && document.documentElement.contains(updateReturnFocus) && isDisplayed(updateReturnFocus) ? updateReturnFocus : document.getElementById('profile-button'));
  }

  function renderUpdate(state) {
    var button = document.getElementById('app-update');
    var status = document.getElementById('app-update-status');
    var panel = document.getElementById('update-panel');
    var phase = state.phase;
    var waiting = /^(requesting|checking|installing|starting|recovering)$/.test(phase);
    var step = phase === 'starting' ? 2 : (phase === 'installing' || phase === 'recovering' ? 1 : 0);
    var titles = { requesting: 'Update wird vorbereitet', checking: 'Alles wird geprüft', installing: 'Wird installiert', starting: 'Gleich wieder da', recovering: 'Update wird geprüft', failed: 'Update nicht abgeschlossen', offline: 'Verbindung unterbrochen' };
    var i, item;
    if (!state.visible && focused === button) { focusElement(document.getElementById('profile-button')); }
    button.style.display = state.visible ? 'inline-block' : 'none';
    button.setAttribute('aria-disabled', state.busy ? 'true' : 'false');
    status.textContent = state.text;
    status.style.display = state.text ? 'block' : 'none';
    status.className = 'app-update-status' + (state.success ? ' update-confirmed' : '');
    updatePanelBusy = state.busy;
    if (waiting || (updatePanelOpen && (phase === 'failed' || phase === 'offline'))) {
      if (!updatePanelOpen) { updateReturnFocus = focused; updatePanelOpen = true; }
      panel.style.display = 'block';
      panel.className = 'update-panel' + (phase === 'failed' || phase === 'offline' ? ' has-issue' : '');
      panel.setAttribute('aria-busy', state.busy ? 'true' : 'false');
      document.getElementById('update-panel-title').textContent = titles[phase] || titles.checking;
      document.getElementById('update-panel-version').textContent = state.version ? 'Smairys · Version ' + state.version : 'Smairys';
      document.getElementById('update-panel-copy').textContent = phase === 'offline' ? 'Der PC könnte noch aktualisieren. Die Verbindung wird erneut geprüft.' : (phase === 'failed' ? state.text : (phase === 'starting' ? 'Deine Mediathek öffnet sich automatisch.' : 'Die App startet danach automatisch.'));
      for (i = 0; i < 3; i += 1) {
        item = document.getElementById('update-step-' + i);
        item.className = i < step ? 'is-complete' : (i === step ? 'is-current' : '');
        item.firstChild.textContent = i < step ? '\u2713' : String(i + 1);
        if (i === step) { item.setAttribute('aria-current', 'step'); } else { item.removeAttribute('aria-current'); }
      }
      document.getElementById('update-dismiss').style.display = !state.busy && !waiting ? 'inline-block' : 'none';
      if (!state.busy && !waiting) { focusElement(document.getElementById('update-dismiss')); }
      else { focusElement(panel); }
      status.style.display = 'none';
    } else if (updatePanelOpen) { closeUpdatePanel(); }
    if (updateBodyTimer !== null) { window.clearTimeout(updateBodyTimer); updateBodyTimer = null; }
    if (state.text && !state.busy) {
      updateBodyTimer = window.setTimeout(function () { status.style.display = 'none'; updateBodyTimer = null; }, 5500);
    }
  }

  function handleVisibility() {
    var now = new Date().getTime();
    if (recommendations) { recommendations.visibility(); }
    if (document.hidden || document.webkitHidden) {
      clearTimelineScrub();
      if (recommendationQueue) { recommendationQueue.reset(); }
      if (recommendationView) {
        closeRecommendationView(true);
      }
      if (hiddenSince === null) { hiddenSince = now; }
      interruptIntro();
      if (modal === 'welcome') { closeWelcome(); }
      return;
    }
    var away = hiddenSince === null ? 0 : now - hiddenSince;
    hiddenSince = null;
    if (updater && away >= 30000) { updater.check(); }
    if (away >= introAwayMs && isConnected() && !modal && !loginVisible) {
      welcomePending = true;
      playIntro();
    }
  }

  var profileSwitchRequest = null;
  var profileSwitchRevision = 0;

  function cancelProfileSwitch() {
    profileSwitchRevision += 1;
    if (profileSwitchRequest) { profileSwitchRequest.abort(); profileSwitchRequest = null; }
  }

  function switchProfile(id) {
    if (profileSwitchRequest || (modal === 'login' && loginBusy)) { return; }
    var dialog = modal;
    var isWelcome = dialog === 'welcome';
    function profileStatus(kind, message) {
      if (isWelcome) { document.getElementById('welcome-status').textContent = message; }
      else if (dialog === 'login') { loginStatus(message); }
      else { setConnectionStatus(kind, message); }
    }
    var active = jellyfin && typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null;
    if (active && active.userId === id) { if (isWelcome) { closeWelcome(); } else { closeConnection(); } return; }
    var server = serverInput.value.trim().replace(/\/+$/, '');
    var profile = storedProfiles().filter(function (p) { return p.server === server && p.session.userId === id; })[0];
    if (!profile) { return; }
    if (dialog === 'login') { cancelRestore(); cancelLoginQuick(); resetLoginQr('Wird vorbereitet …'); }
    var candidate = window.SMAIRYS_JELLYFIN.create(server);
    var revision = ++profileSwitchRevision;
    profileStatus('', 'Profil wird geprüft …');
    profileSwitchRequest = candidate.restoreSession(profile.session, function (error, user) {
      if (revision !== profileSwitchRevision || modal !== dialog) { return; }
      profileSwitchRequest = null;
      if (error || !user) {
        profileStatus('error', error && error.type === 'invalid-session' ? profile.username + ' bitte erneut anmelden.' : 'Server nicht erreichbar. Erneut versuchen.');
        if (dialog === 'login') { startLoginQuick(); }
        return;
      }
      // Persist before replacing the current session, so a storage failure is recoverable.
      try { window.localStorage.setItem('smairys.session', JSON.stringify(profile)); }
      catch (storageError) { profileStatus('error', 'Profil konnte nicht gespeichert werden.'); if (dialog === 'login') { startLoginQuick(); } return; }
      endSession(true);
      jellyfin = candidate;
      document.getElementById('auth-user').value = user.name || profile.username;
      rememberSession(server, user.name || profile.username);
      rememberConnection(server, user.name || profile.username);
      setConnectionStatus('ok', 'Angemeldet.');
      updateSessionUI();
      if (isWelcome) { closeWelcome(); } else if (dialog === 'connection') { closeConnection(); }
      setPage('start');
      if (isWelcome) { showWelcome(false); }
    });
  }

  function rememberSession(server, username) {
    var session = jellyfin && typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null;
    if (!session) { return false; }
    try {
      var record = { server: server, username: username || '', session: session };
      window.localStorage.setItem('smairys.session', JSON.stringify(record));
      var profiles = storedProfiles().filter(function (p) { return p.server !== server || p.session.userId !== session.userId; });
      profiles.unshift(record);
      try { writeProfiles(profiles); } catch (ignore) {}
      return true;
    } catch (error) { return false; }
  }

  function cancelRestore() {
    restoreRevision += 1;
    if (restoreRequest) { restoreRequest.abort(); restoreRequest = null; }
    if (restoreTimer !== null) { window.clearTimeout(restoreTimer); restoreTimer = null; }
    restoreRetries = 0;
  }

  function restoreSavedSession() {
    var saved, client, revision;
    if (restoreRequest || isConnected()) { return false; }
    try {
      saved = JSON.parse(window.localStorage.getItem('smairys.session') || 'null');
      if (!saved || typeof saved.server !== 'string' || !saved.session || window.SMAIRYS_JELLYFIN.normalizeAddress(saved.server) !== serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, '')) { return false; }
      client = window.SMAIRYS_JELLYFIN.create(saved.server);
    } catch (error) { return false; }
    if (typeof client.restoreSession !== 'function') { return false; }
    revision = ++restoreRevision;
    setConnectionStatus('', 'Anmeldung wird geprüft …');
    restoreRequest = client.restoreSession(saved.session, function (error, user) {
      if (revision !== restoreRevision) { return; }
      restoreRequest = null;
      if (error || !user) {
        if (error && error.type === 'invalid-session') {
          clearStoredSession();
          try { writeProfiles(storedProfiles().filter(function (p) { return p.server !== saved.server || p.session.userId !== saved.session.userId; })); } catch (ignore) {}
          var rows = document.getElementById(loginVisible ? 'login-profiles' : 'profile-rows');
          var hadProfileFocus = rows.contains(focused);
          var focusId = hadProfileFocus && focused.getAttribute('data-profile-id');
          var remaining = profilesForServer().filter(function (p) { return p.session.userId !== saved.session.userId; });
          renderProfiles(rows, remaining);
          if (hadProfileFocus) {
            var next = Array.prototype.filter.call(rows.children, function (node) { return node.getAttribute('data-profile-id') === focusId; })[0];
            focusElement(next || rows.firstElementChild || document.getElementById(loginVisible ? 'login-submit' : 'auth-open'));
          }
          setConnectionStatus('error', 'Bitte erneut anmelden.');
        }
        else { setConnectionStatus('error', 'Server nicht erreichbar. Bitte erneut versuchen.'); }
        if (loginVisible) {
          loginStatus(error && error.type === 'invalid-session' ? 'Bitte erneut anmelden.' : 'Server nicht erreichbar.');
          startLoginQuick();
          if ((!error || error.type !== 'invalid-session') && restoreRetries < 2) {
            restoreRetries += 1;
            restoreTimer = window.setTimeout(function () { restoreTimer = null; if (loginVisible && !loginBusy) { restoreSavedSession(); } }, 5000);
          }
        }
        return;
      }
      jellyfin = client;
      rememberSession(saved.server, user.name || saved.username);
      restoreRetries = 0;
      document.getElementById('auth-user').value = user.name || saved.username || '';
      updateSessionUI();
      setConnectionStatus('ok', 'Angemeldet.');
      if (!modal) {
        setPage('start');
        if (welcomePending && introTimer === null) { finishIntro(); }
      }
      else if (modal === 'connection' && document.getElementById('profile-main').style.display !== 'none') { focusElement(document.querySelector('.profile-row[aria-current]') || document.getElementById('auth-open')); }
    });
    return true;
  }

  function loginStatus(message) { document.getElementById('login-status').textContent = message || ''; }

  function resetLoginQr(message) {
    var qr = document.getElementById('login-qr');
    qr.onerror = null;
    qr.removeAttribute('src');
    qr.style.display = 'none';
    document.getElementById('login-qr-hint').textContent = 'QR-Code zur Anmeldung scannen';
    document.getElementById('login-code').textContent = '';
    document.getElementById('login-qr-retry').style.display = 'none';
    document.getElementById('login-qr-status').textContent = message;
  }

  function cancelLoginQuick() {
    loginRevision += 1;
    retryLoginQr = null;
    loginBusy = false;
    document.getElementById('login-user').readOnly = false;
    document.getElementById('login-password').readOnly = false;
    if (loginTimer !== null) { window.clearTimeout(loginTimer); loginTimer = null; }
    if (loginRequest) { loginRequest.abort(); loginRequest = null; }
    if (loginQrRequest) { loginQrRequest.abort(); loginQrRequest = null; }
    if (loginPairToken && loginPairBase) { window.SMAIRYS_HTTP.request({ method:'POST', url:loginPairBase + '/api/tv/close', headers:{Authorization:'Bearer ' + loginPairToken, 'Content-Type':'application/json'}, body:'{}' }, function () {}); }
    loginPairToken = ''; loginPairBase = '';
    if (loginClient && typeof loginClient.cancelQuickConnect === 'function') { loginClient.cancelQuickConnect(); }
    loginClient = null;
  }

  function hideLogin() {
    if (!loginVisible) { return; }
    loginVisible = false; cancelLoginQuick();
    document.getElementById('login-password').value = '';
    document.getElementById('login-view').style.display = 'none';
    if (modal === 'login') { modal = ''; }
  }

  function showLogin() {
    if (previewMode || isConnected()) { return; }
    loginVisible = true; modal = 'login';
    document.getElementById('login-view').style.display = 'block';
    document.getElementById('login-user').value = rememberedConnection ? rememberedConnection.username : '';
    document.getElementById('login-password').value = '';
    var profiles = document.getElementById('login-profiles');
    renderProfiles(profiles);
    focusElement(profiles.firstChild || document.getElementById('login-submit'));
  }

  function startLoginQuick() {
    var base = serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, ''), revision, started;
    var qr = document.getElementById('login-qr'), qrStatus = document.getElementById('login-qr-status');
    var pollFailures = 0;
    if (loginBusy) { return; }
    if (focused === document.getElementById('login-qr-retry')) { focusElement(document.getElementById('login-submit')); }
    cancelLoginQuick();
    resetLoginQr('Wird vorbereitet …');
    if (!loginVisible) { return; }
    try { loginClient = window.SMAIRYS_JELLYFIN.create(base); }
    catch (error) { qrStatus.textContent = 'Server einrichten'; return; }
    revision = loginRevision; started = new Date().getTime(); qrStatus.textContent = 'Wird vorbereitet …';
    function fail(message) { if (loginVisible && revision === loginRevision) { qrStatus.textContent = message; document.getElementById('login-qr-retry').style.display = 'inline-block'; } }
    function poll() {
      if (!loginVisible || revision !== loginRevision) { return; }
      if (new Date().getTime() - started > 120000) { startLoginQuick(); return; }
      loginRequest = loginClient.pollQuickConnect(function (error, result) {
        if (!loginVisible || revision !== loginRevision) { return; }
        loginRequest = null;
        if (error || !result) {
          if (error && (error.type === 'network' || error.type === 'timeout' || error.status >= 500) && ++pollFailures <= 2) {
            loginTimer = window.setTimeout(poll, 2000);
            return;
          }
          cancelLoginQuick();
          resetLoginQr('Verbindung nicht verfügbar');
          document.getElementById('login-qr-retry').style.display = 'inline-block';
          return;
        }
        pollFailures = 0;
        if (!result.authenticated) { loginTimer = window.setTimeout(poll, 1500); return; }
        loginStatus('Anmeldung läuft …');
        loginRequest = loginClient.finishQuickConnect(function (finishError, user) {
          if (!loginVisible || revision !== loginRevision) { return; }
          loginRequest = null;
          if (finishError || !user) { loginStatus('Anmeldung fehlgeschlagen.'); startLoginQuick(); return; }
          var pairToken = loginPairToken, pairBase = loginPairBase;
          loginPairToken = ''; loginPairBase = '';
          cancelRestore();
          jellyfin = loginClient; document.getElementById('auth-user').value = user.name || '';
          rememberSession(base, user.name || ''); rememberConnection(base, user.name || '');
          updateSessionUI(); setConnectionStatus('ok', 'Angemeldet.'); setPage('start');
          if (pairToken && pairBase) { connectAfterLogin(pairBase, pairToken); }
        });
      });
    }
    loginRequest = loginClient.beginQuickConnect(function (error, result) {
      if (!loginVisible || revision !== loginRevision) { return; }
      loginRequest = null;
      if (error || !result) { fail('Quick Connect nicht verfügbar'); return; }
      var backupCode = 'Jellyfin Quick Connect: ' + result.code, relay = companionAddress(base);
      var retryButton = document.getElementById('login-qr-retry');
      var qrHint = document.getElementById('login-qr-hint');
      document.getElementById('login-code').textContent = backupCode;
      function qrUnavailable() {
        qrHint.textContent = 'Code in Jellyfin unter Quick Connect eingeben';
        fail('QR-Code nicht verfügbar');
      }
      function requestQr() {
        if (!loginVisible || revision !== loginRevision || loginQrRequest) { return; }
        if (!relay) { qrUnavailable(); return; }
        if (focused === retryButton) { focusElement(document.getElementById('login-submit')); }
        retryButton.style.display = 'none';
        qrStatus.textContent = 'QR-Code wird geladen …';
        loginQrRequest = window.SMAIRYS_HTTP.request({ method: 'POST', url: relay + '/api/tv/quick-connect-qr', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ server: base, code: result.code }) }, function (qrError, data) {
          if (!loginVisible || revision !== loginRevision) { return; }
          loginQrRequest = null;
          if (qrError || !data || typeof data.svg !== 'string' || !/^<svg[\s>]/.test(data.svg) || data.svg.length > 262144 || typeof data.tvToken !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(data.tvToken)) {
            qrUnavailable();
            return;
          }
          loginPairToken = data.tvToken; loginPairBase = relay;
          qr.onerror = function () {
            if (!loginVisible || revision !== loginRevision) { return; }
            window.SMAIRYS_HTTP.request({ method:'POST', url:relay + '/api/tv/close', headers:{Authorization:'Bearer ' + loginPairToken, 'Content-Type':'application/json'}, body:'{}' }, function () {});
            loginPairToken = ''; loginPairBase = '';
            qr.style.display = 'none';
            document.getElementById('login-code').textContent = backupCode;
            qrUnavailable();
          };
          qr.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data.svg);
          qr.style.display = 'block'; qrStatus.textContent = '';
          qrHint.textContent = 'QR-Code zur Anmeldung scannen';
          document.getElementById('login-code').textContent = '';
        });
      }
      retryLoginQr = requestQr;
      requestQr();
      loginTimer = window.setTimeout(poll, 1500);
    });
  }

  function submitLogin() {
    var user = document.getElementById('login-user'), password = document.getElementById('login-password');
    var base = serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, ''), username = user.value, enteredPassword = password.value, revision;
    if (loginBusy) { return; }
    if (!username.replace(/^\s+|\s+$/g, '')) { loginStatus('Benutzername eingeben.'); focusElement(user); return; }
    cancelRestore(); cancelProfileSwitch(); cancelLoginQuick();
    resetLoginQr('Anmeldung läuft …');
    try { loginClient = window.SMAIRYS_JELLYFIN.create(base); }
    catch (error) { password.value = ''; loginStatus('Serveradresse prüfen.'); return; }
    revision = loginRevision; loginBusy = true; user.readOnly = true; password.readOnly = true; loginStatus('Anmeldung läuft …');
    loginRequest = loginClient.login(username, enteredPassword, function (error, authenticatedUser) {
      if (!loginVisible || revision !== loginRevision) { return; }
      loginRequest = null; loginBusy = false; password.value = ''; user.readOnly = false; password.readOnly = false;
      if (error) { loginStatus(error.type === 'http' && (error.status === 401 || error.status === 403) ? 'Zugangsdaten prüfen.' : 'Verbindung prüfen.'); focusElement(user); startLoginQuick(); return; }
      jellyfin = loginClient; document.getElementById('auth-user').value = authenticatedUser && authenticatedUser.name ? authenticatedUser.name : username;
      rememberSession(base, username);
      rememberConnection(base, username);
      enteredPassword = ''; updateSessionUI(); setConnectionStatus('ok', 'Angemeldet.'); setPage('start');
    });
  }

  function saveLoginServer() {
    var input = document.getElementById('login-server-input'), base;
    try { base = window.SMAIRYS_JELLYFIN.normalizeAddress(input.value); }
    catch (error) { loginStatus('Serveradresse prüfen.'); focusElement(input); return; }
    cancelRestore(); cancelProfileSwitch(); serverInput.value = base; loginStatus('');
    document.getElementById('login-user').value = rememberedConnection && rememberedConnection.server === base ? rememberedConnection.username : '';
    document.getElementById('login-password').value = '';
    renderProfiles(document.getElementById('login-profiles'));
    document.getElementById('login-server-box').style.display = 'none';
    focusElement(document.getElementById('login-user')); startLoginQuick();
  }

  function signOutProfile(id) {
    var base = serverInput.value.trim().replace(/\/+$/, '');
    var active = jellyfin && typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null;
    var profile = profilesForServer().filter(function (p) { return p.session.userId === id; })[0];
    var signingOutActive = active ? active.userId === id : typeof id === 'undefined';
    var username = profile ? profile.username : document.getElementById('auth-user').value;
    var storedProfileRemoved = true;
    if (!signingOutActive && !profile) { return; }
    cancelRestore();
    cancelProfileSwitch();
    try {
      var saved = JSON.parse(window.localStorage.getItem('smairys.session') || 'null');
      if (signingOutActive || (saved && saved.server === base && saved.session && saved.session.userId === id)) {
        if (!clearStoredSession()) { throw new Error('Stored session could not be removed'); }
      }
      if (profile) { writeProfiles(storedProfiles().filter(function (p) { return p.server !== base || p.session.userId !== id; })); }
    } catch (error) {
      storedProfileRemoved = false;
    }
    if (signingOutActive || (rememberedConnection && rememberedConnection.server === base && rememberedConnection.username === username)) {
      rememberConnection(base, signingOutActive ? username : '');
    }
    if (signingOutActive) {
      endSession(false, storedProfileRemoved);
      closeConnection();
      setPage('start');
      if (previewMode && profilesForServer().length) { openConnection(); }
      else { showLogin(); if (loginVisible) { startLoginQuick(); } }
    } else {
      window.SMAIRYS_JELLYFIN.create(base).logout(profile.session);
      renderProfiles();
      showProfileRemoval(true);
    }
    var message = storedProfileRemoved ? username + ' abgemeldet.' : 'Lokaler Speicher nicht verfügbar. Gespeichertes Profil später erneut prüfen.';
    setConnectionStatus(storedProfileRemoved ? 'ok' : 'error', message);
    if (loginVisible && !storedProfileRemoved) { loginStatus(message); }
  }

  function applyBranding() {
    var branding = window.SMAIRYS_BRANDING || {};
    var name = typeof branding.appTitle === 'string' ? branding.appTitle : 'Smairys Mediathek';
    var slogan = typeof branding.slogan === 'string' ? branding.slogan : 'deine freie Kinoerfahrung';
    document.title = name;
    document.getElementById('startup-brand').textContent = name;
    document.getElementById('brand-name-main').textContent = typeof branding.headerName === 'string' ? branding.headerName : 'SMAIRYS';
    document.getElementById('brand-name-sub').textContent = typeof branding.headerSubtitle === 'string' ? branding.headerSubtitle : 'MEDIATHEK';
    document.getElementById('login-brand-main').textContent = document.getElementById('brand-name-main').textContent;
    document.getElementById('login-brand-sub').textContent = document.getElementById('brand-name-sub').textContent;
    document.getElementById('brand-avatar').textContent = typeof branding.avatarInitial === 'string' ? branding.avatarInitial : 'S';
    document.querySelector('.brand').setAttribute('aria-label', name + (slogan ? ' – ' + slogan : ''));
  }

  function fitViewport() {
    var app = document.getElementById('app');
    var width = window.innerWidth || 1920;
    var height = window.innerHeight || 1080;
    var active = document.activeElement;
    var editing = active && active.tagName === 'INPUT';
    if (editing && viewportStableWidth && width === viewportStableWidth && height < viewportStableHeight * 0.8) { height = viewportStableHeight; }
    else if (!editing || !viewportStableHeight || height >= viewportStableHeight * 0.8) { viewportStableWidth = width; viewportStableHeight = height; }
    var scale = Math.min(width / 1920, height / 1080, 1);
    app.style.webkitTransformOrigin = '0 0';
    app.style.transformOrigin = '0 0';
    app.style.webkitTransform = 'scale(' + scale + ')';
    app.style.transform = 'scale(' + scale + ')';
  }

  function hasClass(element, name) {
    return (' ' + element.className + ' ').indexOf(' ' + name + ' ') !== -1;
  }

  function removeClass(element, name) {
    if (element) { element.className = (' ' + element.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, ''); }
  }

  function addClass(element, name) {
    if (element && !hasClass(element, name)) { element.className += ' ' + name; }
  }

  function setMotion(mode, persist) {
    var app = document.getElementById('app');
    var playerView = document.getElementById('player-view');
    var choices = document.querySelectorAll('[data-action="motion"]');
    var i;
    if (mode !== 'full' && mode !== 'reduced' && mode !== 'off') { mode = 'reduced'; }
    motionMode = mode;
    removeClass(app, 'motion-full');
    removeClass(app, 'motion-reduced');
    removeClass(app, 'motion-off');
    addClass(app, 'motion-' + mode);
    removeClass(playerView, 'motion-full');
    removeClass(playerView, 'motion-reduced');
    removeClass(playerView, 'motion-off');
    addClass(playerView, 'motion-' + mode);
    for (i = 0; i < choices.length; i += 1) {
      choices[i].setAttribute('aria-pressed', choices[i].getAttribute('data-mode') === mode ? 'true' : 'false');
    }
    if (persist) {
      motionManual = true;
      try { window.localStorage.setItem('smairys.motion', mode); } catch (error) {}
    }
  }

  function initializeMotion() {
    var mode = null;
    var noPreference = null;
    var supported = false;
    try { mode = window.localStorage.getItem('smairys.motion'); } catch (error) {}
    motionManual = mode === 'full' || mode === 'reduced' || mode === 'off';
    try {
      if (typeof window.matchMedia === 'function') {
        motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
        noPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
        supported = !!((motionPreference && motionPreference.matches) || (noPreference && noPreference.matches));
      }
    } catch (error) { motionPreference = null; }
    if (!motionManual) {
      mode = supported && noPreference && noPreference.matches ? 'full' : 'reduced';
    }
    if (motionPreference && supported) {
      motionPreferenceHandler = function (event) { if (!motionManual) { setMotion(event.matches ? 'reduced' : 'full', false); } };
      try {
        if (typeof motionPreference.addEventListener === 'function') { motionPreference.addEventListener('change', motionPreferenceHandler); }
        else if (typeof motionPreference.addListener === 'function') { motionPreference.addListener(motionPreferenceHandler); }
      } catch (error) {}
    }
    setMotion(mode, false);
  }

  function animatePage(element) {
    var revision = ++pageRevision;
    var frame = window.requestAnimationFrame || window.webkitRequestAnimationFrame;
    removeClass(homeView, 'page-enter');
    removeClass(sectionView, 'page-enter');
    if (motionMode === 'off' || typeof frame !== 'function') { return; }
    frame.call(window, function () { if (revision === pageRevision && !modal && element.style.display !== 'none') { addClass(element, 'page-enter'); } });
  }

  function clearPressed() {
    removeClass(pressed, 'is-pressed');
    pressed = null;
  }

  var headerReturnFocus = null;

  function focusElement(element) {
    if (element && element.getAttribute('data-zone') === 'nav' && focused &&
        focused.getAttribute('data-zone') !== 'nav' && document.getElementById('main-content').contains(focused) &&
        !hasClass(focused, 'profile-button') && focused.id !== 'app-update') {
      headerReturnFocus = focused;
    }
    if (!element) { return; }
    if (page === 'start' && !modal) { setHomeRecentExpanded(element.getAttribute('data-zone') === 'home-recent'); }
    if (page === 'start' && element.getAttribute('data-zone') === 'home-shortcuts') {
      document.getElementById('home-latest-section').style.display = 'none';
    }
    if (focused !== element) {
      removeClass(focused, 'is-focused');
      castRestoreFocus = false;
    }
    if (modal === 'detail') {
      var castName = null, castRole = null, castCaption = '';
      if (hasClass(element, 'cast-card')) {
        castFocus = element;
        castName = element.querySelector('.cast-name');
        castRole = element.querySelector('.cast-role');
      }
      if (castName && castName.scrollHeight > castName.clientHeight) { castCaption = castName.textContent; }
      if (castRole && (castRole.scrollHeight > castRole.clientHeight || castRole.scrollWidth > castRole.clientWidth)) { castCaption += (castCaption ? ' · ' : '') + castRole.textContent; }
      document.getElementById('cast-focused-name').textContent = castCaption;
      var creditName = document.getElementById('detail-director-name');
      creditName.textContent = '';
      if (hasClass(element, 'director-credit')) {
        var credits = element.parentNode;
        if (element.scrollWidth > element.clientWidth) { creditName.textContent = element.textContent; }
        if (element.offsetLeft < credits.scrollLeft) { credits.scrollLeft = element.offsetLeft; }
        else if (element.offsetLeft + element.offsetWidth > credits.scrollLeft + credits.clientWidth) {
          credits.scrollLeft = element.offsetLeft + element.offsetWidth - credits.clientWidth;
        }
      }
    }
    focused = element;
    var homeLibrary = page === 'start' ? document.getElementById('home-library') : null;
    var homeOffset = homeLibrary ? homeScrollOffset(homeLibrary, element) : 0;
    addClass(element, 'is-focused');
    element.focus();
    if (modal === 'detail') { updateDirectorEdges(); }
    if (homeLibrary && homeLibrary.scrollTop !== homeOffset) { homeLibrary.scrollTop = homeOffset; }
    var movieGrid = document.getElementById('section-cards');
    if (hasClass(movieGrid, 'movie-grid') && movieGrid.scrollTop) { movieGrid.scrollTop = 0; }
    // Hidden overflow can still be scrolled by focus, moving fixed TV dialogs off-screen.
    document.getElementById('app').scrollTop = 0;
    document.getElementById('app').scrollLeft = 0;
  }

  function nodesForZone(zone) {
    var elements = document.querySelectorAll('[data-zone="' + zone + '"]');
    var result = [];
    var i;
    for (i = 0; i < elements.length; i += 1) { if (isDisplayed(elements[i])) { result.push(elements[i]); } }
    return result;
  }

  function nearestHorizontal(origin, targets) {
    var anchor = hasClass(origin, 'search-film-wide') ? origin.querySelector('.poster') : origin;
    var bounds = anchor.getBoundingClientRect();
    var center = (bounds.left + bounds.right) / 2;
    var nearest = null, distance = Infinity, i, gap;
    for (i = 0; i < targets.length; i += 1) {
      anchor = hasClass(targets[i], 'search-film-wide') ? targets[i].querySelector('.poster') : targets[i];
      bounds = anchor.getBoundingClientRect();
      gap = Math.abs((bounds.left + bounds.right) / 2 - center);
      if (gap < distance) { nearest = targets[i]; distance = gap; }
    }
    return nearest;
  }

  function isDisplayed(element) {
    while (element && element !== document) {
      if (element.style && element.style.display === 'none') { return false; }
      element = element.parentNode;
    }
    return true;
  }

  function seriesEnabled() { return !!(window.SMAIRYS_DEVICE_DEFAULTS && window.SMAIRYS_DEVICE_DEFAULTS.enableSeries === true); }

  function isConnected() { return !!(jellyfin && jellyfin.isAuthenticated()); }
  function isMoviePage() { return page === 'filme' || page === 'klassiker' || page === 'sammlungen' || page === 'merkliste' || (page === 'suche' && !!searchActorId); }

  function requestMoviePage(start, limit, callback) {
    if (page === 'klassiker') {
      var years = [], year;
      for (year = 1880; year <= 2007; year += 1) { years.push(year); }
      return jellyfin.filterMovies(start, limit, callback, { sort: 'oldest', years: years });
    }
    if (page === 'filme' && (collectionActorId || selectedGenres.length || discoverStatus !== 'all' || discoverSort !== 'title' || discoverPeriod !== 'all')) { return jellyfin.filterMovies(start, limit, callback, { actorId: collectionActorId, genreIds: selectedGenres, filter: discoverStatus, sort: discoverSort, years: discoverYears() }); }
    if (page === 'sammlungen' && collectionId && (selectedGenres.length || collectionActorId)) { return jellyfin.filterMovies(start, limit, callback, { parentId: collectionId, actorId: collectionActorId, genreIds: selectedGenres }); }
    if (page === 'sammlungen') { return collectionId ? jellyfin.collectionMovies(collectionId, start, limit, callback) : jellyfin.collections(start, limit, callback); }
    if (page === 'merkliste') { return jellyfin.favorites(start, limit, callback, favoriteFilter); }
    if (page === 'suche' && searchActorId) { return jellyfin.actorMovies(searchActorId, start, limit, callback, searchPersonRole); }
    return jellyfin.movies(start, limit, callback);
  }

  function abortPeople() {
    peopleRevision += 1;
    if (peopleTimer !== null) { window.clearTimeout(peopleTimer); peopleTimer = null; }
    if (peopleRequest) { peopleRequest.abort(); peopleRequest = null; }
    if (searchActorRequest) { searchActorRequest.abort(); searchActorRequest = null; }
  }

  function sessionExpired() {
    if (modal === 'player') { stopPlayer(); }
    if (modal === 'detail') { closeDetail(); }
    else if (modal === 'connection') { closeConnection(); }
    else if (modal === 'welcome') { closeWelcome(); }
    else if (modal === 'person-reading') { activate(document.getElementById('person-reading-close')); }
    else if (modal === 'collection-actor') { closeCollectionActor(); }
    else if (modal === 'genre-modal') { closeGenreFilter(); }
    else if (modal === 'discover-options') { closeDiscoverOptions(); }
    endSession(); setPage('start');
    if (previewMode) { openConnection(); }
    else { showLogin(); loginStatus('Bitte erneut anmelden.'); startLoginQuick(); }
    setConnectionStatus('error', 'Die Sitzung ist abgelaufen. Bitte erneut anmelden.');
  }

  function indexOfNode(nodes, node) {
    var i;
    for (i = 0; i < nodes.length; i += 1) { if (nodes[i] === node) { return i; } }
    return -1;
  }

  function cardWithMovie(cards, id) {
    var i;
    for (i = 0; i < cards.length; i += 1) {
      if (cards[i].getAttribute('data-movie-id') === id) { return cards[i]; }
    }
    return null;
  }

  function moveWithin(zone, direction) {
    var nodes = nodesForZone(zone);
    var index = indexOfNode(nodes, focused);
    if (index < 0) { index = 0; }
    index = Math.max(0, Math.min(nodes.length - 1, index + direction));
    focusElement(nodes[index]);
  }

  function currentNav() {
    return document.querySelector('[data-page="' + navigationPage() + '"]');
  }

  function navigationPage() { return page === 'suche' ? 'filme' : (page === 'klassiker' ? 'start' : page); }

  function createCard(item, index, zone) {
    var card = document.createElement('button');
    var poster = document.createElement('span');
    var kind = document.createElement('span');
    var title = document.createElement('span');
    card.type = 'button';
    card.className = 'media-card';
    card.setAttribute('data-zone', zone || 'cards');
    card.setAttribute('data-action', 'detail');
    card.setAttribute('data-item', String(index));
    card.setAttribute('aria-label', item.title + (item.category === 'personen' ? ', Beispielperson' : ', Beispieltitel'));
    poster.className = 'poster art-' + item.art;
    kind.className = 'poster-kind';
    kind.textContent = item.kind.toUpperCase();
    title.className = 'card-title';
    title.textContent = item.title;
    card.appendChild(poster);
    card.appendChild(title);
    if (item.kind !== 'Film') { card.appendChild(kind); }
    return card;
  }

  function renderCards(container, indexes, zone) {
    var started = diagnostics ? diagnostics.now() : 0;
    var i;
    while (container.firstChild) { container.removeChild(container.firstChild); }
    for (i = 0; i < indexes.length; i += 1) { container.appendChild(createCard(items[indexes[i]], indexes[i], zone)); }
    if (diagnostics) { diagnostics.record('cards-dom', diagnostics.now() - started, indexes.length); }
  }

  function appendCardMetadata(card, item, showStatus, watchedIconOnly) {
    var metadata, label, track, progress, percent = 0;
    if (!item.year && !showStatus) { return; }
    metadata = document.createElement('span');
    metadata.className = 'card-metadata';
    if (item.year) {
      label = document.createElement('span');
      label.className = 'release-year';
      label.textContent = String(item.year);
      metadata.appendChild(label);
    }
    card.appendChild(metadata);
    if (!showStatus) { return; }
    if (item.isPlayed) {
      addClass(card, 'is-watched');
      label = document.createElement('span');
      label.className = watchedIconOnly ? 'home-played watchlist-watched' : 'home-played';
      if (watchedIconOnly) { label.setAttribute('aria-hidden', 'true'); }
      else { label.textContent = 'Gesehen'; }
      metadata.appendChild(label);
    }
    if (item.positionSeconds > 0 && item.positionSeconds < item.durationSeconds) {
      percent = Math.min(100, item.positionSeconds / item.durationSeconds * 100);
    } else if (!item.isPlayed && !item.positionSeconds && item.playedPercentage > 0 && item.playedPercentage < 100) {
      percent = item.playedPercentage;
    }
    if (percent > 0) {
      track = document.createElement('span');
      track.className = 'card-progress';
      progress = document.createElement('span');
      progress.className = 'home-progress';
      progress.style.width = percent + '%';
      track.appendChild(progress);
      metadata.appendChild(track);
    }
  }

  function renderMovies(previewOnly, direction) {
    var container = document.getElementById('section-cards');
    var i;
    var card;
    var poster;
    var image;
    var title;
    var row;
    var preview;
    var previousPage = movieStart > 0 ? cachedMoviePage(movieStart - 5) : null;
    var previousItems = previousPage ? previousPage.items.slice(movieStart - 5 - previousPage.start, movieStart - previousPage.start) : [];
    var previous;
    var nextPage = cachedMoviePage(movieStart + 5);
    var nextItems = nextPage ? nextPage.items.slice(movieStart + 5 - nextPage.start, movieStart + 10 - nextPage.start) : [];
    var item;
    container.className = 'cards movie-grid' + (movieItems.length ? '' : ' is-empty');
    if (!previewOnly) { container.scrollTop = 0; }
    if (previewOnly) {
      previous = container.querySelector('.movie-row-previous');
      preview = container.querySelector('.movie-row-preview');
      if (!preview || !previous) { return; }
      while (previous.firstChild) { previous.removeChild(previous.firstChild); }
      while (preview.firstChild) { preview.removeChild(preview.firstChild); }
    } else {
      while (container.firstChild) { container.removeChild(container.firstChild); }
      previous = document.createElement('div'); previous.className = 'movie-row movie-row-previous'; previous.setAttribute('aria-hidden', 'true'); container.appendChild(previous);
      row = document.createElement('div'); row.className = 'movie-row movie-row-active' + (direction ? ' movie-enter-' + direction : ''); container.appendChild(row);
      preview = document.createElement('div'); preview.className = 'movie-row movie-row-preview'; preview.setAttribute('aria-hidden', 'true'); container.appendChild(preview);
    }
    for (i = 0; i < previousItems.length + movieItems.length + nextItems.length; i += 1) {
      if (previewOnly && i >= previousItems.length && i < previousItems.length + movieItems.length) { continue; }
      item = i < previousItems.length ? previousItems[i] : (i < previousItems.length + movieItems.length ? movieItems[i - previousItems.length] : nextItems[i - previousItems.length - movieItems.length]);
      card = document.createElement(i >= previousItems.length && i < previousItems.length + movieItems.length ? 'button' : 'span');
      card.type = 'button'; card.className = 'media-card';
      if (i >= previousItems.length && i < previousItems.length + movieItems.length) {
        card.setAttribute('data-zone', 'cards'); card.setAttribute('data-action', page === 'sammlungen' && !collectionId ? 'collection-open' : 'movie-detail');
        card.setAttribute('data-movie-id', item.id); card.setAttribute('aria-label', item.title + (page === 'merkliste' && item.isPlayed ? ', gesehen' : ''));
      }
      poster = document.createElement('span'); poster.className = 'poster';
      if (item.imageUrl) {
        image = document.createElement('img'); image.alt = ''; image.src = item.imageUrl;
        image.onerror = function () { if (this.parentNode) { this.parentNode.removeChild(this); } };
        poster.appendChild(image);
      }
      title = document.createElement('span'); title.className = 'card-title'; title.textContent = item.title;
      card.appendChild(poster); card.appendChild(title);
      appendCardMetadata(card, item, true, page === 'merkliste');
      (i < previousItems.length ? previous : (i < previousItems.length + movieItems.length ? row : preview)).appendChild(card);
    }
    if (row && movieItems.length && (page === 'filme' || page === 'klassiker' || (page === 'sammlungen' && collectionId))) {
      appendMovieTotal(row, movieTotal);
    }
    if (row && movieItems.length && movieTotal > movieItems.length) {
      appendListPosition(row, 'vertical', movieStart, movieItems.length, movieTotal);
      var pagingStatus = document.createElement('span');
      pagingStatus.className = 'movie-paging-status';
      pagingStatus.setAttribute('role', 'status');
      row.appendChild(pagingStatus);
    }
  }

  function appendMovieTotal(container, total) {
    var label = document.createElement('span');
    label.className = 'movie-list-total';
    label.textContent = total === 1 ? '1 Film' : total + ' Filme';
    container.appendChild(label);
  }

  function setMoviePagingStatus(message) {
    var status = document.querySelector('#section-cards .movie-paging-status');
    if (status) { status.textContent = message; }
  }

  function appendListPosition(container, axis, start, count, total) {
    var position = document.createElement('span');
    var track = document.createElement('span');
    var thumb = document.createElement('span');
    var remaining = total - start - count;
    var groups = Math.ceil(total / 5);
    var size = Math.max(16, 100 / groups);
    var offset = (100 - size) * (start / 5) / (groups - 1);
    position.className = 'list-position list-position-' + axis;
    if (axis === 'horizontal') { addClass(container, 'has-horizontal-position'); }
    position.setAttribute('role', 'img');
    position.setAttribute('aria-label', 'Einträge ' + (start + 1) + ' bis ' + (start + count) + ' von ' + total);
    if (start > 0) { appendRailEdge(position, 'rail-edge-previous', ''); }
    track.className = 'list-track';
    track.setAttribute('aria-hidden', 'true');
    setListThumb(thumb, axis === 'vertical', size, offset);
    track.appendChild(thumb);
    position.appendChild(track);
    if (axis === 'vertical') {
      var groupLabel = document.createElement('span');
      var groupNumber = document.createElement('span');
      groupLabel.className = 'list-group-label';
      groupLabel.textContent = 'Reihe';
      groupNumber.textContent = (start / 5 + 1) + ' / ' + groups;
      groupLabel.appendChild(groupNumber);
      position.appendChild(groupLabel);
    }
    if (remaining > 0) { appendRailEdge(position, 'rail-edge-next', 'Noch ' + remaining); }
    else {
      var end = document.createElement('span');
      end.className = 'list-end';
      end.textContent = 'Ende';
      position.appendChild(end);
    }
    container.appendChild(position);
  }

  function setListThumb(thumb, vertical, size, offset) {
    thumb.style[vertical ? 'height' : 'width'] = size + '%';
    thumb.style[vertical ? 'top' : 'left'] = offset + '%';
  }

  function setMovieRetryBusy(retry, busy) {
    if (busy) { retry.setAttribute('aria-busy', 'true'); }
    else { retry.removeAttribute('aria-busy'); }
    document.getElementById('movie-retry-label').textContent = busy ? 'Lädt …' : 'Erneut versuchen';
  }

  function abortMovies() {
    movieRevision += 1;
    if (movieRequest) { movieRequest.abort(); movieRequest = null; }
    movieBackground = false;
    setMovieRetryBusy(document.getElementById('movie-retry'), false);
    if (moviePreviewRequest) { moviePreviewRequest.abort(); moviePreviewRequest = null; }
  }

  function cachedMoviePage(start) {
    var now = new Date().getTime();
    var i;
    var entry;
    for (i = moviePages.length - 1; i >= 0; i -= 1) {
      entry = moviePages[i];
      if (now - entry.time >= moviePageLifetime || now < entry.time) { moviePages.splice(i, 1); }
      else if (start >= entry.start && start < entry.start + entry.items.length) {
        moviePages.splice(i, 1); moviePages.push(entry); return entry;
      }
    }
    return null;
  }

  function validMoviePage(result, requested) {
    var seen = {};
    var i;
    var j;
    var id;
    var old;
    if (!result || !result.items || result.start !== requested || typeof result.total !== 'number' || result.total < 0 || result.total % 1 || result.items.length !== Math.min(moviePageSize, Math.max(0, result.total - requested))) { return false; }
    for (i = 0; i < result.items.length; i += 1) {
      id = '$' + result.items[i].id;
      if (Object.prototype.hasOwnProperty.call(seen, id)) { return false; }
      seen[id] = true;
    }
    for (i = 0; i < moviePages.length; i += 1) {
      old = moviePages[i];
      if (old.total !== result.total || old.start === requested) { continue; }
      for (j = 0; j < old.items.length; j += 1) {
        id = '$' + old.items[j].id;
        if (Object.prototype.hasOwnProperty.call(seen, id)) { return false; }
      }
    }
    return true;
  }

  function loadMovies(start, selectLast, force, key, background) {
    var revision;
    var focusBefore = focused;
    var empty = document.getElementById('empty-state');
    var retry = document.getElementById('movie-retry');
    var browse = document.getElementById('watchlist-browse');
    var classicsBack = document.getElementById('classics-back');
    var cached;
    var requestStart = Math.floor(start / moviePageSize) * moviePageSize;
    var paging = movieItems.length && start !== movieStart;
    if (!isConnected() || (movieNeedsRefresh && !force)) { return; }
    if (movieRequest && movieBackground && !background && paging) { abortMovies(); }
    if (movieRequest) { return; }
    if (moviePreviewRequest) { moviePreviewRequest.abort(); moviePreviewRequest = null; }
    revision = ++movieRevision;
    browse.style.display = 'none';
    if (force) { moviePages = []; }
    cached = cachedMoviePage(start);
    function received(error, result) {
      var cards;
      var direction;
      var restoreId = background && focused && focused.getAttribute('data-movie-id');
      var restoreIndex = restoreId ? indexOfNode(activeCards(), focused) : -1;
      var headerMovie = background && headerReturnFocus && headerReturnFocus.getAttribute('data-movie-id');
      if (revision !== movieRevision || !isMoviePage()) { return; }
      movieRequest = null;
      movieBackground = false;
      setMovieRetryBusy(retry, false);
      setMoviePagingStatus('');
      if (error) {
        if (error.type === 'unauthorized') {
          sessionExpired();
          return;
        }
        if (background) { return; }
        if (paging) {
          setMoviePagingStatus('Filmreihe nicht geladen. Erneut ' + (key === 39 ? '→' : (start > movieStart ? '↓' : '↑')) + ' drücken.');
          return;
        }
        empty.style.display = 'block'; empty.textContent = 'Filme konnten nicht geladen werden.';
        if (!movieItems.length) {
          retry.style.display = 'inline-block';
          if (page === 'klassiker' && focused === classicsBack && !modal) { focusElement(retry); }
        }
        return;
      }
      if (!cached && (!validMoviePage(result, requestStart) || (start > 0 && start >= result.total) || (!force && movieItems.length && result.total !== movieTotal))) {
        if (background && start > 0 && result && start >= result.total) { loadMovies(0, false, true, null, true); return; }
        moviePages = [];
        movieNeedsRefresh = true;
        empty.style.display = 'block'; empty.textContent = 'Die Filmliste hat sich geändert. Filme erneut öffnen.';
        if (!movieItems.length) {
          empty.textContent = 'Die Filmliste hat sich geändert.';
          retry.style.display = 'inline-block';
        }
        return;
      }
      if ((modal && movieItems.length) || (!background && focused !== focusBefore && focused && focused.getAttribute('data-zone') === 'cards')) {
        empty.style.display = movieNeedsRefresh ? 'block' : 'none';
        if (movieNeedsRefresh) { empty.textContent = 'Die Filmliste hat sich geändert. Filme erneut öffnen.'; }
        return;
      }
      if (!cached) {
        if (page === 'filme') { filmBrowseDirty = false; }
        if (moviePages.length && moviePages[0].total !== result.total) { moviePages = []; }
        result.time = new Date().getTime();
        moviePages.push(result);
        if (moviePages.length > 2) { moviePages.shift(); }
      }
      movieNeedsRefresh = false;
      direction = movieItems.length && start !== movieStart ? (start > movieStart ? 'down' : 'up') : '';
      movieItems = result.items.slice(start - result.start, start - result.start + 5);
      movieStart = start; movieTotal = result.total;
      if (page === 'suche' && searchActorId) { actorMovieCount = result.total; updatePersonCount(); }
      renderMovies(false, direction);
      empty.style.display = movieItems.length ? 'none' : 'block';
      empty.textContent = page === 'klassiker' ? 'Keine Filme bis 2007 gefunden.' : 'Keine Filme gefunden.';
      if (page === 'merkliste') {
        browse.style.display = !movieItems.length && favoriteFilter === 'all' ? 'inline-block' : 'none';
        empty.textContent = favoriteFilter === 'all' ? 'Deine Merkliste ist leer. Wähle in einer Filmvorschau „Merken“.' :
          (favoriteFilter === 'played' ? 'Keine gesehenen Filme auf deiner Merkliste.' : 'Keine ungesehenen Filme auf deiner Merkliste.');
      }
      if (page === 'suche' && searchActorId && searchPersonRole === 'Director') { empty.textContent = 'Keine Regiefilme in deiner Mediathek.'; }
      cards = activeCards();
      if (headerMovie) { headerReturnFocus = cardWithMovie(cards, headerMovie); }
      if (focused === retry && !modal) { focusElement(cards[0] || headerContentTarget(retry)); }
      else if (page === 'klassiker' && start === 0 && focused === classicsBack && !modal && cards.length) { focusElement(cards[0]); }
      retry.style.display = 'none';
      if (collectionFocusPending && page === 'sammlungen' && collectionId) {
        collectionFocusPending = false;
        if (focused === currentNav() && cards.length) { focusElement(cards[0]); }
      }
      if (restoreIndex >= 0) {
        var matching = cardWithMovie(cards, restoreId);
        focusElement(matching || cards[Math.min(restoreIndex, cards.length - 1)] || currentNav());
      } else if (!background && focusBefore && focused === focusBefore && focusBefore.getAttribute('data-zone') === 'cards') {
        focusElement(cards[Math.min(typeof selectLast === 'number' ? selectLast : (selectLast ? cards.length - 1 : 0), cards.length - 1)] || currentNav());
      }
      if ((movieStart > 0 && !cachedMoviePage(movieStart - 5)) || (movieStart + 5 < movieTotal && !cachedMoviePage(movieStart + 5))) {
        var previewIndex = movieStart > 0 && !cachedMoviePage(movieStart - 5) ? movieStart - 5 : movieStart + 5;
        var previewStart = Math.floor(previewIndex / moviePageSize) * moviePageSize;
        moviePreviewRequest = requestMoviePage(previewStart, moviePageSize, function (previewError, previewResult) {
          if (revision !== movieRevision || !isMoviePage()) { return; }
          moviePreviewRequest = null;
          if (previewError && previewError.type === 'unauthorized') { received(previewError); return; }
          if (previewError || !validMoviePage(previewResult, previewStart) || previewResult.total !== movieTotal) { return; }
          previewResult.time = new Date().getTime();
          moviePages.push(previewResult);
          if (moviePages.length > 2) { moviePages.shift(); }
          renderMovies(true);
        });
      }
    }
    if (cached) { received(null, cached); return; }
    if (paging) { setMoviePagingStatus('Filmreihe wird geladen …'); }
    else if (!background) { empty.style.display = 'block'; empty.textContent = 'Filme werden geladen …'; }
    if (isDisplayed(retry)) { setMovieRetryBusy(retry, true); }
    movieBackground = !!background;
    movieRequest = requestMoviePage(requestStart, moviePageSize, received);
  }

  function sectionIndexes() {
    var result = [];
    var query = searchInput.value.toLowerCase().replace(/^\s+|\s+$/g, '');
    var i;
    for (i = 0; i < items.length; i += 1) {
      if (items[i].category === 'personen' && page !== 'suche') { continue; }
      if ((page === 'filme' || page === 'serien' || page === 'sammlungen') && items[i].category !== page) { continue; }
      if (page === 'merkliste' && !saved[i]) { continue; }
      if (page === 'suche' && query && items[i].title.toLowerCase().indexOf(query) === -1) { continue; }
      result.push(i);
    }
    return result.slice(0, 5);
  }

  function renderSearchActors() {
    var container = document.getElementById('search-actors');
    var i, person, card, portrait, image, name;
    removeClass(container, 'has-horizontal-position');
    while (container.firstChild) { container.removeChild(container.firstChild); }
    for (i = 0; i < searchActorResults.length; i += 1) {
      person = searchActorResults[i];
      card = document.createElement('button'); card.type = 'button'; card.className = 'media-card';
      card.setAttribute('data-zone', 'search-actors'); card.setAttribute('data-action', 'actor-select');
      card.setAttribute('data-actor-id', person.id); card.setAttribute('data-actor-name', person.name);
      card.setAttribute('aria-label', person.name);
      portrait = document.createElement('span'); portrait.className = 'poster art-portrait';
      if (person.imageUrl) {
        addClass(portrait, 'has-image');
        image = document.createElement('img'); image.alt = ''; image.src = person.imageUrl;
        image.onerror = function () { this.style.display = 'none'; removeClass(this.parentNode, 'has-image'); };
        portrait.appendChild(image);
      }
      name = document.createElement('span'); name.className = 'card-title'; name.textContent = person.name;
      card.appendChild(portrait); card.appendChild(name); container.appendChild(card);
    }
    document.getElementById('search-actors-count').textContent = searchActorTotal ? searchActorTotal : '';
    if (searchActorResults.length && searchActorTotal > searchActorResults.length) {
      appendListPosition(container, 'horizontal', searchActorStart, searchActorResults.length, searchActorTotal);
    }
  }

  function loadSearchActors(start, selectLast) {
    var revision = peopleRevision;
    var term = searchInput.value.replace(/^\s+|\s+$/g, '');
    var focusBefore = focused;
    var status = document.getElementById('search-actors-status');
    var retry = document.getElementById('search-actors-retry');
    if (!term || searchActorRequest || searchMode !== 'movies' || searchActorId || page !== 'suche') { return; }
    status.textContent = searchActorResults.length ? '' : 'Schauspieler werden geladen …';
    retry.setAttribute('aria-disabled', 'true');
    searchActorRequest = jellyfin.searchPeople(term, start, 5, function (error, result) {
      if (revision !== peopleRevision || page !== 'suche' || searchActorId || searchMode !== 'movies' || term !== searchInput.value.replace(/^\s+|\s+$/g, '')) { return; }
      searchActorRequest = null;
      if (error && error.type === 'unauthorized') { sessionExpired(); return; }
      if (error || !result) {
        status.textContent = 'Schauspieler konnten nicht geladen werden.';
        retry.style.display = 'inline-block';
        retry.setAttribute('aria-disabled', 'false');
        return;
      }
      if (start !== searchActorStart && focused !== focusBefore) { return; }
      if (focused && focused.getAttribute('data-zone') === 'search-actors' && focused !== focusBefore) { return; }
      searchActorStart = start; searchActorTotal = result.total; searchActorResults = result.items;
      status.textContent = result.items.length ? '' : 'Keine Schauspieler gefunden.';
      renderSearchActors();
      if (focused === focusBefore && focused && (focused.getAttribute('data-zone') === 'search-actors' || focused === retry) && !modal) {
        var actors = nodesForZone('search-actors');
        focusElement(actors[selectLast ? actors.length - 1 : 0] || searchInput);
      }
      retry.style.display = 'none';
      retry.setAttribute('aria-disabled', 'false');
    });
  }

  function searchPeople(start, selectLast) {
    var term = searchInput.value.replace(/^\s+|\s+$/g, '');
    var revision;
    var focusBefore = focused;
    var container = document.getElementById('section-cards');
    var empty = document.getElementById('empty-state');
    abortPeople();
    if (term !== searchActorTerm) {
      removeClass(sectionView, 'has-no-movie-results');
      if (focused && /^(search-actors|search-actors-retry)$/.test(focused.getAttribute('data-zone'))) { focusElement(searchInput); }
      searchActorTerm = term; searchActorResults = []; searchActorStart = 0; searchActorTotal = 0;
      renderSearchActors();
      document.getElementById('search-actors-status').textContent = '';
      document.getElementById('search-actors-retry').style.display = 'none';
    }
    document.getElementById('search-actors-section').style.display = term && searchMode === 'movies' ? 'block' : 'none';
    if (searchMode === 'movies') { document.getElementById('section-title').textContent = term ? 'Filme' : ''; }
    start = typeof start === 'number' ? start : 0;
    if (!start && !selectLast) { while (container.firstChild) { container.removeChild(container.firstChild); } }
    if (!term) { empty.textContent = ''; empty.style.display = 'none'; return; }
    if (!jellyfin || typeof jellyfin.searchPeople !== 'function') { empty.textContent = 'Suche nicht verfügbar.'; empty.style.display = 'block'; return; }
    empty.textContent = 'Suche läuft …'; empty.style.display = 'block';
    revision = peopleRevision;
    peopleTimer = window.setTimeout(function () {
      peopleTimer = null;
      if (searchMode === 'movies' && !searchActorResults.length) { loadSearchActors(searchActorStart, false); }
      peopleRequest = jellyfin[searchMode === 'people' ? 'searchPeople' : (searchMode === 'series' ? 'searchSeries' : 'searchMovies')](term, start, 5, function (error, result) {
        var i, item, card, poster, image, title;
        if (revision !== peopleRevision || page !== 'suche' || searchActorId) { return; }
        peopleRequest = null;
        if (error && error.type === 'unauthorized') { sessionExpired(); return; }
        if (error || !result) {
          empty.textContent = 'Suche fehlgeschlagen.';
          if (searchMode === 'movies' && !container.children.length) { addClass(sectionView, 'has-no-movie-results'); }
          return;
        }
        if ((start || selectLast) && focused !== focusBefore && focused && focused.getAttribute('data-zone') === 'cards') { empty.style.display = 'none'; return; }
        peopleStart = start; peopleTotal = result.total;
        if (searchMode === 'movies' && !result.items.length) { addClass(sectionView, 'has-no-movie-results'); }
        else { removeClass(sectionView, 'has-no-movie-results'); }
        if (searchMode === 'movies') { movieItems = result.items; }
        removeClass(container, 'has-horizontal-position');
        while (container.firstChild) { container.removeChild(container.firstChild); }
        empty.style.display = result.items.length ? 'none' : 'block';
        empty.textContent = searchMode === 'people' ? 'Keine Schauspieler gefunden.' : (searchMode === 'series' ? 'Keine Serien gefunden.' : 'Keine Filme gefunden.');
        if (searchMode === 'movies' && result.items.length) {
          appendMovieTotal(container, result.total);
          if (result.total > result.items.length) { appendListPosition(container, 'horizontal', start, result.items.length, result.total); }
        }
        for (i = 0; i < result.items.length; i += 1) {
          item = result.items[i]; card = document.createElement('button'); card.type = 'button'; card.className = 'media-card';
          card.setAttribute('data-zone', 'cards');
          if (searchMode === 'people') { card.setAttribute('data-action', 'actor-select'); card.setAttribute('data-actor-id', item.id); card.setAttribute('data-actor-name', item.name); }
          else if (searchMode === 'series') { card.setAttribute('data-action', 'series-open'); card.setAttribute('data-series-id', item.id); card.setAttribute('data-series-name', item.title); }
          else { card.setAttribute('data-action', 'movie-detail'); card.setAttribute('data-movie-id', item.id); }
          if (searchMode === 'movies' && result.total <= 2) { addClass(card, 'search-film-wide'); }
          poster = document.createElement('span'); poster.className = 'poster';
          if (item.imageUrl) { image = document.createElement('img'); image.alt = ''; image.src = item.imageUrl; image.onerror = function () { this.style.display = 'none'; }; poster.appendChild(image); }
          title = document.createElement('span'); title.className = 'card-title'; title.textContent = searchMode === 'people' ? item.name : item.title;
          card.appendChild(poster); card.appendChild(title);
          appendCardMetadata(card, item, searchMode === 'movies');
          container.appendChild(card);
        }
        if ((start || selectLast) && focused === focusBefore) { var cards = activeCards(); focusElement(cards[selectLast ? cards.length - 1 : 0] || searchInput); }
      });
    }, 300);
  }

  function loadSeriesChildren(start, selectLast) {
    var context = seriesContext, revision, focusBefore = focused;
    var container = document.getElementById('section-cards');
    var empty = document.getElementById('empty-state');
    if (!context || !jellyfin || typeof jellyfin.seriesChildren !== 'function') { return; }
    abortPeople(); revision = peopleRevision;
    empty.style.display = 'block'; empty.textContent = context.seasonId ? 'Episoden werden geladen …' : 'Staffeln werden geladen …';
    peopleRequest = jellyfin.seriesChildren(context.seasonId || context.seriesId, context.seasonId ? 'Episode' : 'Season', start, 5, function (error, result) {
      var i, item, card, poster, image, title, cards;
      if (revision !== peopleRevision || page !== 'suche' || context !== seriesContext) { return; }
      peopleRequest = null;
      if (error && error.type === 'unauthorized') { sessionExpired(); return; }
      if (error || !result) { empty.textContent = 'Liste konnte nicht geladen werden.'; return; }
      if (focused !== focusBefore && focused && focused.getAttribute('data-zone') === 'cards') { return; }
      peopleStart = start; peopleTotal = result.total;
      if (context.seasonId) { movieItems = result.items; }
      while (container.firstChild) { container.removeChild(container.firstChild); }
      empty.style.display = result.items.length ? 'none' : 'block';
      empty.textContent = context.seasonId ? 'Keine Episoden gefunden.' : 'Keine Staffeln gefunden.';
      for (i = 0; i < result.items.length; i += 1) {
        item = result.items[i]; card = document.createElement('button'); card.type = 'button'; card.className = 'media-card'; card.setAttribute('data-zone', 'cards');
        if (context.seasonId) { card.setAttribute('data-action', 'movie-detail'); card.setAttribute('data-movie-id', item.id); }
        else { card.setAttribute('data-action', 'season-open'); card.setAttribute('data-season-id', item.id); card.setAttribute('data-season-name', item.title); }
        poster = document.createElement('span'); poster.className = 'poster';
        if (item.imageUrl) { image = document.createElement('img'); image.alt = ''; image.src = item.imageUrl; image.onerror = function () { this.style.display = 'none'; }; poster.appendChild(image); }
        title = document.createElement('span'); title.className = 'card-title'; title.textContent = item.title;
        card.appendChild(poster); card.appendChild(title);
        appendCardMetadata(card, item, true);
        container.appendChild(card);
      }
      if (focused === focusBefore && !modal) { cards = activeCards(); focusElement(cards[selectLast ? cards.length - 1 : 0] || document.getElementById('actor-back')); }
    });
  }

  function backSeries() {
    var context = seriesContext;
    if (!context) { return; }
    abortPeople();
    if (context.seasonId) { context.seasonId = ''; context.seasonName = ''; renderSection(); loadSeriesChildren(context.seasonStart || 0, false); }
    else { seriesContext = null; renderSection(); focusElement(searchInput); }
  }

  function personFact(list, label, value) {
    var fact = document.createElement('div');
    var term = document.createElement('dt');
    var description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    fact.appendChild(term);
    fact.appendChild(description);
    list.appendChild(fact);
  }

  function biographyPreview(overview) {
    var text = overview.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    var excerpt;
    if (text.length <= 210) { return text; }
    excerpt = text.substring(0, 210).replace(/\s+\S*$/, '');
    return (excerpt || text.substring(0, 210)) + ' …';
  }

  function openActor(id, name, role) {
    var searchCards = null;
    var cardNodes;
    var i;
    var parent = actorOrigin;
    if (!id || !isConnected() || !jellyfin || typeof jellyfin.actorMovies !== 'function') { return; }
    if (page === 'suche' && !searchActorId && (modal === 'detail' || searchMode === 'people' || searchMode === 'movies')) {
      searchCards = []; cardNodes = document.getElementById('section-cards').children;
      for (i = 0; i < cardNodes.length; i += 1) { searchCards.push(cardNodes[i]); }
    }
    actorOrigin = modal === 'detail' ? { page: page, movieId: activeMovieId, actorId: id, actorFilter: searchActorId, items: movieItems, pages: moviePages, start: movieStart, total: movieTotal, collectionId: collectionId, collectionName: collectionName, collectionOrigin: collectionOrigin, searchTerm: searchInput.value, searchMode: searchMode, peopleStart: peopleStart, peopleTotal: peopleTotal, searchCards: searchCards, homeRail: page === 'start' && returnFocus ? returnFocus.getAttribute('data-zone') : '' } : (page === 'start' ? { page: 'start', homeTip: true } : null);
    if (!actorOrigin && searchCards) {
      actorOrigin = { page: 'suche', actorId: id, searchTerm: searchInput.value, searchMode: searchMode,
        peopleStart: peopleStart, peopleTotal: peopleTotal, searchCards: searchCards };
    }
    if (actorOrigin && searchCards && searchMode === 'movies') {
      actorOrigin.searchActors = { items: searchActorResults.slice(), start: searchActorStart, total: searchActorTotal, term: searchActorTerm };
      actorOrigin.searchMovieStatus = document.getElementById('empty-state').textContent;
    }
    if (actorOrigin && actorOrigin.movieId) {
      actorOrigin.creditRole = role || '';
      if (searchActorId) {
        actorOrigin.parent = parent;
        actorOrigin.personRole = searchPersonRole;
        actorOrigin.personName = document.getElementById('person-name').textContent;
      }
      actorOrigin.genres = selectedGenres.slice();
      actorOrigin.actorIdFilter = collectionActorId;
      actorOrigin.actorNameFilter = collectionActorName;
      if (returnFocus && returnFocus === visibleCollectionNext()) { actorOrigin.nextMovie = collectionNext; }
    }
    if (modal === 'detail') { closeDetail(); }
    if (page !== 'suche') { setPage('suche'); }
    abortPeople(); abortMovies();
    searchActorId = id; searchPersonRole = role || ''; moviePages = []; movieItems = []; movieStart = 0; movieTotal = 0; movieNeedsRefresh = false;
    actorSeriesTotal = null; actorMovieCount = null;
    searchInput.value = name || '';
    loadPersonProfile(id, name);
    renderSection();
    document.getElementById('empty-state').textContent = 'Filme werden geladen …';
    focusElement(document.getElementById('actor-back'));
    loadMovies(0, false, true);
  }

  function loadPersonProfile(id, name) {
    document.getElementById('person-name').textContent = name || '';
    document.getElementById('person-facts').textContent = '';
    document.getElementById('person-bio').textContent = '';
    document.getElementById('person-count').textContent = '';
    document.getElementById('person-image').style.backgroundImage = '';
    document.getElementById('person-line').textContent = '';
    document.getElementById('person-story').hidden = true;
    document.getElementById('person-read').hidden = true;
    document.getElementById('person-reading-text').textContent = '';
    if (searchPersonRole !== 'Director' && seriesEnabled() && typeof jellyfin.actorSeries === 'function') { jellyfin.actorSeries(id, 0, 1, function (error, result) { if (!error && result && page === 'suche' && searchActorId === id && searchPersonRole !== 'Director') { actorSeriesTotal = result.total; updatePersonCount(); } }); }
    if (typeof jellyfin.personDetails === 'function') {
      jellyfin.personDetails(id, function (error, person) {
        var birth, end, age, date, line = '', viewer;
        var facts = document.getElementById('person-facts');
        var bio = document.getElementById('person-bio');
        var overview;
        if (page !== 'suche' || searchActorId !== id || error || !person) { return; }
        document.getElementById('person-name').textContent = person.name;
        if (person.imageUrl) { document.getElementById('person-image').style.backgroundImage = 'url("' + person.imageUrl.replace(/["\\\n\r]/g, '') + '"), url("assets/portrait.svg")'; }
        birth = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(person.born);
        end = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(person.died);
        if (birth) {
          date = end ? new Date(Number(end[1]), Number(end[2]) - 1, Number(end[3])) : new Date();
          age = date.getFullYear() - Number(birth[1]) - (date.getMonth() + 1 < Number(birth[2]) || (date.getMonth() + 1 === Number(birth[2]) && date.getDate() < Number(birth[3])) ? 1 : 0);
          if (age < 0 || age >= 120) { age = null; }
          personFact(facts, 'Geboren', birth[3] + '.' + birth[2] + '.' + birth[1] + (!end && age !== null ? ' · ' + age + ' Jahre' : ''));
        }
        if (end) { personFact(facts, 'Gestorben', end[3] + '.' + end[2] + '.' + end[1] + (typeof age === 'number' ? ' · mit ' + age + ' Jahren' : '')); }
        if (typeof person.birthplace === 'string' && person.birthplace) { personFact(facts, 'Geburtsort', person.birthplace); }
        if (person.name.toLowerCase() === 'keanu reeves') {
          viewer = document.getElementById('auth-user').value.replace(/^\s+|\s+$/g, '').substring(0, 32);
          line = 'Echsenmensch? Wir stellen nur Fragen' + (viewer ? ', ' + viewer : '') + '.';
        } else if (person.name.toLowerCase() === 'robert de niro') { line = 'You talkin’ to me? Ja, genau dich meinen wir.'; }
        overview = (person.overview || '').replace(/^\s+|\s+$/g, '');
        bio.textContent = biographyPreview(overview);
        document.getElementById('person-line').textContent = line;
        document.getElementById('person-story').hidden = !overview && !line;
        if (overview) {
          document.getElementById('person-reading-text').textContent = overview;
          document.getElementById('person-read').hidden = bio.textContent === overview.replace(/\s+/g, ' ');
        }
      });
    }
  }

  function updatePersonCount() {
    document.getElementById('person-count').textContent = actorMovieCount === null ? '' : actorMovieCount + (actorMovieCount === 1 ? ' Film' : ' Filme') + (searchPersonRole === 'Director' || !seriesEnabled() || actorSeriesTotal === null ? '' : ' · ' + actorSeriesTotal + (actorSeriesTotal === 1 ? ' Serie' : ' Serien'));
  }

  function backToPeople() {
    var origin = actorOrigin;
    var cards;
    var i;
    actorOrigin = null;
    if (origin) {
      if (origin.homeTip) { setPage('start'); focusElement(currentNav()); return; }
      if (!origin.movieId && origin.searchCards) {
        abortMovies(); searchActorId = ''; searchPersonRole = ''; moviePages = []; movieItems = [];
        searchInput.value = origin.searchTerm; searchMode = origin.searchMode;
        peopleStart = origin.peopleStart; peopleTotal = origin.peopleTotal;
        renderSection(); abortPeople();
        var results = document.getElementById('section-cards');
        var actorCard;
        while (results.firstChild) { results.removeChild(results.firstChild); }
        for (i = 0; i < origin.searchCards.length; i += 1) {
          results.appendChild(origin.searchCards[i]);
          if (origin.searchCards[i].getAttribute('data-actor-id') === origin.actorId) { actorCard = origin.searchCards[i]; }
        }
        document.getElementById('empty-state').style.display = 'none';
        restoreSearchActors(origin);
        var restoredActors = nodesForZone('search-actors');
        for (i = 0; i < restoredActors.length; i += 1) {
          if (restoredActors[i].getAttribute('data-actor-id') === origin.actorId) { actorCard = restoredActors[i]; }
        }
        focusElement(actorCard || searchInput);
        return;
      }
      if (origin.page === 'start') {
        homeRestore = origin;
        setPage('start');
        return;
      }
      setPage(origin.page); abortMovies();
      searchActorId = origin.actorFilter; movieItems = origin.items; moviePages = origin.pages; movieStart = origin.start; movieTotal = origin.total; movieNeedsRefresh = false;
      searchPersonRole = origin.personRole || '';
      if (searchActorId) {
        actorOrigin = origin.parent || null;
        actorSeriesTotal = null; actorMovieCount = origin.total;
        loadPersonProfile(searchActorId, origin.personName);
        updatePersonCount();
      }
      collectionId = origin.collectionId; collectionName = origin.collectionName; collectionOrigin = origin.collectionOrigin;
      selectedGenres = origin.genres; collectionActorId = origin.actorIdFilter; collectionActorName = origin.actorNameFilter;
      searchInput.value = origin.searchTerm; searchMode = origin.searchMode; peopleStart = origin.peopleStart; peopleTotal = origin.peopleTotal;
      if (origin.nextMovie && origin.nextMovie.id === origin.movieId) {
        collectionNextFor = collectionId;
        showCollectionNext(origin.nextMovie);
      }
      renderSection();
      if (origin.nextMovie && visibleCollectionNext()) {
        focusElement(visibleCollectionNext()); restoreFilmCredit(origin); return;
      }
      if (origin.searchCards) {
        abortPeople();
        var container = document.getElementById('section-cards');
        while (container.firstChild) { container.removeChild(container.firstChild); }
        for (i = 0; i < origin.searchCards.length; i += 1) { container.appendChild(origin.searchCards[i]); }
        document.getElementById('empty-state').style.display = 'none';
        restoreSearchActors(origin);
      }
      cards = activeCards();
      for (i = 0; i < cards.length; i += 1) {
        if (cards[i].getAttribute('data-movie-id') === origin.movieId) {
          focusElement(cards[i]); restoreFilmCredit(origin); return;
        }
      }
      focusElement(currentNav()); return;
    }
    abortMovies(); searchActorId = ''; searchPersonRole = ''; moviePages = []; movieItems = [];
    renderSection(); focusElement(searchInput);
  }

  function restoreFilmCredit(origin) {
    castRestoreId = origin.actorId;
    castRestoreRole = origin.creditRole || '';
    openMovie(origin.movieId);
  }

  function restoreSearchActors(origin) {
    var results = document.getElementById('section-cards');
    if (results.querySelector('.list-position-horizontal')) { addClass(results, 'has-horizontal-position'); }
    if (!origin.searchActors) { return; }
    searchActorResults = origin.searchActors.items; searchActorStart = origin.searchActors.start;
    searchActorTotal = origin.searchActors.total; searchActorTerm = origin.searchActors.term;
    renderSearchActors();
    document.getElementById('search-actors-status').textContent = searchActorResults.length ? '' : 'Keine Schauspieler gefunden.';
    document.getElementById('search-actors-section').style.display = 'block';
    if (origin.searchCards && !origin.searchCards.length) {
      addClass(sectionView, 'has-no-movie-results');
      document.getElementById('empty-state').style.display = 'block';
      document.getElementById('empty-state').textContent = origin.searchMovieStatus || 'Keine Filme gefunden.';
    }
  }

  function cancelCollectionActorSearch() {
    collectionActorRevision += 1;
    if (collectionActorTimer !== null) { window.clearTimeout(collectionActorTimer); collectionActorTimer = null; }
    if (collectionActorRequest) { collectionActorRequest.abort(); collectionActorRequest = null; }
  }

  function closeCollectionActor() {
    cancelCollectionActorSearch();
    if (actorRankRequest) { actorRankRequest.abort(); actorRankRequest = null; }
    rankedActors = null;
    document.getElementById('collection-actor-modal').style.display = 'none';
    if (modal === 'collection-actor') { modal = ''; }
    focusElement(document.getElementById('collection-actor-filter'));
  }

  function actorPageButtons() {
    document.getElementById('actor-prev').setAttribute('aria-disabled', actorBrowseStart === 0 ? 'true' : 'false');
    document.getElementById('actor-next').setAttribute('aria-disabled', actorBrowseStart + actorPageSize >= actorBrowseTotal ? 'true' : 'false');
  }

  function actorLetters() {
    var row = document.getElementById('actor-letters');
    var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var button, i;
    row.style.display = actorResultsRanked ? 'block' : 'none';
    if (!actorResultsRanked) { return; }
    if (!row.firstChild) {
      for (i = -1; i < letters.length; i += 1) {
        button = document.createElement('button');
        button.type = 'button'; button.className = 'action-button action-secondary';
        button.textContent = letters.charAt(i) || 'Alle';
        button.setAttribute('data-action', 'actor-letter');
        button.setAttribute('data-zone', 'collection-actor');
        button.setAttribute('data-letter', letters.charAt(i));
        row.appendChild(button);
      }
    }
    for (i = 0; i < row.children.length; i += 1) {
      button = row.children[i];
      button.setAttribute('aria-pressed', button.getAttribute('data-letter') === actorLetter ? 'true' : 'false');
    }
  }

  function renderActorPage(list, items) {
    var oldIndex = indexOfNode(list.children, focused);
    var i, person, button, portrait, copy, label, count;
    list.textContent = '';
    for (i = 0; i < items.length; i += 1) {
      person = items[i];
      button = document.createElement('button'); button.type = 'button'; button.className = 'actor-choice';
      button.setAttribute('data-zone', 'collection-actor'); button.setAttribute('data-action', 'collection-actor-select');
      button.setAttribute('data-actor-id', person.id); button.setAttribute('data-actor-name', person.name);
      portrait = document.createElement('span'); portrait.className = 'actor-choice-portrait';
      if (person.imageUrl) { portrait.style.backgroundImage = 'url("' + person.imageUrl.replace(/["\\\n\r]/g, '') + '"), url("assets/portrait.svg")'; }
      copy = document.createElement('span'); copy.className = 'actor-choice-copy';
      label = document.createElement('span'); label.className = 'actor-choice-name'; label.textContent = person.name;
      button.appendChild(portrait); button.appendChild(copy); copy.appendChild(label);
      if (person.count > 0) {
        count = document.createElement('span'); count.className = 'actor-choice-count';
        count.textContent = person.count + (person.count === 1 ? ' Film' : ' Filme');
        copy.appendChild(count);
      }
      list.appendChild(button);
    }
    if (oldIndex >= 0) { focusElement(list.children[Math.min(oldIndex, items.length - 1)] || document.getElementById('collection-actor-search')); }
    else if (actorInitialFocus && focused && focused.id === 'collection-actor-clear' && list.firstChild) { focusElement(list.firstChild); }
    actorInitialFocus = false;
  }

  function searchCollectionActors(start, reset) {
    var term = document.getElementById('collection-actor-search').value.trim();
    var list = document.getElementById('collection-actor-results');
    var status = document.getElementById('collection-actor-status');
    cancelCollectionActorSearch();
    var revision = collectionActorRevision;
    if (reset) {
      // A late ranking must not change the source or order of a page being browsed.
      if (actorResultsRanked !== (rankedActors !== null)) {
        actorResultsRanked = rankedActors !== null;
        actorLetters();
      }
      actorBrowseStart = 0; actorBrowseTotal = 0; actorLastIndex = 0;
      actorPageButtons(); list.textContent = '';
    }
    if (!term && actorRankRequest) { status.textContent = 'Filmzahlen werden ermittelt …'; return; }
    if (term.length > 200) { status.textContent = 'Name ist zu lang'; return; }
    function received(error, data) {
      if (modal !== 'collection-actor' || revision !== collectionActorRevision) { return; }
      collectionActorRequest = null;
      if (error && error.type === 'unauthorized') { closeCollectionActor(); sessionExpired(); return; }
      if (error || !data || !Array.isArray(data.items)) { status.textContent = 'Suche nicht verfügbar'; return; }
      if (start > 0 && start >= data.total) { searchCollectionActors(0); return; }
      actorBrowseStart = start;
      actorBrowseTotal = data.total;
      actorPageButtons();
      var order = actorResultsRanked ? 'Meiste Filme · ' : (page === 'filme' && !term ? 'Filmzahl nicht verfügbar · ' : '');
      status.textContent = data.items.length ? order + (start + 1) + '–' + (start + data.items.length) + ' von ' + data.total : 'Keine Schauspieler gefunden';
      renderActorPage(list, data.items);
    }
    if (actorResultsRanked) {
      var query = term.toLowerCase();
      var matching = rankedActors.filter(function (person) {
        var name = person.name.toLowerCase();
        var first = name.charAt(0).replace('ä', 'a').replace('ö', 'o').replace('ü', 'u');
        return (!actorLetter || first === actorLetter.toLowerCase()) && name.indexOf(query) !== -1;
      });
      received(null, { items: matching.slice(start, start + actorPageSize), total: matching.length });
      return;
    }
    status.textContent = 'Suche …';
    collectionActorTimer = window.setTimeout(function () {
      collectionActorTimer = null;
      if (modal !== 'collection-actor' || revision !== collectionActorRevision || !isConnected()) { return; }
      collectionActorRequest = term ? jellyfin.searchPeople(term, start, actorPageSize, received) : jellyfin.browseActors(start, actorPageSize, received);
    }, term && start === 0 ? 300 : 0);
  }

  function openCollectionActor() {
    if (!isConnected() || modal || (page !== 'filme' && !(page === 'sammlungen' && collectionId))) { return; }
    modal = 'collection-actor'; document.getElementById('collection-actor-modal').style.display = 'block';
    document.getElementById('collection-actor-search').value = '';
    document.getElementById('collection-actor-results').textContent = '';
    actorBrowseStart = 0; actorBrowseTotal = 0; actorLastIndex = 0; actorLetter = ''; rankedActors = null; actorResultsRanked = false;
    actorPageButtons(); actorLetters();
    focusElement(document.getElementById('collection-actor-clear'));
    actorInitialFocus = true;
    if (page !== 'filme') { searchCollectionActors(0); return; }
    document.getElementById('collection-actor-status').textContent = 'Filmzahlen werden ermittelt …';
    actorRankRequest = jellyfin.rankedMovieActors(function (error, people) {
      actorRankRequest = null;
      if (modal !== 'collection-actor') { return; }
      if (error && error.type === 'unauthorized') { closeCollectionActor(); sessionExpired(); return; }
      rankedActors = error ? null : people;
      if (!document.getElementById('collection-actor-search').value.trim()) { searchCollectionActors(0, true); }
    });
  }

  function applyCollectionActor(id, name) {
    collectionActorId = id || ''; collectionActorName = name || '';
    closeCollectionActor(); abortMovies(); movieItems = []; moviePages = []; movieStart = 0; movieTotal = 0; movieNeedsRefresh = false;
    renderSection(); focusElement(document.getElementById('collection-actor-filter')); loadMovies(0, false, true);
  }

  var genreArt = [
    [/^(action|actionfilm)$/, 'copper', 'M3 21h6l6-4m-5-7 4-1 3-4 5 1 3 3 4 1 1 4-3 2-13-2-4-2Zm5 4a2 2 0 1 0 4 1m5 1a2 2 0 1 0 4 0M3 7l6 1m-7 4 5 1'],
    [/abenteuer|adventure/, 'sand', 'M3 26 12 13l4 5 6-9 8 17ZM22 9V3l7 2-7 2m-12 9 2 2 2-2'],
    [/animation|zeichentrick/, 'blue', 'M5 8h15v16H5zM10 4h15v16m-4 5h6m-17-7 4-6 4 6z'],
    [/doku|documentary/, 'sand', 'M5 9h21v16H5zM10 9l2-4h7l2 4m0 8a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z'],
    [/kom.die|comedy/, 'copper', 'M5 12q11 4 22 0-2 13-11 13T5 12Zm4 1 1 5h12l1-5'],
    [/drama/, 'sand', 'M5 6q11 4 22 0v10c0 8-6 12-11 13-5-1-11-5-11-13Zm5 8 3 1m6 0 3-1m-10 8q4-4 8 0'],
    [/famil|family/, 'sand', 'M3 15 16 5l13 10m-4-2v14H7V13m6 14v-8h6v8'],
    [/thriller/, 'copper', 'M4 18h6l3-9 5 15 3-6h7M6 6h20v21H6'],
    [/krimi|crime/, 'blue', 'M6 17a10 10 0 0 1 20 0v4m-16-3a6 6 0 0 1 12 0l-1 7m-7-7a2 2 0 0 1 4 0c0 4-1 7-3 10m-5-7-2 4m16 1-1 2'],
    [/science.fiction|sci.fi|scifi/, 'blue', 'M23 17a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-1-8c4-2 7-3 8-1 1 2-4 7-12 12-7 5-14 7-15 5-1-1 1-4 5-7M26 3v4m-2-2h4'],
    [/horror/, 'copper', 'M12 5 5 23m14-19-8 23m16-21-8 22'],
    [/fantasy/, 'blue', 'M5 27 21 11m2-8v8m-4-4h8m-16-3v6M8 7h6m9 14v6m-3-3h6'],
    [/roman|liebe/, 'copper', 'M16 27 5 16C0 7 11 3 16 11 21 3 32 7 27 16Z'],
    [/western/, 'sand', 'M16 27V7a3 3 0 0 1 6 0v7h3v-3a2 2 0 0 1 4 0v6a3 3 0 0 1-3 3h-4v7m-6-8h-5a3 3 0 0 1-3-3v-5a2 2 0 0 1 4 0v3h4M5 27h23'],
    [/musik|music/, 'blue', 'M12 23V8l14-3v15m-14 3a4 3 0 1 1-8 0 4 3 0 0 1 8 0Zm14-3a4 3 0 1 1-8 0 4 3 0 0 1 8 0Z']
  ];

  function genreIcon(name) {
    var ns = 'http://www.w3.org/2000/svg', icon = document.createElementNS(ns, 'svg');
    var path = document.createElementNS(ns, 'path'), i, art = ['','neutral','M4 9h14l10 10-8 8L4 12Zm6 3h.1'];
    for (i = 0; i < genreArt.length; i += 1) {
      if (genreArt[i][0].test(name.toLowerCase())) { art = genreArt[i]; break; }
    }
    icon.setAttribute('viewBox', '0 0 32 32'); icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('class', 'genre-icon genre-icon-' + art[1]);
    path.setAttribute('d', art[2]); icon.appendChild(path);
    return icon;
  }

  function updateGenreSelection(button) {
    button.setAttribute('aria-pressed', draftGenres.indexOf(button.getAttribute('data-genre-id')) >= 0 ? 'true' : 'false');
  }

  function renderGenreOptions(start) {
    var list = document.getElementById('genre-results'), i, button, name, check;
    if (!start) { list.textContent = ''; }
    for (i = start; i < genreItems.length; i += 1) {
      button = document.createElement('button');
      button.type = 'button'; button.className = 'genre-tile';
      button.setAttribute('data-zone', 'genre-modal'); button.setAttribute('data-action', 'genre-toggle'); button.setAttribute('data-genre-id', genreItems[i].id);
      name = document.createElement('span'); name.className = 'genre-name'; name.textContent = genreItems[i].name;
      check = document.createElement('span'); check.className = 'genre-check'; check.setAttribute('aria-hidden', 'true');
      button.appendChild(genreIcon(genreItems[i].name)); button.appendChild(name); button.appendChild(check);
      updateGenreSelection(button); list.appendChild(button);
    }
  }

  function renderGenreStatus() {
    var count = draftGenres.length;
    var name = focused && hasClass(focused, 'genre-tile') ? focused.querySelector('.genre-name') : null;
    document.getElementById('genre-count').textContent = count === genreSelectionLimit ? count + ' ausgewählt · Maximum' :
      (count ? count + ' ausgewählt' : 'Alle Genres');
    document.getElementById('genre-status').textContent = genreRequest ? 'Genres werden geladen …' :
      (genreError ? 'Genres konnten nicht geladen werden.' : (genreTotal === 0 ? 'Keine Genres verfügbar.' : ''));
    document.getElementById('genre-focused-name').textContent = name && name.scrollHeight > name.clientHeight ? name.textContent : '';
    document.getElementById('genre-retry').style.display = genreError ? 'block' : 'none';
  }

  function focusGenre(button) {
    var list = document.getElementById('genre-results');
    if (!button) { return; }
    focusElement(button);
    if (button.offsetTop < list.scrollTop + 4) { list.scrollTop = Math.max(0, button.offsetTop - 4); }
    else if (button.offsetTop + button.offsetHeight + 4 > list.scrollTop + list.clientHeight) {
      list.scrollTop = button.offsetTop + button.offsetHeight + 4 - list.clientHeight;
    }
    maybeLoadMoreGenres();
  }

  function maybeLoadMoreGenres() {
    var list = document.getElementById('genre-results');
    if (modal === 'genre-modal' && list.scrollTop + list.clientHeight + 180 >= list.scrollHeight && !genreError && genreItems.length < genreTotal) { loadGenres(genreItems.length); }
  }
  function genreLabel() {
    var i;
    if (!selectedGenres.length) { return 'Alle Genres'; }
    if (selectedGenres.length === 1) { for (i = 0; i < genreItems.length; i += 1) { if (genreItems[i].id === selectedGenres[0]) { return genreItems[i].name; } } }
    return selectedGenres.length + ' Genres';
  }
  function openGenreFilter() {
    var list = document.getElementById('genre-results'), first, selected;
    if (!isConnected() || modal) { return; }
    draftGenres = selectedGenres.slice(); modal = 'genre-modal'; document.getElementById('genre-modal').style.display = 'block';
    renderGenreOptions(0); renderGenreStatus();
    selected = list.querySelector('[aria-pressed="true"]');
    first = selected || list.firstChild;
    genreFocusIndex = Math.max(0, indexOfNode(list.children, first)); genreColumn = genreFocusIndex % 3;
    list.scrollTop = 0;
    if (first) { focusGenre(first); }
    else { focusElement(document.getElementById(genreError ? 'genre-retry' : 'genre-close')); }
  }
  function closeGenreFilter() {
    document.getElementById('genre-modal').style.display = 'none'; if (modal === 'genre-modal') { modal = ''; }
    focusElement(document.getElementById('genre-filter'));
  }
  function refreshFilteredMovies(element) {
    abortMovies(); moviePages = []; movieItems = []; movieStart = 0; movieTotal = 0; movieNeedsRefresh = false;
    renderSection(); focusElement(element); loadMovies(0, false, true);
  }

  function discoverYears() {
    var years = [], first, last, year;
    if (discoverPeriod === 'all') {
      if (discoverSort !== 'oldest' && discoverSort !== 'newest') { return years; }
      // Jellyfin sorts films with missing years first in ascending order.
      first = 1880; last = 2099;
    } else {
      first = discoverPeriod === 'classic' ? 1880 : Number(discoverPeriod);
      last = discoverPeriod === 'classic' ? 1969 : first + 9;
    }
    for (year = first; year <= last; year += 1) { years.push(year); }
    return years;
  }

  function discoverChoiceLabel(id, value) {
    var options = discoverChoices[id], i;
    for (i = 0; i < options.length; i += 1) { if (options[i][0] === value) { return options[i][1]; } }
    return options[0][1];
  }

  function openDiscoverOptions(trigger, selected) {
    var options = discoverChoices[trigger.id], list = document.getElementById('discover-options-list');
    var i, button, current, isSelected;
    if (page !== 'filme' || modal || !isConnected()) { return; }
    discoverOptionsTrigger = trigger;
    document.getElementById('discover-options-title').textContent = trigger.getAttribute('data-caption');
    while (list.firstChild) { list.removeChild(list.firstChild); }
    for (i = 0; i < options.length; i += 1) {
      button = document.createElement('button');
      isSelected = options[i][0] === selected;
      button.type = 'button'; button.className = 'discover-option';
      button.setAttribute('data-zone', 'discover-options'); button.setAttribute('data-action', 'discover-option');
      button.setAttribute('data-value', options[i][0]); button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      button.textContent = options[i][1]; list.appendChild(button);
      if (isSelected) { current = button; }
    }
    modal = 'discover-options'; document.getElementById(modal).style.display = 'block';
    focusElement(current || list.firstChild);
  }

  function closeDiscoverOptions() {
    document.getElementById('discover-options').style.display = 'none'; modal = '';
    focusElement(discoverOptionsTrigger); discoverOptionsTrigger = null;
  }

  function resetDiscoverOptions() { discoverSort = 'title'; discoverStatus = 'all'; discoverPeriod = 'all'; }

  function openCollection(id) {
    var i;
    for (i = 0; i < movieItems.length; i += 1) {
      if (movieItems[i].id === id) {
        collectionOrigin = { id: id, items: movieItems, pages: moviePages, start: movieStart, total: movieTotal };
        collectionId = id; collectionName = movieItems[i].title; collectionActorId = ''; collectionActorName = '';
        abortMovies(); movieItems = []; moviePages = []; movieStart = 0; movieTotal = 0; movieNeedsRefresh = false;
        renderSection(); focusElement(currentNav()); collectionFocusPending = true; loadMovies(0, false, true); return;
      }
    }
  }

  function backToCollections() {
    var origin = collectionOrigin;
    var cards, i;
    abortMovies(); collectionId = ''; collectionName = ''; collectionActorId = ''; collectionActorName = ''; selectedGenres = []; collectionOrigin = null; collectionFocusPending = false;
    if (!origin) { setPage('sammlungen'); return; }
    movieItems = origin.items; moviePages = origin.pages; movieStart = origin.start; movieTotal = origin.total; movieNeedsRefresh = false;
    renderSection(); cards = activeCards();
    for (i = 0; i < cards.length; i += 1) {
      if (cards[i].getAttribute('data-movie-id') === origin.id) { focusElement(cards[i]); return; }
    }
    focusElement(currentNav());
  }

  function resetCollectionNext() {
    if (collectionNextRequest) { collectionNextRequest.abort(); collectionNextRequest = null; }
    collectionNextFor = '';
    showCollectionNext(null);
  }

  function showCollectionNext(movie) {
    var button = document.getElementById('collection-next');
    collectionNext = movie;
    button.style.display = movie ? 'inline-block' : 'none';
    if (movie) {
      button.textContent = 'Nächster ungesehener Film · ' + movie.title;
      button.setAttribute('data-movie-id', movie.id);
    } else { button.removeAttribute('data-movie-id'); }
  }

  function updateCollectionNext(force) {
    var id = page === 'sammlungen' && isConnected() ? collectionId : '';
    var header = document.getElementById('collection-heading');
    var button = document.getElementById('collection-next');
    header.style.display = id ? 'block' : 'none';
    if (!id) { resetCollectionNext(); return; }
    document.getElementById('collection-heading-title').textContent = collectionName;
    if (!force && collectionNextFor === id) { return; }
    if (collectionNextFor !== id) { resetCollectionNext(); }
    if (collectionNextRequest) { collectionNextRequest.abort(); }
    collectionNextFor = id;
    var client = jellyfin;
    var pending = client.filterMovies(0, 1, function (error, result) {
      if (collectionNextRequest !== pending || page !== 'sammlungen' || collectionId !== id || jellyfin !== client) { return; }
      collectionNextRequest = null;
      if (error && error.type === 'unauthorized') { sessionExpired(); return; }
      if (error) { collectionNextFor = ''; return; }
      showCollectionNext(result.items[0] || null);
      if (!collectionNext && !modal && focused === button) { focusElement(activeCards()[0] || currentNav()); }
    }, { parentId: id, filter: 'unplayed' });
    collectionNextRequest = pending;
  }

  function visibleCollectionNext() {
    var button = document.getElementById('collection-next');
    return page === 'sammlungen' && collectionId && isDisplayed(button) ? button : null;
  }

  function showFocusedFilterValue() {
    var value = page === 'filme' && !modal && focused && focused.querySelector('.filter-value');
    var text = value && value.scrollWidth > value.clientWidth ? value.textContent : '';
    var readout = document.getElementById('focused-filter-value');
    if (readout.textContent !== text) { readout.textContent = text; }
  }

  function renderFilterValue(id, value, label, active) {
    var button = document.getElementById(id);
    if (page === 'filme') {
      var valueText = button.querySelector('.filter-value');
      if (!valueText) {
        valueText = document.createElement('span');
        valueText.className = 'filter-value';
        button.textContent = '';
        button.appendChild(valueText);
      }
      valueText.textContent = value;
      button.setAttribute('aria-label', label + ': ' + value);
    } else {
      button.textContent = value;
      button.removeAttribute('aria-label');
    }
    if (page === 'filme' && active) { addClass(button, 'has-value'); }
    else { removeClass(button, 'has-value'); }
  }

  function renderGenreFilter() {
    var button = document.getElementById('genre-filter');
    button.style.display = isConnected() && (page === 'filme' || (page === 'sammlungen' && collectionId)) ? 'inline-block' : 'none';
    renderFilterValue('genre-filter', genreLabel(), 'Genre', selectedGenres.length);
  }

  function renderSection() {
    var data = pages[page];
    var indexes = sectionIndexes();
    var empty = document.getElementById('empty-state');
    document.getElementById('movie-retry').style.display = 'none';
    document.getElementById('watchlist-browse').style.display = 'none';
    var discover = page === 'filme';
    var searching = page === 'suche' && !searchActorId && !seriesContext;
    var filters = document.getElementById('library-filters');
    filters.style.display = 'block';
    filters.className = 'library-filters' + (discover ? ' is-discovery' : (page === 'merkliste' ? ' is-watchlist-filters' : (page === 'sammlungen' && collectionId ? ' is-collection-filters' : '')));
    document.getElementById('discover-search').style.display = discover ? 'inline-block' : 'none';
    document.getElementById('discover-heading').style.display = discover || searching ? 'block' : 'none';
    document.getElementById('discover-heading').textContent = searching ? 'Suche' : 'Filme';
    document.getElementById('page-title').textContent = page === 'sammlungen' && collectionId ? collectionName : data.title;
    document.getElementById('actor-back').style.display = page === 'suche' && (searchActorId || seriesContext) ? 'inline-block' : 'none';
    document.getElementById('actor-back').setAttribute('aria-label', seriesContext && seriesContext.seasonId ? 'Zurück zu Staffeln' :
      (searchActorId && actorOrigin && actorOrigin.movieId ? 'Zurück zum Film' :
        (searchActorId && actorOrigin && actorOrigin.homeTip ? 'Zurück zu Start' : 'Zurück zur Suche')));
    document.getElementById('page-description').textContent = page === 'filme' ? '' : data.description;
    document.getElementById('section-title').textContent = page === 'filme' ? '' : data.heading;
    sectionView.className = isConnected() && isMoviePage() ? 'section-view is-movies' + (page === 'merkliste' || page === 'filme' || (page === 'sammlungen' && collectionId) ? ' has-filter' : '') : (page === 'filme' ? 'section-view is-discover' : 'section-view');
    if (page === 'merkliste') { sectionView.className += ' is-watchlist'; }
    if (page === 'sammlungen') { sectionView.className += collectionId ? ' is-collection-page' : ' is-collections'; }
    if (discover && isConnected()) { sectionView.className += ' is-discovery-browse'; }
    if (page === 'klassiker') { sectionView.className += ' is-classics'; }
    document.getElementById('classics-heading').style.display = page === 'klassiker' ? 'block' : 'none';
    if (searching) { sectionView.className += ' is-discovery-search'; }
    if (searching && isConnected() && searchMode === 'movies') {
      sectionView.className += ' has-search-actors';
      document.getElementById('section-title').textContent = searchInput.value ? 'Filme' : '';
    }
    document.getElementById('search-actors-section').style.display = 'none';
    updateCollectionNext(false);
    var personPage = page === 'suche' && !!searchActorId;
    document.getElementById('person-filmography').querySelector('h2').textContent = personPage && searchPersonRole === 'Director' ? 'Filme unter dieser Regie' : 'In deiner Mediathek';
    document.getElementById('person-hero').style.display = personPage ? 'block' : 'none';
    document.getElementById('person-filmography').hidden = !personPage;
    if (personPage) { sectionView.className += ' is-person-page'; }
    document.getElementById('favorites-filter').style.display = isConnected() && (page === 'merkliste' || page === 'filme') ? 'inline-block' : 'none';
    renderFilterValue('favorites-filter', discover ? discoverChoiceLabel('favorites-filter', discoverStatus) : (favoriteFilter === 'unplayed' ? 'Ungesehen' : (favoriteFilter === 'played' ? 'Gesehen' : 'Alle Filme')), 'Status', discover ? discoverStatus !== 'all' : favoriteFilter !== 'all');
    renderGenreFilter();
    document.getElementById('sort-filter').style.display = isConnected() && page === 'filme' ? 'inline-block' : 'none';
    renderFilterValue('sort-filter', discoverChoiceLabel('sort-filter', discoverSort), 'Sortierung', discoverSort !== 'title');
    document.getElementById('period-filter').style.display = isConnected() && discover ? 'inline-block' : 'none';
    renderFilterValue('period-filter', discoverChoiceLabel('period-filter', discoverPeriod), 'Zeitraum', discoverPeriod !== 'all');
    document.getElementById('collection-actor-filter').style.display = isConnected() && (page === 'filme' || (page === 'sammlungen' && collectionId)) ? 'inline-block' : 'none';
    renderFilterValue('collection-actor-filter', (discover ? '' : 'Schauspieler: ') + (collectionActorName || 'Alle'), 'Schauspieler', collectionActorId);
    document.getElementById('filter-reset').style.display = isConnected() && (discover || (page === 'sammlungen' && collectionId)) && (selectedGenres.length || collectionActorId || (discover && (discoverStatus !== 'all' || discoverSort !== 'title' || discoverPeriod !== 'all'))) ? 'inline-block' : 'none';
    showFocusedFilterValue();
    document.getElementById('search-wrap').style.display = searching ? 'block' : 'none';
    document.getElementById('search-mode').style.display = isConnected() && searching ? 'inline-block' : 'none';
    document.getElementById('series-search').style.display = seriesEnabled() && isConnected() && searching ? 'inline-block' : 'none';
    document.getElementById('search-mode').textContent = searchMode === 'people' ? 'Schauspieler' : 'Alle';
    document.getElementById('search-mode').setAttribute('aria-label', searchMode === 'people' ? 'Suchbereich Schauspieler' : 'Suchbereich Filme und Schauspieler');
    document.getElementById('series-search').setAttribute('aria-pressed', searchMode === 'series' ? 'true' : 'false');
    document.getElementById('people-section').style.display = page === 'filme' ? 'block' : 'none';
    if (isConnected()) {
      document.getElementById('people-section').style.display = 'none';
      if (page === 'suche' && seriesContext) {
        document.getElementById('section-cards').className = 'cards';
        document.getElementById('section-title').textContent = seriesContext.seasonId ? seriesContext.seasonName : seriesContext.seriesName;
        document.getElementById('section-cards').setAttribute('aria-label', seriesContext.seasonId ? 'Episoden' : 'Staffeln');
        return;
      }
      if (isMoviePage()) {
        document.getElementById('section-cards').setAttribute('aria-label', 'Filme');
        renderMovies();
        empty.style.display = movieNeedsRefresh || !movieItems.length ? 'block' : 'none';
        empty.textContent = movieNeedsRefresh ? 'Die Filmliste hat sich geändert. Filme erneut öffnen.' : 'Keine Filme gefunden.';
      } else if (page === 'suche') {
        document.getElementById('section-cards').className = 'cards';
        searchInput.placeholder = searchMode === 'people' ? 'Schauspieler suchen' : (searchMode === 'series' ? 'Serien suchen' : 'Filme oder Schauspieler suchen');
        searchInput.setAttribute('aria-label', searchInput.placeholder);
        searchPeople();
      } else {
        document.getElementById('section-cards').className = 'cards';
        renderCards(document.getElementById('section-cards'), []);
        empty.style.display = 'block'; empty.textContent = 'Dieser Bereich ist noch nicht verfügbar.';
      }
      return;
    }
    if (searching) { searchInput.placeholder = 'Beispieltitel suchen'; searchInput.setAttribute('aria-label', searchInput.placeholder); }
    document.getElementById('section-cards').className = 'cards';
    document.getElementById('section-cards').setAttribute('aria-label', 'Beispieltitel');
    renderCards(document.getElementById('section-cards'), indexes);
    if (page === 'filme') { renderCards(document.getElementById('people-cards'), [6, 7], 'people'); }
    empty.style.display = indexes.length ? 'none' : 'block';
    empty.textContent = page === 'merkliste' ? 'Noch keine Beispieltitel gemerkt.' : 'Keine Beispieltitel gefunden.';
  }

  function abortHome() {
    var i;
    homeRevision += 1;
    for (i = 0; i < homeRails.length; i += 1) {
      if (homeRails[i].request) { homeRails[i].request.abort(); homeRails[i].request = null; }
    }
  }

  function loadGenres(start) {
    var revision = genreRevision;
    if (genreRequest || !jellyfin || typeof jellyfin.genres !== 'function') { return; }
    genreRequest = jellyfin.genres(start, genrePageSize, function (error, result) {
      var seen = {}, i, retry = document.getElementById('genre-retry'), list = document.getElementById('genre-results');
      if (revision !== genreRevision || (page !== 'filme' && page !== 'sammlungen')) { return; }
      genreRequest = null;
      if (error && error.type === 'unauthorized') { sessionExpired(); return; }
      genreError = !!(error || !result || result.total < start + result.items.length || (!result.items.length && result.total > start));
      if (!genreError) {
        for (i = 0; i < genreItems.length; i += 1) { seen['g:' + genreItems[i].id] = true; }
        for (i = 0; i < result.items.length; i += 1) {
          if (seen['g:' + result.items[i].id]) { genreError = true; break; }
          seen['g:' + result.items[i].id] = true;
        }
      }
      if (!genreError) {
        genreItems = genreItems.concat(result.items); genreTotal = result.total;
        renderGenreFilter();
      }
      if (modal === 'genre-modal') {
        if (!genreError) { renderGenreOptions(start); }
        renderGenreStatus();
        if (!genreError && focused === retry) {
          if (list.firstChild) { focusGenre(list.children[genreFocusIndex] || list.firstChild); }
          else { focusElement(document.getElementById('genre-close')); }
        }
      }
    });
    if (modal === 'genre-modal') { renderGenreStatus(); }
  }

  function homeCards(rail) {
    return document.getElementById('home-' + rail.id).querySelectorAll('[data-zone="home-' + rail.id + '"]');
  }

  function setHomeRecentExpanded(expanded) {
    var section = document.getElementById('home-recent-section');
    if (hasClass(section, 'is-expanded') === expanded) { return; }
    if (expanded) { addClass(section, 'is-expanded'); }
    else { removeClass(section, 'is-expanded'); }
    document.getElementById('home-recent').hidden = !expanded;
    document.getElementById('home-recent-toggle').setAttribute('aria-expanded', expanded ? 'true' : 'false');
    if (expanded) { loadHomePosters(document.getElementById('home-recent')); }
  }

  function loadHomePosters(container) {
    var images = container.querySelectorAll('[data-poster-src]');
    var i;
    for (i = 0; i < images.length; i += 1) {
      images[i].src = images[i].getAttribute('data-poster-src');
      images[i].removeAttribute('data-poster-src');
    }
  }

  function homeScrollOffset(library, element) {
    var rail = document.getElementById(element.getAttribute('data-zone') || '');
    if (!rail || !library.contains(rail) || !rail.contains(element)) { return 0; }
    var first = firstHomeMovie();
    var section = rail.id === 'home-shortcuts' ? rail : rail.parentNode;
    var top = section.offsetTop;
    var bottom = top + section.offsetHeight;
    if ((rail.id === 'home-shortcuts' || (first && rail.contains(first))) && bottom <= library.clientHeight) { return 0; }
    return Math.min(top, Math.max(library.scrollTop, bottom - library.clientHeight));
  }

  function latestCardTitle(item) {
    var title = item.title;
    var release = /[ ._-]+(?:480p|720p|1080[pi]|2160p|[xh][ ._-]?26[45]|hevc|web[ ._-]?(?:dl|rip)|blu[ ._-]?ray|bdrip)(?:[ ._-]+(?:480p|720p|1080[pi]|2160p|[xh][ ._-]?26[45]|hevc|web|dl|web[ ._-]?(?:dl|rip)|blu[ ._-]?ray|bdrip|aac|ac3|dts|remux|german|english|multi|dual))*(?:-[a-z][a-z0-9]{1,15})?$/i.exec(title);
    if (!release) { return title; }
    var shortTitle = title.substring(0, release.index).replace(/(?:[ ._-]+(?:german|english|dl|dual|multi|aac|ac3|dts))+$/i, '');
    if (item.year) { shortTitle = shortTitle.replace(new RegExp('[ ._-]+' + item.year + '$'), ''); }
    return shortTitle || title;
  }

  function renderHomeRail(rail) {
    var container = document.getElementById('home-' + rail.id);
    var i, item, card, poster, image, title;
    removeClass(container, 'has-horizontal-position');
    while (container.firstChild) { container.removeChild(container.firstChild); }
    for (i = 0; i < rail.items.length; i += 1) {
      item = rail.items[i]; card = document.createElement('button'); card.type = 'button'; card.className = 'media-card';
      card.setAttribute('data-zone', 'home-' + rail.id); card.setAttribute('data-action', 'movie-detail'); card.setAttribute('data-movie-id', item.id); card.setAttribute('aria-label', item.title);
      poster = document.createElement('span'); poster.className = 'poster';
      if (item.imageUrl) {
        image = document.createElement('img'); image.alt = '';
        image.onerror = function () { if (this.parentNode) { this.parentNode.removeChild(this); } };
        if (rail.id === 'recent' && container.hidden) { image.setAttribute('data-poster-src', item.imageUrl); }
        else { image.src = item.imageUrl; }
        poster.appendChild(image);
      }
      title = document.createElement('span'); title.className = 'card-title'; title.textContent = rail.id === 'latest' ? latestCardTitle(item) : item.title;
      card.appendChild(poster); card.appendChild(title);
      appendCardMetadata(card, item, true);
      container.appendChild(card);
    }
    container.parentNode.querySelector('.rail-count').textContent = rail.total ? (rail.total === 1 ? '1 Film' : rail.total + ' Filme') : '';
    if (rail.items.length && rail.total > rail.items.length) {
      appendListPosition(container, 'horizontal', rail.start, rail.items.length, rail.total);
    }
  }

  function appendRailEdge(container, direction, label) {
    var edge = document.createElement('span');
    edge.className = 'rail-edge ' + direction;
    edge.setAttribute('aria-hidden', 'true');
    if (label) {
      var count = document.createElement('span');
      count.textContent = label;
      edge.appendChild(count);
    }
    container.appendChild(edge);
  }

  function loadHomeRail(rail, start, focusIndex, done) {
    var revision = homeRevision;
    var focusBefore = focused;
    var status = document.getElementById('home-' + rail.id + '-status');
    var paging = rail.items.length && start !== rail.start;
    var shortcutNote = rail.id === 'latest' ? document.getElementById('home-shortcut-latest-note') : null;
    if (rail.request || !jellyfin || typeof jellyfin[rail.method] !== 'function') { return; }
    status.textContent = paging ? 'Filmreihe wird geladen …' : (rail.items.length ? '' : 'Filme werden geladen …');
    if (shortcutNote && !rail.items.length) { shortcutNote.textContent = 'Wird geladen …'; }
    rail.request = jellyfin[rail.method](start, 5, function (error, result) {
      if (revision !== homeRevision) { return; }
      rail.request = null;
      if (error && error.type === 'unauthorized') { sessionExpired(); return; }
      if (error || !result || !result.items || typeof result.total !== 'number') {
        status.textContent = paging ? 'Filmreihe nicht geladen. Erneut ' + (start > rail.start ? '→' : '←') + ' drücken.' : 'Filme konnten nicht geladen werden.';
        if (shortcutNote && !rail.items.length) { shortcutNote.textContent = 'Erneut versuchen'; }
        if (done) { done(); }
        return;
      }
      var liveCards = homeCards(rail);
      if (modal && indexOfNode(liveCards, returnFocus) >= 0) {
        homeDirty = true;
        status.textContent = '';
        if (done) { done(); }
        return;
      }
      var liveIndex = indexOfNode(liveCards, focused);
      var liveId = liveIndex >= 0 ? focused.getAttribute('data-movie-id') : null;
      var liveElement = focused;
      rail.start = start; rail.total = result.total; rail.items = result.items; rail.loaded = true;
      rail.loadedAt = new Date().getTime();
      renderHomeRail(rail);
      if (rail.id === 'resume') { document.getElementById('home-resume').parentNode.style.display = result.total === 0 ? 'none' : ''; }
      if (rail.id === 'recent') { document.getElementById('home-recent').parentNode.style.display = result.total === 0 ? 'none' : ''; }
      updateHomeCollection();
      status.textContent = rail.items.length ? '' : (rail.id === 'resume' ? 'Keine begonnenen Filme.' : (rail.id === 'latest' ? 'Keine Filme gefunden.' : 'Noch keine Filme gesehen.'));
      if (shortcutNote) { shortcutNote.textContent = rail.items.length ? '' : 'Keine Filme gefunden'; }
      if (liveId && focused === liveElement && !modal && page === 'start' && !(typeof focusIndex === 'number' && liveElement === focusBefore)) {
        var liveNew = homeCards(rail);
        var n;
        for (n = 0; n < liveNew.length; n += 1) { if (liveNew[n].getAttribute('data-movie-id') === liveId) { focusElement(liveNew[n]); break; } }
        if (n === liveNew.length) { focusElement(liveNew[Math.min(liveIndex, liveNew.length - 1)] || firstHomeCard()); }
      }
      if (homeRefreshFocus && homeRefreshFocus.rail === rail.id) {
        var focusSnapshot = homeRefreshFocus;
        var freshCards = homeCards(rail);
        var k;
        homeRefreshFocus = null;
        if (focused === focusSnapshot.element && !modal && page === 'start') {
          for (k = 0; k < freshCards.length; k += 1) { if (freshCards[k].getAttribute('data-movie-id') === focusSnapshot.id) { focusElement(freshCards[k]); break; } }
          if (k === freshCards.length) { focusElement(freshCards[Math.min(focusSnapshot.index, freshCards.length - 1)] || firstHomeCard()); }
        }
      }
      if (typeof focusIndex === 'number' && focused === focusBefore && !modal && page === 'start') {
        var cards = homeCards(rail);
        if (shortcutNote && cards.length) { document.getElementById('home-latest-section').style.display = ''; }
        focusElement(cards[Math.min(focusIndex, cards.length - 1)] || (shortcutNote ? document.getElementById('home-shortcut-latest') : currentNav()));
      }
      if (done) { done(); }
      if (homeRestore && homeRestore.homeRail === 'home-' + rail.id && page === 'start' && !modal) {
        var restore = homeRestore;
        var restoreCards = homeCards(rail);
        var j;
        homeRestore = null;
        for (j = 0; j < restoreCards.length; j += 1) { if (restoreCards[j].getAttribute('data-movie-id') === restore.movieId) { focusElement(restoreCards[j]); restoreFilmCredit(restore); return; } }
        focusElement(currentNav());
      }
    });
  }

  var bannerChoice = null;
  var bannerMemory = {};

  function freshHomeRail(rail) {
    var age = new Date().getTime() - rail.loadedAt;
    return rail.loaded && age >= 0 && age < homeCacheLifetime;
  }

  function loadHome(keepGreeting, force) {
    var resume = homeRails[0], latest = homeRails[1], recent = homeRails[2];
    var restoreRail = homeRestore && homeRestore.homeRail;
    var refresh = force || homeDirty;
    abortHome();
    homeRefreshFocus = null;
    homeDirty = false;
    document.getElementById('home-resume').parentNode.style.display = !resume.loaded || resume.total ? '' : 'none';
    setHomeRecentExpanded(restoreRail === 'home-recent');
    document.getElementById('home-recent').parentNode.style.display = recent.total ? '' : 'none';
    document.getElementById('home-latest-section').style.display = restoreRail === 'home-latest' ? '' : 'none';
    if (!keepGreeting) { bannerChoice = selectBanner(homeRails[1].start === 0 ? homeRails[1].items[0] : null); }
    updateHomeGreeting();
    updateHomeCollection();
    function loadRecent() {
      if (refresh || restoreRail === 'home-recent' || !freshHomeRail(recent)) { loadHomeRail(recent, recent.start); }
    }
    if (refresh || restoreRail === 'home-resume' || !freshHomeRail(resume)) { loadHomeRail(resume, resume.start, null, loadRecent); }
    else { loadRecent(); }
    if (restoreRail === 'home-latest') { loadHomeRail(latest, latest.start); }
  }

  function collectionHistoryKey() {
    var session = jellyfin && jellyfin.exportSession ? jellyfin.exportSession() : null;
    return session && session.userId ? 'smairys.collection.' + encodeURIComponent(serverInput.value.replace(/\/+$/, '')) + '.' + encodeURIComponent(session.userId) : '';
  }
  function rememberPlayedCollection(movieId) {
    var key = collectionHistoryKey();
    if (!key || page !== 'sammlungen' || !collectionId || !collectionName || !movieId) { return; }
    try { window.localStorage.setItem(key, JSON.stringify({ version: 2, id: collectionId, name: collectionName, movieId: movieId, time: new Date().getTime() })); } catch (ignore) {}
  }
  function updateHomeCollection() {
    var key = collectionHistoryKey(), entry, i, j, matches = false, now = new Date().getTime(), button = document.getElementById('home-collection');
    var dismiss = document.getElementById('home-collection-dismiss');
    if (!key || page !== 'start') { return; }
    try { entry = JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (ignore) { entry = null; }
    if (entry && entry.version === 2 && typeof entry.id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(entry.id) && typeof entry.name === 'string' && entry.name.length > 0 && entry.name.length <= 300 && typeof entry.movieId === 'string' && typeof entry.time === 'number' && now >= entry.time && now - entry.time < 7 * 86400000) {
      for (i = 0; i < homeRails.length; i += 2) { if (homeRails[i].loaded) { for (j = 0; j < homeRails[i].items.length; j += 1) { if (homeRails[i].items[j].id === entry.movieId) { matches = true; } } } }
    }
    suggestedCollection = matches ? entry : null;
    button.textContent = matches ? 'Sammlung: ' + entry.name : '';
    button.style.display = matches ? 'inline-block' : 'none';
    dismiss.style.display = button.style.display;
    if (!matches && (focused === button || focused === dismiss)) { focusElement(firstHomeCard()); }
  }
  function dismissHomeCollection() {
    if (!suggestedCollection || page !== 'start') { return; }
    try { window.localStorage.removeItem(collectionHistoryKey()); } catch (ignore) { return; }
    updateHomeCollection();
  }
  function openSuggestedCollection() {
    var entry = suggestedCollection;
    if (!entry || !isConnected()) { return; }
    setPage('sammlungen'); abortMovies(); collectionId = entry.id; collectionName = entry.name; collectionOrigin = null;
    collectionActorId = ''; collectionActorName = ''; selectedGenres = []; movieItems = []; moviePages = []; movieStart = 0; movieTotal = 0; movieNeedsRefresh = false;
    renderSection(); focusElement(currentNav()); collectionFocusPending = true; loadMovies(0, false, true);
  }

  function selectBanner(latest) {
    var profileKey = collectionHistoryKey();
    if (!profileKey) { return null; }
    var key = 'banner.' + profileKey, state = bannerMemory[key], now = new Date();
    var hour = now.getHours(), day = now.getDay(), weekend = day === 0 || day === 6;
    var period = hour < 5 || hour >= 23 ? 'night' : hour < 11 ? 'morning' : hour < 17 ? 'day' : 'evening';
    if (!state) {
      try { state = JSON.parse(window.localStorage.getItem(key) || 'null'); } catch (ignore) {}
      if (!state || !Array.isArray(state.seen)) { state = { seen: [], latest: '' }; }
      bannerMemory[key] = state;
    }
    var event = latest && state.latest && state.latest !== latest.id ? 'new-film' : '';
    if (latest) { state.latest = latest.id; }
    var values = { filmtitel: latest ? latest.title : '' };
    function fill(text) {
      var missing = false;
      var result = text.replace(/\{([a-z]+)\}/g, function (placeholder, name) {
        if (!Object.prototype.hasOwnProperty.call(values, name) || !values[name]) { missing = true; return ''; }
        return values[name];
      });
      return missing ? '' : result;
    }
    var best = null, priority = -1, age = Infinity, i, entry, position, rank, detail, question;
    for (i = 0; i < window.bannerTexts.length; i += 1) {
      entry = window.bannerTexts[i];
      if ((entry.period && entry.period !== period) || (entry.weekend && !weekend) || (entry.event && entry.event !== event)) { continue; }
      detail = fill(entry.text);
      question = entry.question ? fill(entry.question) : '';
      if (!detail || (entry.question && !question)) { continue; }
      position = state.seen.indexOf(entry.id);
      rank = entry.event ? 3 : position < 0 ? (entry.period || entry.weekend ? 2 : 1) : 0;
      if (rank > priority || (rank === priority && position < age)) {
        best = { id: entry.id, detail: detail, question: question };
        priority = rank;
        age = position;
      }
    }
    if (best) {
      position = state.seen.indexOf(best.id);
      if (position >= 0) { state.seen.splice(position, 1); }
      state.seen.push(best.id);
    }
    try { window.localStorage.setItem(key, JSON.stringify(state)); } catch (ignoreWrite) {}
    return best;
  }

  function updateHomeGreeting() {
    var name = document.getElementById('auth-user').value.replace(/^\s+|\s+$/g, '').substring(0, 32);
    var hour = new Date().getHours();
    var headline = hour < 5 || hour >= 23 ? 'Noch wach' : hour < 11 ? 'Guten Morgen' : hour < 17 ? 'Hallo' : 'Guten Abend';
    var detail = bannerChoice ? bannerChoice.detail : 'Deine Filmwelt wartet auf dich.';
    document.getElementById('home-greeting').textContent = bannerChoice && bannerChoice.question ? bannerChoice.question : headline + (name ? ', ' + name : '') + (headline === 'Noch wach' ? '?' : '.');
    document.getElementById('home-greeting-detail').textContent = detail;
    document.getElementById('profile-button-name').textContent = name || 'Profil';
    document.getElementById('brand-avatar').textContent = name ? name.charAt(0).toUpperCase() : 'S';
  }

  function firstHomeMovie() { return homeCards(homeRails[0])[0] || homeCards(homeRails[1])[0] || homeCards(homeRails[2])[0]; }

  function firstHomeCard() { return homeCards(homeRails[0])[0] || document.getElementById('home-shortcut-latest'); }

  function closeClassics() {
    setPage('start');
    focusElement(document.getElementById('home-shortcut-classics'));
  }

  function refreshHome() {
    var i, zone, cards;
    if (page !== 'start' || modal || !isConnected()) { return; }
    homeDirty = false; abortHome(); homeRefreshFocus = null;
    zone = focused && focused.getAttribute('data-zone');
    for (i = 0; i < homeRails.length; i += 1) {
      if (zone === 'home-' + homeRails[i].id) { cards = homeCards(homeRails[i]); homeRefreshFocus = { rail: homeRails[i].id, element: focused, id: focused.getAttribute('data-movie-id'), index: Math.max(0, indexOfNode(cards, focused)) }; }
      if (homeRails[i].id !== 'latest' || isDisplayed(document.getElementById('home-latest-section'))) { loadHomeRail(homeRails[i], homeRails[i].start); }
    }
  }

  function openDiscoverSearch() {
    discoverSearchOrigin = { genres: selectedGenres.slice(), actorId: collectionActorId, actorName: collectionActorName,
      items: movieItems, pages: moviePages, start: movieStart, total: movieTotal };
    searchMode = 'movies'; peopleStart = 0; peopleTotal = 0;
    setPage('suche');
    focusElement(searchInput);
  }

  function closeDiscoverSearch() {
    setPage('filme', discoverSearchOrigin);
    focusElement(document.getElementById('discover-search'));
  }

  function setPage(nextPage, discoverFilters) {
    var nav = nodesForZone('nav');
    var started = diagnostics ? diagnostics.now() : 0;
    var returningFromClassics = page === 'klassiker';
    var i;
    if (nextPage === page) {
      focusElement(currentNav());
      headerReturnFocus = null;
      if (isConnected() && isMoviePage()) {
        abortMovies(); loadMovies(0, false, true);
        if (collectionId) { updateCollectionNext(true); }
      } else if (isConnected() && page === 'start') { loadHome(false, true); }
      return;
    }
    if (page === 'filme' && isConnected()) {
      filmBrowseFilters = { genres: selectedGenres.slice(), actorId: collectionActorId, actorName: collectionActorName };
      var rememberedCard = focused && focused.getAttribute('data-zone') === 'cards' ? focused : headerReturnFocus;
      filmBrowseSnapshot = movieItems.length && !movieNeedsRefresh && !filmBrowseDirty ?
        { client: jellyfin, items: movieItems, pages: moviePages, start: movieStart, total: movieTotal,
          focusId: rememberedCard && rememberedCard.getAttribute('data-movie-id') } : null;
    }
    if (request) { cancelRequest('Verbindung abgebrochen.'); }
    if (nextPage !== 'suche') { discoverSearchOrigin = null; }
    if (page === 'suche' && searchActorId && nextPage !== 'suche') { actorOrigin = null; }
    abortPeople();
    abortMovies();
    resetCollectionNext();
    abortHome();
    genreRevision += 1;
    if (genreRequest) { genreRequest.abort(); genreRequest = null; }
    searchActorId = ''; searchPersonRole = ''; seriesContext = null; collectionId = ''; collectionName = ''; collectionOrigin = null; collectionFocusPending = false; moviePages = []; movieItems = []; movieStart = 0; movieTotal = 0; movieNeedsRefresh = false;
    document.getElementById('actor-back').style.display = 'none';
    page = nextPage;
    headerReturnFocus = null;
    selectedGenres = []; draftGenres = []; collectionActorId = ''; collectionActorName = '';
    if (page === 'filme') {
      var filters = discoverFilters || filmBrowseFilters;
      if (filters) {
        selectedGenres = filters.genres.slice();
        collectionActorId = filters.actorId;
        collectionActorName = filters.actorName;
      }
      var snapshot = discoverFilters || filmBrowseSnapshot;
      if (snapshot && (!snapshot.client || snapshot.client === jellyfin) && !filmBrowseDirty) {
        movieItems = snapshot.items; moviePages = snapshot.pages.slice();
        movieStart = snapshot.start; movieTotal = snapshot.total;
      }
    }
    if ((page === 'filme' || page === 'sammlungen') && isConnected() && genreTotal === null && !genreError) { loadGenres(0); }
    searchInput.value = '';
    for (i = 0; i < nav.length; i += 1) {
      removeClass(nav[i], 'is-active');
      nav[i].removeAttribute('aria-current');
      if (nav[i].getAttribute('data-page') === navigationPage()) {
        addClass(nav[i], 'is-active');
        nav[i].setAttribute('aria-current', 'page');
      }
    }
    homeView.style.display = page === 'start' ? 'block' : 'none';
    if (page === 'start') {
      document.getElementById('library-filters').style.display = 'none';
      document.getElementById('discover-heading').style.display = 'none';
    }
    sectionView.style.display = page === 'start' ? 'none' : 'block';
    if (page === 'start' && isConnected()) { loadHome(returningFromClassics); }
    if (page !== 'start') {
      renderSection();
      if (isConnected() && isMoviePage() && (page !== 'merkliste' || typeof jellyfin.favorites === 'function')) {
        if (movieNeedsRefresh) { loadMovies(0, false, true); }
        else if (!movieItems.length || !cachedMoviePage(movieStart)) {
          var warmFilms = page === 'filme' && movieItems.length > 0;
          loadMovies(movieItems.length ? movieStart : 0, false, warmFilms, null, warmFilms);
        }
      }
    }
    animatePage(page === 'start' ? homeView : sectionView);
    focusElement(currentNav());
    headerReturnFocus = snapshot && snapshot.focusId && movieItems.length ? cardWithMovie(activeCards(), snapshot.focusId) : null;
    if (diagnostics) { diagnostics.record('page-dom', diagnostics.now() - started, activeCards().length); }
  }

  function activeCards() {
    var container = page === 'start' ? document.getElementById('home-cards') : document.getElementById('section-cards');
    var nodes = container.querySelectorAll('[data-zone="cards"]');
    var result = [];
    var i;
    for (i = 0; i < nodes.length; i += 1) { if (isDisplayed(nodes[i])) { result.push(nodes[i]); } }
    return result;
  }

  function phoneStatus(message) { document.getElementById('phone-status').textContent = message; }
  function phoneActions(showRetry, showStop) {
    var retry = document.getElementById('phone-retry'), stop = document.getElementById('phone-stop');
    var visible = isDisplayed(document.getElementById('phone-view'));
    retry.style.display = showRetry ? 'inline-block' : 'none';
    stop.style.display = showStop ? 'inline-block' : 'none';
    if (visible && ((showRetry && focused === document.getElementById('phone-done')) || (!showRetry && focused === retry) || (!showStop && focused === stop))) {
      focusElement(showRetry ? retry : document.getElementById('phone-done'));
    }
  }
  function phoneBridgeRetry() { phoneStatus('Verbindung unterbrochen. Smairys Connect versucht es erneut.'); }
  function phoneBridgeLost(error) {
    var image = document.getElementById('phone-qr');
    var wasPaired = Boolean(phoneDeviceName);
    phoneIdentity('');
    if (error && (error.status === 401 || error.status === 403)) {
      phoneStatus((wasPaired ? 'Handy-Verbindung beendet.' : 'QR-Code abgelaufen.') + ' Erstelle einen neuen QR-Code.');
    } else { phoneStatus('Verbindung unterbrochen. Erstelle einen neuen QR-Code.'); }
    image.onerror = null; image.style.display = 'none'; image.removeAttribute('src');
    phoneActions(true, false);
  }
  function phoneIdentity(name) {
    phoneDeviceName = name || '';
    document.getElementById('profile-connect').textContent = phoneDeviceName ? phoneDeviceName + ' verbunden' : 'Smairys Connect nutzen';
    document.getElementById('phone-open').textContent = phoneDeviceName ? phoneDeviceName + ' · Smairys Connect' : 'Smairys Connect nutzen';
  }
  function connectAfterLogin(base, token) {
    var session = jellyfin, bridge, attempts = 0;
    if (!isConnected() || !window.SMAIRYS_PHONE) { return; }
    if (phoneBridge) { phoneBridge.close(); }
    bridge = window.SMAIRYS_PHONE.create({base:base, mediaBase:serverInput.value, client:session, transport:window.SMAIRYS_HTTP, onPlay:playFromPhone,
      onConnected:function (name) { if (bridge === phoneBridge) { phoneIdentity(name || 'Handy'); phoneStatus(phoneDeviceName + ' verbunden.'); phoneActions(false, true); } },
      onRetry:phoneBridgeRetry, onError:function (error) { if (bridge === phoneBridge) { phoneBridgeLost(error); } }});
    phoneBridge = bridge;
    function complete() {
      if (bridge !== phoneBridge || session !== jellyfin || !isConnected()) { window.SMAIRYS_HTTP.request({method:'POST',url:base + '/api/tv/close',headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json'},body:'{}'}, function () {}); return; }
      attempts += 1;
      window.SMAIRYS_HTTP.request({method:'POST', url:base + '/api/tv/login-complete', headers:{Authorization:'Bearer ' + token, 'Content-Type':'application/json'}, body:'{}'}, function (error) {
        if (bridge !== phoneBridge || session !== jellyfin || !isConnected()) { complete(); return; }
        if (error && attempts < 4) { window.setTimeout(complete, 500); return; }
        if (error || !bridge.adopt(token)) { bridge.close(); phoneBridge = null; phoneIdentity(''); window.SMAIRYS_HTTP.request({method:'POST',url:base + '/api/tv/close',headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json'},body:'{}'}, function () {}); }
      });
    }
    complete();
  }
  function showPhoneQr(bridge, image) {
    bridge.qr(function (error, svg) {
      if (bridge !== phoneBridge || phoneDeviceName) { return; }
      function qrFailed() {
        if (bridge !== phoneBridge || phoneDeviceName) { return; }
        image.onerror = null; image.style.display = 'none'; image.removeAttribute('src');
        phoneStatus('QR-Code nicht verfügbar.');
        bridge.close(); phoneActions(true, false);
      }
      if (error) { qrFailed(); return; }
      image.onerror = qrFailed;
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      image.style.display = 'block'; phoneStatus('QR-Code scannen.');
    });
  }
  function playFromPhone(id, callback) {
    var session = jellyfin;
    var bridge = phoneBridge;
    if (!isConnected() || !session || !id || typeof session.movieDetails !== 'function') { callback(false); return; }
    session.movieDetails(id, function (error, detail) {
      if (error || !detail || session !== jellyfin || bridge !== phoneBridge || !bridge || !bridge.isActive() || !isConnected()) { callback(false); return; }
      if (modal === 'player') { stopPlayer(); }
      if (modal === 'reading') { activate(document.getElementById('reading-close')); }
      if (modal === 'detail') { closeDetail(); }
      if (modal === 'connection') { closeConnection(); }
      if (modal) { callback(false); return; }
      phoneMovie = detail; openMovie(id);
      if (modal !== 'detail') { callback(false); return; }
      startPlayer(); callback(modal === 'player');
    });
  }
  function showPhoneConnection() {
    var companionUrl = companionAddress(serverInput.value);
    var image = document.getElementById('phone-qr');
    document.getElementById('profile-main').style.display = 'none';
    document.getElementById('phone-view').style.display = 'block';
    document.getElementById('connection-title').textContent = 'Smairys Connect';
    image.onerror = null; image.style.display = 'none'; image.removeAttribute('src');
    focusElement(document.getElementById('phone-done'));
    phoneActions(false, Boolean(phoneDeviceName));
    if (phoneBridge && phoneBridge.isActive()) { if (phoneDeviceName) { phoneStatus(phoneDeviceName + ' verbunden.'); } else { showPhoneQr(phoneBridge, image); } return; }
    if (!isConnected() || !companionUrl || !window.SMAIRYS_PHONE || !window.SMAIRYS_HTTP) { phoneStatus('Verbindung nicht verfügbar. Prüfe die Serveradresse.'); phoneActions(true, false); return; }
    if (phoneBridge) { phoneBridge.close(); }
    phoneStatus('Wird verbunden …');
    phoneBridge = window.SMAIRYS_PHONE.create({base:companionUrl,mediaBase:serverInput.value,client:jellyfin,transport:window.SMAIRYS_HTTP,onPlay:playFromPhone,
      onConnected:function (name) { phoneIdentity(name || 'Handy'); phoneStatus(phoneDeviceName + ' verbunden.'); image.onerror = null; image.style.display = 'none'; image.removeAttribute('src'); phoneActions(false, true); },
      onRetry:phoneBridgeRetry, onError:phoneBridgeLost});
    var bridge = phoneBridge;
    bridge.pair(function (error) {
      if (bridge !== phoneBridge) { return; }
      if (error) {
        phoneStatus(error.status === 429 ? 'Verbindungsdienst beschäftigt. Versuche es gleich erneut.' : 'Verbindungsdienst nicht erreichbar. Prüfe, ob Smairys Connect auf dem PC läuft.');
        phoneActions(true, false); return;
      }
      showPhoneQr(bridge, image);
    });
  }
  function closePhoneView() {
    if (phoneBridge && !phoneDeviceName) { phoneBridge.close(); phoneBridge = null; }
    document.getElementById('phone-view').style.display = 'none';
    document.getElementById('phone-qr').removeAttribute('src');
    document.getElementById('profile-main').style.display = 'block';
    document.getElementById('connection-title').textContent = 'Wer schaut gerade?';
    focusElement(document.getElementById('phone-open'));
  }

  function openConnection() {
    returnFocus = focused;
    modal = 'connection';
    document.getElementById('connection-modal').style.display = 'block';
    addClass(document.querySelector('.connection-panel'), 'is-opening');
    document.getElementById('profile-main').style.display = 'block';
    document.getElementById('phone-view').style.display = 'none';
    document.getElementById('quick-view').style.display = 'none';
    document.querySelector('.connection-feedback').style.display = 'block';
    document.getElementById('settings-view').style.display = 'none';
    document.getElementById('connection-title').textContent = 'Wer schaut gerade?';
    document.getElementById('profile-name').textContent = document.getElementById('auth-user').value || 'Melde dich bei deiner Mediathek an.';
    renderProfiles();
    var rows = document.getElementById('profile-rows');
    var entry = rows.querySelector('[aria-current]') || rows.firstElementChild;
    if (entry) { focusProfileTile(rows, entry); }
    else { focusElement(document.getElementById(isConnected() ? 'settings-open' : 'auth-open')); }
    refreshProfileNames();
    if (!isConnected()) { restoreSavedSession(); }
  }

  function closeConnection() {
    cancelProfileSwitch();
    if (isDisplayed(document.getElementById('phone-view'))) { closePhoneView(); }
    document.getElementById('phone-qr').removeAttribute('src');
    document.getElementById('phone-view').style.display = 'none';
    cancelRequest('Verbindung abgebrochen.');
    closeAuth();
    removeClass(document.querySelector('.connection-panel'), 'is-opening');
    document.getElementById('connection-modal').style.display = 'none';
    modal = '';
    focusElement(returnFocus || currentNav());
  }

  function closeAuth() {
    authRevision += 1;
    if (quickTimer !== null) { window.clearTimeout(quickTimer); quickTimer = null; }
    if (jellyfin && typeof jellyfin.cancelQuickConnect === 'function') { jellyfin.cancelQuickConnect(); }
    document.getElementById('quick-view').style.display = 'none';
    document.querySelector('.connection-feedback').style.display = 'block';
    if (authRequest) { authRequest.abort(); authRequest = null; if (!isConnected()) { jellyfin = null; } setConnectionStatus('', 'Anmeldung abgebrochen.'); }
    document.getElementById('auth-password').value = '';
    document.getElementById('auth-user').readOnly = false;
    document.getElementById('auth-password').readOnly = false;
    document.getElementById('auth-form').style.display = 'none';
    document.getElementById('profile-main').style.display = 'block';
    document.getElementById('settings-view').style.display = 'none';
    document.getElementById('connection-title').textContent = 'Wer schaut gerade?';
    document.getElementById('connection-actions').style.display = 'block';
    document.getElementById('motion-setting').style.display = 'block';
    document.getElementById('auth-open').style.display = 'inline-block';
    document.getElementById('quick-open').style.display = isConnected() ? 'none' : 'inline-block';
    removeClass(document.querySelector('.connection-panel'), 'is-auth');
  }

  var recommendations = null;
  var recommendationOwner = null;
  var recommendationView = null;
  var recommendationRequest = null;
  var recommendationAutoTimer = null;
  var recommendationQueue = null;
  var recommendationLastInput = Date.now();
  var recommendationError = false;
  var recommendationOnPlayback = null;

  function recNode(name) { return document.getElementById('recommendation-' + name); }
  function recShow(name, show) { recNode(name).style.display = show ? 'inline-block' : 'none'; }
  function recStatus(message, disconnected) {
    if (recommendationView) { recommendationView.disconnected = disconnected === true; }
    recNode('status').textContent = message;
  }

  function syncRecommendations() {
    if (!window.SMAIRYS_RECOMMENDATIONS) { return; }
    if (!recommendations) {
      recommendationQueue = window.SMAIRYS_RECOMMENDATIONS.createOfferQueue();
      recommendations = window.SMAIRYS_RECOMMENDATIONS.create({
        config: (window.SMAIRYS_DEVICE_DEFAULTS || {}).recommendations,
        transport: window.SMAIRYS_HTTP,
        visible: function () { return !document.hidden && !document.webkitHidden; },
        canPoll: function () { return modal === '' || modal === 'recommendation'; },
        onInbox: receiveRecommendationInbox
      });
    }
    if (recommendationOwner !== jellyfin) {
      closeRecommendationView(false);
      if (recommendationAutoTimer !== null) { window.clearTimeout(recommendationAutoTimer); recommendationAutoTimer = null; }
      recommendationOwner = jellyfin;
      recommendationQueue.reset();
      recommendationOnPlayback = null;
    }
    var session = isConnected() && typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null;
    recShow('inbox-open', recommendations.setSession(session, serverInput.value.trim().replace(/\/+$/, '')));
  }

  function closeRecommendationView(restore) {
    var view = recommendationView;
    if (!view) { return; }
    if (recommendationRequest) { recommendationRequest.abort(); recommendationRequest = null; }
    if (view.recheck) { view.recheck.abort(); }
    recommendationView = null;
    recNode('modal').style.display = 'none';
    removeClass(recNode('modal').firstElementChild, 'is-opening');
    recNode('poster').onload = null;
    recNode('poster').removeAttribute('src');
    recNode('choices').textContent = '';
    recNode('sender').textContent = '';
    recNode('title').textContent = '';
    recNode('year').textContent = '';
    recNode('heading').textContent = '';
    recNode('play').removeAttribute('aria-busy');
    if (modal === 'recommendation') { modal = view.originModal; }
    if (restore) { focusElement(view.originFocus && isDisplayed(view.originFocus) ? view.originFocus : currentNav()); }
  }

  function openRecommendationView(mode) {
    var previous = recommendationView;
    var originModal = previous ? previous.originModal : modal;
    var originFocus = previous ? previous.originFocus : focused;
    closeRecommendationView(false);
    recommendationView = { mode: mode, originModal: originModal, originFocus: originFocus };
    modal = 'recommendation';
    recNode('modal').setAttribute('data-mode', mode);
    recNode('modal').style.display = 'block';
    addClass(recNode('modal').firstElementChild, 'is-opening');
    recShow('art', false); recShow('message', false);
    recShow('play', false); recShow('send', false); recShow('retry', false);
    recShow('previous', false); recShow('next', false);
    removeClass(recNode('modal'), 'long-recommendation');
    removeClass(recNode('modal'), 'is-reading-title');
    recShow('read-title', false);
    recStatus('');
    focusElement(recNode('close'));
    return recommendationView;
  }

  function scheduleRecommendationOffer() {
    if (recommendationAutoTimer !== null) { return; }
    recommendationAutoTimer = window.setTimeout(function () {
      recommendationAutoTimer = null;
      if (recommendationError || !recommendations.enabled() || document.hidden || document.webkitHidden) { return; }
      var item = recommendationQueue.get(recommendations.items());
      if (!item) { return; }
      if (modal || loginVisible || updatePanelOpen || introTimer !== null || welcomePending ||
          ['start', 'filme', 'sammlungen', 'merkliste'].indexOf(page) < 0 || Date.now() - recommendationLastInput < 3000) {
        scheduleRecommendationOffer();
        return;
      }
      showRecommendation(item);
    }, 3000);
  }

  function receiveRecommendationInbox(items, error) {
    recommendationError = !!error;
    var sessionLost = error && (error.status === 401 || error.status === 403);
    var view = recommendationView;
    if (view && view.mode === 'inbox') {
      if (sessionLost) {
        if (recommendationRequest) { recommendationRequest.abort(); recommendationRequest = null; }
        view.items = []; view.next = null;
        renderRecommendationInbox([]);
      } else if (!error && !recommendationRequest && !view.retryPage) {
        loadRecommendationPage(view.trail, null, true);
      }
    }
    if (view && view.mode === 'received' && view.item) {
      var match = items.filter(function (candidate) { return candidate.id === view.item.id; })[0];
      if (!error && view.disconnected) { recStatus(''); }
      if (error && !sessionLost) {
        if (!recommendationRequest) { recStatus('Verbindung unterbrochen.', true); }
      } else if (sessionLost) {
        hideUnavailableRecommendation(error ? 'Filmvorschläge derzeit nicht verfügbar.' : 'Der Vorschlag ist nicht mehr verfügbar.');
      } else if (!match && !recommendationRequest && !view.recheck) {
        recheckOpenRecommendation(view);
      } else if (match && match.acknowledged && !view.item.acknowledged && !recommendationRequest) {
        view.item = match;
        recStatus('Schon in deinen Filmvorschlägen.');
      }
    }
    if (!error && recommendationQueue.consider(items)) { scheduleRecommendationOffer(); }
  }

  function recheckOpenRecommendation(view) {
    view.recheck = recommendations.call('film', { id: view.item.id }, function (error, item) {
      view.recheck = null;
      if (recommendationView !== view) { return; }
      if (error && (error.status === 401 || error.status === 403 || error.status === 404)) {
        hideUnavailableRecommendation('Der Vorschlag ist nicht mehr verfügbar.');
      } else if (item && item.acknowledged && !view.item.acknowledged) {
        view.item.acknowledged = true;
        recStatus('Schon in deinen Filmvorschlägen.');
      }
    });
  }

  function hideUnavailableRecommendation(message) {
    if (recommendationRequest) { recommendationRequest.abort(); recommendationRequest = null; }
    if (recommendationView.recheck) { recommendationView.recheck.abort(); recommendationView.recheck = null; }
    recommendationView.item = null;
    recNode('title').textContent = '';
    recNode('year').textContent = '';
    recNode('sender').textContent = '';
    recNode('poster').removeAttribute('src');
    recShow('message', false); recShow('art', false); recShow('play', false); recShow('read-title', false);
    recStatus(message);
    focusElement(recNode('close'));
  }

  function showRecommendation(item) {
    recommendationQueue.dismiss(item.id);
    recommendations.consumeOffer(item.id);
    var trail = recommendationView && recommendationView.trail;
    var view = openRecommendationView('received');
    view.item = item; view.trail = trail;
    var name = typeof item.recipientName === 'string' && item.recipientName.trim() || document.getElementById('profile-button-name').textContent;
    if (name.length > 28 || item.senderName.length > 28) { addClass(recNode('modal'), 'long-recommendation'); }
    recNode('heading').textContent = 'Hey ' + name + ',';
    recNode('sender').textContent = item.senderName;
    recNode('title').textContent = item.film.title;
    recNode('year').textContent = item.film.year || '';
    recShow('message', true); recShow('art', true); recShow('no-poster', true);
    var poster = recNode('poster');
    poster.style.display = 'none';
    poster.onload = function () {
      if (recommendationView === view && view.item) { poster.style.display = 'block'; recShow('no-poster', false); }
    };
    if (item.film.posterTag && /^[A-Za-z0-9_-]{1,80}$/.test(item.film.posterTag)) {
      poster.src = serverInput.value.replace(/\/+$/, '') + '/Items/' + item.film.id + '/Images/Primary?maxWidth=300&tag=' + encodeURIComponent(item.film.posterTag);
    }
    recNode('play-label').textContent = 'Film ansehen';
    recShow('play', true);
    var title = recNode('title');
    recShow('read-title', !!trail && title.scrollHeight > title.clientHeight + 1);
  }

  function recommendationChoice(action, id, label) {
    var button = document.createElement('button');
    button.type = 'button'; button.className = 'action-button action-secondary';
    button.setAttribute('data-zone', 'recommendation');
    button.setAttribute('data-action', action);
    button.setAttribute('data-id', id);
    if (action === 'recommendation-select') {
      button.className += ' profile-row';
      appendProfileIdentity(button, label, id);
    } else { button.textContent = label; }
    recNode('choices').appendChild(button);
    return button;
  }

  function renderRecommendationInbox(items) {
    var choices = recNode('choices');
    var id = focused && choices.contains(focused) ? focused.getAttribute('data-id') : null;
    var replacement = null;
    choices.textContent = '';
    items.forEach(function (item) {
      var button = recommendationChoice('recommendation-open', item.id, item.film.title + ' · ' + item.senderName);
      if (!item.acknowledged) {
        var label = document.createElement('span');
        label.className = 'recommendation-new';
        label.textContent = 'Neu';
        button.textContent = '';
        button.appendChild(label);
        button.appendChild(document.createTextNode(item.film.title + ' · ' + item.senderName));
      }
      if (item.id === id) { replacement = button; }
    });
    recStatus(recommendationError ? 'Filmvorschläge derzeit nicht verfügbar.' : items.length ? '' : 'Du hast keine Filmvorschläge.');
    recShow('retry', recommendationError);
    recShow('previous', recommendationView.trail.length > 1);
    recShow('next', !!recommendationView.next);
    if (id) { focusElement(replacement || recNode('close')); }
  }

  function restoreRecommendationListFocus(id) {
    if (!id) { return; }
    Array.prototype.some.call(recNode('choices').children, function (button) {
      if (button.getAttribute('data-id') !== id) { return false; }
      focusElement(button); return true;
    });
  }

  function loadRecommendationPage(trail, restoreId, quiet) {
    var view = recommendationView;
    if (recommendationRequest || !trail || !trail.length) { return; }
    var requestFocus = focused;
    if (!quiet) { recStatus('Filmvorschläge werden geladen …'); }
    recommendationRequest = recommendations.page(trail[trail.length - 1], function (error, items, next) {
      recommendationRequest = null;
      if (error) {
        if (error.status === 409 && trail.length > 1) { loadRecommendationPage([null], null, quiet); return; }
        if (error.status === 401 || error.status === 403) { receiveRecommendationInbox([], error); }
        view.retryPage = { trail: trail, restoreId: restoreId };
        recStatus('Filmvorschläge derzeit nicht verfügbar.');
        recShow('retry', true);
        if (!quiet && focused === requestFocus) { focusElement(recNode('retry')); }
        return;
      }
      recommendationError = false;
      view.retryPage = null;
      view.trail = trail; view.items = items; view.next = next;
      renderRecommendationInbox(items);
      if (!isDisplayed(focused)) { focusElement(recNode('close')); }
      restoreRecommendationListFocus(restoreId);
    });
  }

  function openRecommendationInbox(restoreId, trail) {
    var view = openRecommendationView('inbox');
    view.trail = trail || [null];
    view.items = [];
    recNode('heading').textContent = 'Filmvorschläge';
    loadRecommendationPage(view.trail, restoreId);
  }

  function openRecommendationSender() {
    var view = openRecommendationView('send');
    view.movieId = activeMovieId;
    recNode('heading').textContent = 'Film vorschlagen';
    recNode('title').textContent = document.getElementById('detail-title').textContent;
    var poster = document.getElementById('detail-poster').getAttribute('src');
    var openedAt = recommendationLastInput;
    var draft = recommendations.draftFor(view.movieId);
    if (poster && isDisplayed(document.getElementById('detail-poster'))) {
      recShow('art', true); recShow('no-poster', false); recShow('poster', true); recNode('poster').src = poster;
    }
    if (draft) {
      view.selected = draft.selected;
      view.operation = draft.operation;
      recNode('send').textContent = 'Erneut versuchen';
      recNode('send').removeAttribute('aria-disabled');
      recShow('send', true);
      recStatus(view.selected.name.length > 36 ? 'Versand noch nicht bestätigt.' : 'Versand an ' + view.selected.name + ' noch nicht bestätigt.');
      return;
    }
    recStatus('Profile werden geladen …');
    recommendationRequest = recommendations.call('contacts', {}, function (error, data) {
      recommendationRequest = null;
      if (error || !data || !Array.isArray(data.contacts)) {
        recStatus('Profile derzeit nicht verfügbar.'); recShow('retry', true); return;
      }
      view.contacts = data.contacts.filter(function (record) { return record && /^[a-f0-9]{32}$/i.test(record.id) && typeof record.name === 'string'; });
      view.contacts.forEach(function (record) {
        recommendationChoice('recommendation-select', record.id, record.name).setAttribute('aria-pressed', 'false');
      });
      recNode('send').textContent = 'Vorschlag senden';
      recNode('send').setAttribute('aria-disabled', 'true');
      recShow('send', view.contacts.length > 0);
      recStatus(view.contacts.length ? 'Wähle ein Profil.' : 'Keine freigegebenen Empfänger.');
      if (focused === recNode('close') && view.contacts.length && openedAt === recommendationLastInput) {
        focusElement(recNode('choices').firstElementChild);
      }
    });
  }

  function sendRecommendation() {
    var view = recommendationView;
    if (!view.selected || recommendationRequest) { return; }
    if (!view.operation) { view.operation = 'tv-' + Date.now() + '-' + Math.floor(Math.random() * 1000000000) + '-' + Math.floor(Math.random() * 1000000000); }
    recommendations.rememberDraft(view.movieId, view.selected, view.operation);
    recStatus('Vorschlag wird gesendet …');
    recommendationRequest = recommendations.call('send', { recipientId: view.selected.id, filmId: view.movieId, operationId: view.operation }, function (error, data) {
      recommendationRequest = null;
      if (error && (error.status === 401 || error.status === 404 || error.status === 403 || error.status === 409)) {
        view.operation = null;
        view.selected = null;
        Array.prototype.forEach.call(recNode('choices').children, function (button) { button.setAttribute('aria-pressed', 'false'); });
        recStatus('Dieser Vorschlag kann nicht gesendet werden.');
      } else if (!error && data && data.outcome === 'limited') {
        view.operation = null;
        recommendations.rememberDraft(view.movieId, null);
        recNode('send').textContent = 'Vorschlag senden';
        recStatus('Versand gerade begrenzt. Versuche es später erneut.');
        return;
      } else if (error || !data || ['sent', 'already-suggested'].indexOf(data.outcome) < 0) {
        recStatus('Versand noch nicht bestätigt.');
        recNode('send').textContent = 'Erneut versuchen';
        return;
      } else {
        if (data.outcome === 'already-suggested') { recStatus('Bereits vorgeschlagen.'); }
        else { recStatus(view.selected.name.length > 36 ? 'Vorschlag gesendet.' : 'Vorschlag an ' + view.selected.name + ' gesendet.'); }
      }
      recommendations.rememberDraft(view.movieId, null);
      if (focused === recNode('send')) { focusElement(recNode('close')); }
      recShow('send', false);
    });
  }

  function playRecommendation() {
    var view = recommendationView;
    var item = view.item, client = jellyfin;
    if (!item || recommendationRequest) { return; }
    if (view.recheck) { view.recheck.abort(); view.recheck = null; }
    recNode('play').setAttribute('aria-busy', 'true');
    recStatus('Film wird geladen …');
    function failure(error) {
      recommendationRequest = null;
      recNode('play').removeAttribute('aria-busy');
      if (error && (error.status === 401 || error.status === 403 || error.status === 404)) {
        hideUnavailableRecommendation('Der Vorschlag ist nicht mehr verfügbar.');
      }
      else { recStatus('Der Film konnte nicht gestartet werden.'); recNode('play-label').textContent = 'Erneut versuchen'; }
    }
    recommendationRequest = recommendations.call('film', { id: item.id }, function (error, data) {
      recommendationRequest = null;
      if (error || !data || !data.film || data.film.id !== item.film.id) { failure(error); return; }
      recommendationRequest = client.movieDetails(item.film.id, function (detailError, detail) {
        recommendationRequest = null;
        if (recommendationView !== view || jellyfin !== client) { return; }
        if (detailError || !detail) { failure(detailError); return; }
        closeRecommendationView(true);
        if (modal === 'connection') { closeConnection(); }
        if (modal) { return; }
        openMovie(item.film.id, detail);
        if (modal !== 'detail') { return; }
        recommendationOnPlayback = { client: client, movieId: item.film.id, id: item.id, item: item, trail: view.trail, originFocus: view.originFocus };
        startPlayer(false, detail);
        if (modal !== 'player') { recommendationOnPlayback = null; }
      });
    });
  }

  function recommendationAction(action, element) {
    var view = recommendationView;
    var id = element && element.getAttribute('data-id');
    if (action === 'recommendation-close') {
      if (view.readingTitle && view.item) {
        showRecommendation(view.item);
        focusElement(recNode('read-title'));
        return;
      }
      if (view.item && recommendationRequest) {
        recommendationRequest.abort(); recommendationRequest = null;
        recNode('play').removeAttribute('aria-busy'); recStatus(''); focusElement(recNode('close')); return;
      }
      if (view.item) { recommendations.acknowledge(view.item.id); }
      if (view.mode === 'received' && view.trail) { openRecommendationInbox(view.item && view.item.id, view.trail); }
      else { closeRecommendationView(true); }
    } else if (action === 'recommendation-read-title' && view.item && !recommendationRequest) {
      view.readingTitle = true;
      addClass(recNode('modal'), 'is-reading-title');
      recNode('heading').textContent = 'Filmtitel';
      recNode('title').scrollTop = 0;
      recShow('message', false); recShow('art', false); recShow('play', false); recShow('read-title', false);
      focusElement(recNode('close'));
    } else if (action === 'recommendation-retry') {
      if (view.mode === 'send') { openRecommendationSender(); }
      else if (view.retryPage) { loadRecommendationPage(view.retryPage.trail, view.retryPage.restoreId); }
      else { loadRecommendationPage(view.trail); }
    } else if (action === 'recommendation-previous' && view.trail.length > 1) {
      loadRecommendationPage(view.trail.slice(0, -1));
    } else if (action === 'recommendation-next' && view.next) {
      loadRecommendationPage(view.trail.concat(view.next));
    } else if (action === 'recommendation-open') {
      var item = view.items.filter(function (entry) { return entry.id === id; })[0];
      if (item) { showRecommendation(item); }
    } else if (action === 'recommendation-select' && !view.operation && !recommendationRequest) {
      view.selected = view.contacts.filter(function (record) { return record.id === id; })[0];
      Array.prototype.forEach.call(recNode('choices').children, function (button) { button.setAttribute('aria-pressed', button === element ? 'true' : 'false'); });
      recNode('send').removeAttribute('aria-disabled');
      recNode('send').textContent = 'Vorschlag senden';
      recStatus('');
      recShow('send', true);
    } else if (action === 'recommendation-send') { sendRecommendation(); }
    else if (action === 'recommendation-play') { playRecommendation(); }
  }

  function updateSessionUI() {
    var connected = isConnected();
    if (connected) { updateHomeGreeting(); }
    else { document.getElementById('profile-button-name').textContent = 'Profil'; document.getElementById('brand-avatar').textContent = 'S'; }
    if (connected) { hideLogin(); }
    document.getElementById('preview-hero').style.display = connected ? 'none' : 'block';
    document.getElementById('home-library').style.display = connected ? 'block' : 'none';
    document.getElementById('preview-label').style.display = connected ? 'none' : 'inline-block';
    document.getElementById('home-cards').style.display = connected ? 'none' : 'block';
    document.querySelector('.rail-heading').style.display = connected ? 'none' : 'block';
    document.getElementById('samples-button').style.display = connected ? 'none' : 'inline-block';
    document.getElementById('auth-open').style.display = 'inline-block';
    document.getElementById('auth-open').textContent = connected ? '+ Profil hinzufügen' : 'Mit Passwort anmelden';
    renderProfiles();
    document.getElementById('quick-open').style.display = connected ? 'none' : 'inline-block';
    document.getElementById('auth-logout').style.display = connected ? 'inline-block' : 'none';
    document.getElementById('auth-logout').textContent = connected && document.getElementById('auth-user').value ? document.getElementById('auth-user').value + ' abmelden' : 'Aktives Profil abmelden';
    document.getElementById('phone-open').style.display = connected ? 'inline-block' : 'none';
    document.querySelector('.profile-actions').className = connected ? 'profile-actions is-connected' : 'profile-actions';
    serverInput.readOnly = connected;
    syncRecommendations();
  }

  function endSession(keepProfile, storedProfileRemoved) {
    genreRevision += 1;
    if (genreRequest) { genreRequest.abort(); genreRequest = null; }
    genreItems = []; genreTotal = null; genreError = false;
    cancelProfileSwitch();
    filmBrowseFilters = null;
    filmBrowseSnapshot = null;
    filmBrowseDirty = false;
    previewCache = null;
    resetDiscoverOptions();
    if(clipCreateRequest){clipCreateRequest.abort();clipCreateRequest=null;}if(clipRequest){clipRequest.abort();clipRequest=null;}
    clearClipJobs();
    cancelRestore(); if (!keepProfile && !storedProfileRemoved) { clearStoredSession(); }
    if (phoneBridge) { phoneBridge.close(); phoneBridge = null; } phoneIdentity(''); phoneMovie = null;
    homeDirty = false; homeRestore = null; homeRefreshFocus = null;
    playerReportRevision += 1;
    if (playerReportRequest) { playerReportRequest.abort(); playerReportRequest = null; }
    if (playerReportTimer !== null) { window.clearTimeout(playerReportTimer); playerReportTimer = null; }
    playerReports = [];
    abortPeople();
    abortHome();
    for (var h = 0; h < homeRails.length; h += 1) {
      homeRails[h].items = []; homeRails[h].loaded = false; homeRails[h].start = 0; homeRails[h].total = 0;
      renderHomeRail(homeRails[h]);
    }
    cancelDetailRequests();
    actorOrigin = null; castRestoreId = ''; castRestoreRole = ''; favoriteListDirty = false;
    abortMovies();
    resetCollectionNext();
    closeAuth();
    if (jellyfin && !keepProfile) {
      var active = typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null;
      var server = serverInput.value.trim().replace(/\/+$/, '');
      if (active && !storedProfileRemoved) {
        try { writeProfiles(storedProfiles().filter(function (p) { return p.server !== server || p.session.userId !== active.userId; })); } catch (ignore) {}
      }
      jellyfin.logout();
    }
    jellyfin = null; movieItems = []; movieStart = 0; movieTotal = 0; moviePages = []; movieNeedsRefresh = false; activeMovieId = null;
    renderCards(document.getElementById('section-cards'), []);
    document.getElementById('detail-title').textContent = '';
    document.getElementById('detail-metadata').textContent = '';
    document.getElementById('detail-description').textContent = '';
    setDetailImages('', '');
    updateSessionUI();
  }

  function updateAuthWarning() {
    var base = serverInput.value.replace(/^\s+|\s+$/g, '');
    document.getElementById('auth-warning').style.display = /^http:\/\//i.test(base) ? 'block' : 'none';
  }

  function openAuth() {
    cancelProfileSwitch();
    cancelRestore();
    if (request) { cancelRequest('Verbindung abgebrochen.'); }
    document.getElementById('auth-form').style.display = 'block';
    document.getElementById('profile-main').style.display = 'none';
    document.getElementById('settings-view').style.display = 'none';
    document.getElementById('connection-title').textContent = 'Anmelden';
    document.getElementById('connection-actions').style.display = 'none';
    document.getElementById('auth-open').style.display = 'none';
    document.getElementById('motion-setting').style.display = 'none';
    addClass(document.querySelector('.connection-panel'), 'is-auth');
    updateAuthWarning();
    document.getElementById('auth-password').value = '';
    focusElement(document.getElementById(document.getElementById('auth-user').value ? 'auth-password' : 'auth-user'));
  }

  function openQuickConnect() {
    var base = serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
    var revision;
    cancelRestore(); closeAuth();
    document.getElementById('profile-main').style.display = 'none';
    document.getElementById('quick-view').style.display = 'block';
    document.querySelector('.connection-feedback').style.display = 'none';
    document.getElementById('connection-title').textContent = 'Mit Handy anmelden';
    document.getElementById('quick-code').textContent = '';
    document.getElementById('quick-status').textContent = 'Wird vorbereitet …';
    document.getElementById('quick-retry').style.display = 'none';
    focusElement(document.getElementById('quick-cancel'));
    try { jellyfin = window.SMAIRYS_JELLYFIN.create(base); }
    catch (error) { document.getElementById('quick-status').textContent = 'Serveradresse in den Einstellungen prüfen.'; document.getElementById('quick-retry').style.display = 'inline-block'; return; }
    if (typeof jellyfin.beginQuickConnect !== 'function') { document.getElementById('quick-status').textContent = 'Quick Connect nicht verfügbar.'; return; }
    revision = ++authRevision; quickStarted = new Date().getTime();
    function failed(message) {
      document.getElementById('quick-status').textContent = message;
      document.getElementById('quick-retry').style.display = 'inline-block';
      focusElement(document.getElementById('quick-retry'));
    }
    function poll() {
      if (revision !== authRevision || modal !== 'connection') { return; }
      if (new Date().getTime() - quickStarted > 120000) { jellyfin.cancelQuickConnect(); failed('Code abgelaufen.'); return; }
      authRequest = jellyfin.pollQuickConnect(function (error, result) {
        if (revision !== authRevision || modal !== 'connection') { return; }
        authRequest = null;
        if (error || !result) { failed('Verbindung fehlgeschlagen.'); return; }
        if (!result.authenticated) { quickTimer = window.setTimeout(poll, 1500); return; }
        document.getElementById('quick-status').textContent = 'Anmeldung läuft …';
        authRequest = jellyfin.finishQuickConnect(function (finishError, user) {
          if (revision !== authRevision || modal !== 'connection') { return; }
          authRequest = null;
          if (finishError || !user) { failed('Anmeldung fehlgeschlagen.'); return; }
          document.getElementById('auth-user').value = user.name || '';
          rememberSession(base, user.name || '');
          rememberConnection(base, user.name || '');
          updateSessionUI(); closeConnection(); setConnectionStatus('ok', 'Angemeldet.'); setPage('filme');
        });
      });
    }
    authRequest = jellyfin.beginQuickConnect(function (error, result) {
      if (revision !== authRevision || modal !== 'connection') { return; }
      authRequest = null;
      if (error || !result) { failed('Quick Connect nicht verfügbar.'); return; }
      document.getElementById('quick-code').textContent = result.code;
      document.getElementById('quick-status').textContent = 'Warte auf Bestätigung …';
      quickTimer = window.setTimeout(poll, 1500);
    });
  }

  function submitAuth() {
    var user = document.getElementById('auth-user');
    var password = document.getElementById('auth-password');
    var base = serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
    var username = user.value;
    var enteredPassword = password.value;
    var revision;
    if (authRequest) { return; }
    if (!user.value.replace(/^\s+|\s+$/g, '')) { password.value = ''; setConnectionStatus('error', 'Bitte einen Benutzernamen eingeben.'); focusElement(user); return; }
    try { jellyfin = window.SMAIRYS_JELLYFIN.create(base); }
    catch (error) { password.value = ''; closeAuth(); activate(document.getElementById('settings-open')); setConnectionStatus('error', 'Bitte eine gültige Serveradresse eingeben.'); return; }
    revision = ++authRevision;
    user.readOnly = true; password.readOnly = true;
    setConnectionStatus('', 'Anmeldung läuft …');
    authRequest = jellyfin.login(username, enteredPassword, function (error, authenticatedUser) {
      if (revision !== authRevision || modal !== 'connection') { return; }
      authRequest = null; password.value = ''; user.readOnly = false; password.readOnly = false;
      if (error) {
        setConnectionStatus('error', error.type === 'http' && (error.status === 401 || error.status === 403) ? 'Anmeldung fehlgeschlagen. Zugangsdaten prüfen.' : 'Anmeldung fehlgeschlagen. Verbindung prüfen.');
        focusElement(user); return;
      }
      if (authenticatedUser && authenticatedUser.name) { user.value = authenticatedUser.name; }
      rememberSession(base, username);
      rememberConnection(base, username);
      enteredPassword = '';
      updateSessionUI();
      closeConnection();
      setConnectionStatus('ok', 'Angemeldet.');
      setPage('filme');
    });
  }

  function setConnectionStatus(kind, message) {
    var status = document.getElementById('connection-status');
    status.className = 'connection-status' + (kind ? ' is-' + kind : '');
    status.textContent = message;
  }

  function setLoading(loading) {
    var button = document.getElementById('check-server');
    var panel = document.getElementById('connection-modal');
    if (!loading && orbitTimer !== null) { window.clearTimeout(orbitTimer); orbitTimer = null; }
    if (!loading) { removeClass(document.getElementById('connection-orbit'), 'is-visible'); }
    button.setAttribute('aria-disabled', loading ? 'true' : 'false');
    panel.setAttribute('aria-busy', loading ? 'true' : 'false');
  }

  function cancelRequest(message) {
    var previous = request;
    requestVersion += 1;
    request = null;
    setLoading(false);
    if (!previous) { return; }
    try { previous.abort(); } catch (error) {}
    if (diagnostics) { diagnostics.record('network-aborted', diagnostics.now() - requestStarted); }
    if (message) { setConnectionStatus('', message); }
  }

  function finishRequest(version, kind, message) {
    if (!request || requestVersion !== version || modal !== 'connection') { return; }
    request = null;
    setLoading(false);
    setConnectionStatus(kind, message);
    if (diagnostics) { diagnostics.record(kind === 'ok' ? 'network-success' : 'network-error', diagnostics.now() - requestStarted); }
  }

  function checkServer() {
    var base = serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
    var version;
    if (request) { return; }
    try { base = window.SMAIRYS_JELLYFIN.normalizeAddress(base); }
    catch (error) {
      setConnectionStatus('error', 'Bitte eine gültige Adresse mit http:// oder https:// eingeben.');
      focusElement(serverInput);
      return;
    }
    setConnectionStatus('', 'Verbindung wird geprüft …');
    version = ++requestVersion;
    requestStarted = diagnostics ? diagnostics.now() : 0;
    setLoading(true);
    orbitTimer = window.setTimeout(function () {
      if (request && requestVersion === version && modal === 'connection') { addClass(document.getElementById('connection-orbit'), 'is-visible'); }
      orbitTimer = null;
    }, 200);
    request = window.SMAIRYS_HTTP.request({ url: base + '/System/Info/Public', timeout: 8000 }, function (error, info) {
      var message;
      if (!error && info && typeof info === 'object' && !Array.isArray(info)) {
        if (request && requestVersion === version && modal === 'connection') {
          rememberConnection(base, rememberedConnection && rememberedConnection.server === base ? rememberedConnection.username : '');
        }
        finishRequest(version, 'ok', 'Verbunden mit ' + (info.ServerName || 'Jellyfin') + (info.Version ? ' · ' + info.Version : ''));
        return;
      }
      if (!error) { error = { type: 'parse' }; }
      if (error.type === 'timeout') { message = 'Zeitüberschreitung. Adresse und Netzwerk prüfen.'; }
      else if (error.type === 'http') { message = 'Verbindung fehlgeschlagen · HTTP ' + error.status; }
      else if (error.type === 'parse') { message = 'Der Server hat keine gültige Jellyfin-Antwort gesendet.'; }
      else if (error.type === 'open') { message = 'Die Serveradresse konnte nicht geöffnet werden.'; }
      else { message = 'Verbindung fehlgeschlagen. Adresse, Netzwerk und CORS prüfen.'; }
      finishRequest(version, 'error', message);
    });
  }

  function openDetail(index) {
    recShow('suggest', false);
    document.getElementById('detail-clips').style.display = 'none';
    var item = items[index];
    var isPerson;
    var saveButton = document.getElementById('save-button');
    if (!item || isConnected()) { return; }
    document.querySelector('.detail-cast').style.display = 'none';
    document.getElementById('play-button').style.display = 'none';
    document.getElementById('detail-test-hls').style.display = 'none';
    returnFocus = focused;
    activeItem = index;
    modal = 'detail';
    isPerson = item.category === 'personen';
    document.getElementById('detail-copy').className = isPerson ? 'detail-copy is-person' : 'detail-copy';
    document.getElementById('detail-kicker').textContent = isPerson ? 'BEISPIELPERSON · VORSCHAU' : 'BEISPIELTITEL · VORSCHAU';
    document.getElementById('detail-title').textContent = item.title;
    document.getElementById('detail-metadata').textContent = '';
    document.getElementById('detail-description').textContent = item.description;
    setDetailImages('', '');
    document.getElementById('detail-art').className = 'detail-art art-' + item.art;
    document.getElementById('detail-footnote').textContent = '';
    saveButton.style.display = isPerson ? 'none' : 'inline-block';
    document.getElementById('save-button-label').textContent = saved[index] ? 'Aus Merkliste entfernen' : 'Merken';
    saveButton.setAttribute('aria-pressed', saved[index] ? 'true' : 'false');
    document.getElementById('detail-modal').style.display = 'block';
    updateDetailScroll();
    addClass(document.querySelector('.detail-panel'), 'is-opening');
    focusElement(isPerson ? document.getElementById('detail-close') : saveButton);
  }

  function setDetailImages(posterUrl, backdropUrl) {
    var parents = [document.getElementById('detail-art'), document.getElementById('detail-background')];
    var ids = ['detail-poster', 'detail-backdrop'];
    var urls = [posterUrl, backdropUrl];
    var previous;
    var image;
    var i;
    for (i = 0; i < parents.length; i += 1) {
      previous = document.getElementById(ids[i]);
      if (previous && previous.getAttribute('src') === urls[i] && previous.style.display === 'block') { continue; }
      if (previous) { previous.onerror = null; previous.removeAttribute('src'); previous.parentNode.removeChild(previous); }
      image = document.createElement('img');
      image.id = ids[i]; image.alt = ''; image.style.display = 'none';
      parents[i].insertBefore(image, parents[i].firstChild);
      if (urls[i]) {
        image.onerror = function () { this.style.display = 'none'; };
        image.src = urls[i];
        image.style.display = 'block';
      }
    }
  }

  function updateDetailScroll() {
    var text = document.getElementById('detail-text-scroll');
    var description = document.getElementById('detail-description');
    var available, lineHeight, lines;
    description.style.maxHeight = '';
    description.style.webkitLineClamp = '';
    available = parseFloat(window.getComputedStyle(text).maxHeight) - description.offsetTop;
    lineHeight = parseFloat(window.getComputedStyle(description).lineHeight);
    lines = Math.max(0, Math.floor(available / lineHeight));
    if (isFinite(lines)) {
      description.style.maxHeight = lines * lineHeight + 'px';
      if (lines) { description.style.webkitLineClamp = String(lines); }
    }
    text.scrollTop = 0;
    document.getElementById('detail-read').textContent = 'Handlung lesen';
    document.getElementById('detail-scroll-hint').style.display = 'none';
    document.getElementById('detail-read').style.display = description.textContent ? 'inline-block' : 'none';
  }

  function cancelDetailRequests() {
    detailRevision += 1;
    if (detailClock !== null) { window.clearInterval(detailClock); detailClock = null; }
    detailClockItem = null;
    if (detailRequest) { detailRequest.abort(); detailRequest = null; }
    if (trailerRequest) { trailerRequest.abort(); trailerRequest = null; }
    trailerId = ''; document.getElementById('trailer-button').style.display = 'none';
    if (favoriteRequest) { favoriteRequest.abort(); favoriteRequest = null; }
    renderDirectors([]);
  }

  function renderDirectors(directors) {
    var strip = document.getElementById('detail-director-list');
    var row = document.getElementById('detail-directors');
    var i, button;
    var restore = null;
    strip.textContent = '';
    strip.scrollLeft = 0;
    document.getElementById('detail-director-name').textContent = '';
    for (i = 0; i < directors.length; i += 1) {
      button = document.createElement('button');
      button.type = 'button'; button.className = 'director-credit';
      button.setAttribute('data-zone', 'detail'); button.setAttribute('data-action', 'director-select');
      button.setAttribute('data-actor-id', directors[i].id);
      button.setAttribute('aria-label', 'Regie: ' + directors[i].name);
      button.textContent = directors[i].name;
      strip.appendChild(button);
      if (castRestoreRole === 'Director' && directors[i].id === castRestoreId) { restore = button; }
    }
    row.hidden = !directors.length;
    if (directors.length) { addClass(document.getElementById('detail-copy'), 'has-directors'); }
    else { removeClass(document.getElementById('detail-copy'), 'has-directors'); }
    updateDirectorEdges();
    return restore;
  }

  function updateDirectorEdges() {
    var strip = document.getElementById('detail-director-list');
    document.getElementById('detail-director-prev').hidden = strip.scrollLeft <= 1;
    document.getElementById('detail-director-next').hidden = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
  }

  function setFavoriteButton() {
    var button = document.getElementById('save-button');
    document.getElementById('save-button-label').textContent = detailFavorite ? 'Gemerkt' : 'Merken';
    button.setAttribute('aria-pressed', detailFavorite ? 'true' : 'false');
  }

  function renderCast() {
    var list = document.getElementById('cast-list');
    var end = Math.min(castItems.length, castStart + castPageSize);
    var remaining = castItems.length - end;
    var count = document.getElementById('cast-remaining');
    var position = document.getElementById('cast-position');
    var groups = Math.ceil(castItems.length / castPageSize);
    var size = Math.max(16, 100 / groups);
    var i, person, button, portrait, image, name, role;
    castFocus = null;
    while (list.firstChild) { list.removeChild(list.firstChild); }
    for (i = castStart; i < end; i += 1) {
      person = castItems[i]; button = document.createElement('button'); button.type = 'button'; button.className = 'cast-card';
      button.setAttribute('data-zone', 'detail'); button.setAttribute('data-action', 'actor-select'); button.setAttribute('data-actor-id', person.id); button.setAttribute('data-actor-name', person.name);
      button.setAttribute('aria-label', person.name + (person.role ? ' · ' + person.role : '') + ' · ' + (i + 1) + ' von ' + castItems.length);
      portrait = document.createElement('span'); portrait.className = 'cast-portrait';
      if (person.imageUrl) {
        addClass(portrait, 'has-image');
        image = document.createElement('img'); image.alt = '';
        image.onerror = function () { this.style.display = 'none'; removeClass(this.parentNode, 'has-image'); };
        portrait.appendChild(image); image.src = person.imageUrl;
      }
      name = document.createElement('span'); name.className = 'cast-name'; name.textContent = person.name;
      role = document.createElement('span'); role.className = 'cast-role'; role.textContent = person.role || '';
      button.appendChild(portrait); button.appendChild(name); button.appendChild(role); list.appendChild(button);
    }
    document.getElementById('cast-prev').hidden = castStart === 0;
    document.getElementById('cast-forward').hidden = groups < 2;
    document.getElementById('cast-next').hidden = remaining === 0;
    position.hidden = groups < 2;
    if (groups > 1) {
      position.setAttribute('aria-label', 'Personen ' + (castStart + 1) + ' bis ' + end + ' von ' + castItems.length);
      setListThumb(position.querySelector('.list-track span'), false, size, (100 - size) * (castStart / castPageSize) / (groups - 1));
    }
    count.textContent = remaining ? 'Noch ' + remaining : (groups > 1 ? 'Ende' : '');
    count.setAttribute('aria-label', remaining ? remaining + ' weitere Personen' : '');
  }

  function toggleFavorite() {
    var revision = detailRevision;
    var id = activeMovieId;
    if (detailRequest || favoriteRequest || !jellyfin || typeof jellyfin.setFavorite !== 'function' || document.getElementById('save-button').getAttribute('aria-disabled') === 'true') { return; }
    if (page === 'merkliste') { favoriteListDirty = true; }
    previewCache = null;
    document.getElementById('save-button').setAttribute('aria-disabled', 'true');
    favoriteRequest = jellyfin.setFavorite(id, !detailFavorite, function (error, result) {
      if (revision !== detailRevision || (modal !== 'detail' && modal !== 'player') || activeMovieId !== id) { return; }
      favoriteRequest = null; document.getElementById('save-button').setAttribute('aria-disabled', 'false');
      if (error && error.type === 'unauthorized') { sessionExpired(); return; }
      if (error || !result) { document.getElementById('detail-footnote').textContent = 'Merken fehlgeschlagen.'; return; }
      detailFavorite = result.isFavorite; setFavoriteButton();
      if (page === 'merkliste') { favoriteListDirty = true; }
      document.getElementById('detail-footnote').textContent = '';
    });
  }

  function detailMetadata(item) {
    var parts = [], minutes, hours, rest, now, end, remaining, resuming;
    if (item.year) { parts.push(String(item.year)); }
    if (typeof item.durationSeconds === 'number' && isFinite(item.durationSeconds) && item.durationSeconds > 0) {
      minutes = Math.max(1, Math.round(item.durationSeconds / 60));
      hours = Math.floor(minutes / 60); rest = minutes % 60;
      parts.push((hours ? hours + ' Std.' : '') + (hours && rest ? ' ' : '') + (rest ? rest + ' Min.' : ''));
      resuming = typeof item.resumeSeconds === 'number' && isFinite(item.resumeSeconds) && item.resumeSeconds > 0 && item.resumeSeconds < item.durationSeconds;
      remaining = resuming ? item.durationSeconds - item.resumeSeconds : item.durationSeconds;
      now = new Date(); end = new Date(now.getTime() + remaining * 1000);
      if (!isNaN(end.getTime())) {
        parts.push('Endet um ' + ('0' + end.getHours()).slice(-2) + ':' + ('0' + end.getMinutes()).slice(-2) + ' Uhr');
      }
    }
    if (item.genres && item.genres.length) { parts.push(item.genres.join(' · ')); }
    document.getElementById('detail-metadata').textContent = parts.join(' · ');
  }

  function openMovie(id, preparedDetail) {
    var item = preparedDetail || null;
    var i, h;
    var time = new Date().getTime();
    for (i = 0; i < movieItems.length && !item; i += 1) { if (movieItems[i].id === id) { item = movieItems[i]; break; } }
    if (page === 'start') { for (h = 0; h < homeRails.length && !item; h += 1) { for (i = 0; i < homeRails[h].items.length; i += 1) { if (homeRails[h].items[i].id === id) { item = homeRails[h].items[i]; break; } } } }
    if (!item && phoneMovie && phoneMovie.id === id) { item = phoneMovie; }
    if (!item && visibleCollectionNext() && collectionNext && collectionNext.id === id) { item = collectionNext; }
    if (!item) { return; }
    cancelDetailRequests(); returnFocus = focused; activeMovieId = id; modal = 'detail';
    if (!previewCache || previewCache.client !== jellyfin || previewCache.id !== id || time < previewCache.time || time - previewCache.time >= homeCacheLifetime) {
      previewCache = { client: jellyfin, id: id, time: time, details: null, trailers: null };
    }
    var cachedPreview = previewCache;
    if (preparedDetail) { cachedPreview.details = preparedDetail; }
    document.getElementById('detail-copy').className = 'detail-copy is-person';
    document.getElementById('detail-kicker').textContent = '';
    document.getElementById('detail-title').textContent = item.title;
    detailMetadata(item);
    detailClockItem = item;
    detailClock = window.setInterval(function () { if (modal === 'detail' && detailClockItem) { detailMetadata(detailClockItem); } }, 30000);
    document.getElementById('detail-description').textContent = item.description || 'Keine Beschreibung verfügbar.';
    document.getElementById('detail-art').className = 'detail-art';
    setDetailImages(item.imageUrl || '', '');
    document.getElementById('detail-footnote').textContent = '';
    document.getElementById('play-button').style.display = 'inline-block';
    document.getElementById('detail-test-hls').style.display = tizen9Player && window.SMAIRYS_MEASUREMENT.enabled ? 'inline-block' : 'none';
    document.getElementById('detail-clips').style.display = 'inline-block';
    recShow('suggest', recommendations && recommendations.enabled() && !seriesContext);
    detailFavorite = false; castItems = []; castStart = 0;
    document.getElementById('save-button').style.display = 'inline-block';
    document.getElementById('save-button').setAttribute('aria-disabled', 'true'); setFavoriteButton();
    document.querySelector('.detail-cast').style.display = 'block';
    renderCast();
    document.getElementById('cast-status').textContent = 'Besetzung wird geladen …';
    document.getElementById('detail-modal').style.display = 'block';
    updateDetailScroll();
    addClass(document.querySelector('.detail-panel'), 'is-opening');
    focusElement(document.getElementById('play-button'));
    castRestoreFocus = !!castRestoreId;
    function loadTrailerAfterDetails() {
      if (!jellyfin || typeof jellyfin.localTrailers !== 'function') { return; }
      var trailerRevision = detailRevision;
      var receiveTrailers = function (error, trailers) {
        if (trailerRevision !== detailRevision || activeMovieId !== id || (modal !== 'detail' && modal !== 'player')) { return; }
        trailerRequest = null;
        if (error || !trailers) { return; }
        cachedPreview.trailers = trailers;
        if (trailers.length) { trailerId = trailers[0].id; document.getElementById('trailer-button').style.display = 'inline-block'; }
      };
      if (cachedPreview.trailers) { receiveTrailers(null, cachedPreview.trailers); }
      else { trailerRequest = jellyfin.localTrailers(id, receiveTrailers); }
    }
    if (jellyfin && typeof jellyfin.movieDetails === 'function') {
      var revision = detailRevision;
      var receiveDetails = function (error, detail) {
        var i, restoreIndex = -1, directorRestore;
        if (revision !== detailRevision || (modal !== 'detail' && modal !== 'player') || activeMovieId !== id) { return; }
        detailRequest = null;
        if (error && error.type === 'unauthorized') { sessionExpired(); return; }
        if (error || !detail) {
          castRestoreId = ''; castRestoreRole = ''; castRestoreFocus = false;
          document.getElementById('cast-status').textContent = 'Details nicht verfügbar. Bitte Film erneut öffnen.';
          setDetailImages(item.imageUrl || '', item.backdropUrl || '');
          loadTrailerAfterDetails();
          return;
        }
        cachedPreview.details = detail;
        document.getElementById('detail-description').textContent = detail.description || item.description || 'Keine Beschreibung verfügbar.';
        detailClockItem = detail; detailMetadata(detail);
        detailFavorite = detail.isFavorite; setFavoriteButton(); document.getElementById('save-button').setAttribute('aria-disabled', 'false');
        castItems = detail.people || [];
        directorRestore = renderDirectors(detail.directors || []);
        if (castRestoreId && castRestoreRole !== 'Director') {
          for (i = 0; i < castItems.length; i += 1) {
            if (castItems[i].id === castRestoreId) { restoreIndex = i; castStart = Math.floor(i / castPageSize) * castPageSize; break; }
          }
        }
        renderCast();
        setDetailImages(detail.imageUrl || item.imageUrl || '', detail.backdropUrl || item.backdropUrl || '');
        updateDetailScroll();
        loadTrailerAfterDetails();
        document.getElementById('cast-status').textContent = castItems.length ? '' : 'Keine Besetzung verfügbar.';
        if (restoreIndex >= 0) {
          castFocus = document.getElementById('cast-list').children[restoreIndex - castStart];
          if (castRestoreFocus && modal === 'detail' && focused === document.getElementById('play-button')) { focusElement(castFocus); }
        }
        if (directorRestore && castRestoreFocus && modal === 'detail' && focused === document.getElementById('play-button')) { focusElement(directorRestore); }
        castRestoreId = ''; castRestoreRole = ''; castRestoreFocus = false;
      };
      if (cachedPreview.details) { receiveDetails(null, cachedPreview.details); }
      else { detailRequest = jellyfin.movieDetails(id, receiveDetails); }
    } else {
      document.getElementById('cast-status').textContent = 'Besetzung nicht verfügbar.';
      setDetailImages(item.imageUrl || '', item.backdropUrl || '');
      loadTrailerAfterDetails();
    }
  }

  function playerTimelinePosition() {
    var pending = playerNextSeek !== null ? playerNextSeek : playerSeekTarget;
    return pending !== null ? pending : (playerAdapter ? playerAdapter.getPosition() : NaN);
  }

  function canScrubTimeline() {
    if (modal !== 'player' || !playerController || !playerAdapter || playerRetry ||
        playerResumePending || playerAwaitingClock || clipSelection || clipRestorePending) { return false; }
    var state = playerController.getState();
    return state === 'playing' || state === 'paused' || state === 'seeking' || state === 'buffering';
  }

  function timelineNeedsConfirmation() {
    return playerInfo && playerInfo.playMethod === 'Transcode';
  }

  function updatePlayerTimeline() {
    var position = timelineScrubTarget !== null ? timelineScrubTarget : playerTimelinePosition();
    var duration = timelineSeekDuration || (playerAdapter ? playerAdapter.getDuration() : NaN);
    var valid = isFinite(position) && position >= 0 && isFinite(duration) && duration > 0;
    var timeline = document.getElementById('player-timeline');
    var confirmJump = timelineNeedsConfirmation();
    var hint = timeline.querySelector('.timeline-cue');
    var hintText = confirmJump ? '← → Ziel wählen · OK springen' : '← → Spulen · Halten schneller';
    if (hint.textContent !== hintText) {
      hint.textContent = hintText;
      timeline.setAttribute('aria-label', 'Zeitleiste. Links oder rechts Ziel wählen. Halten beschleunigt. ' +
        (confirmJump ? 'OK springt zur Auswahl. ' : 'Nach kurzer Pause oder mit OK springen. ') +
        'Zurück verwirft die Auswahl. Ohne Auswahl pausiert OK oder setzt fort.');
    }
    timeline.setAttribute('aria-disabled', valid && duration > 1 && canScrubTimeline() ? 'false' : 'true');
    if (valid && (timelineScrubTarget !== null || timelineSeekPending)) { addClass(timeline, 'is-scrubbing'); }
    else { removeClass(timeline, 'is-scrubbing'); }
    if (valid && timelineSeekPending && timelineScrubTarget === null) { addClass(timeline, 'is-seek-pending'); }
    else { removeClass(timeline, 'is-seek-pending'); }
    document.getElementById('player-elapsed').textContent = valid ? clipTime(Math.min(position, duration)) : '—';
    document.getElementById('player-duration').textContent = valid ? clipTime(duration) : '—';
    document.getElementById('player-progress').style.width = valid ? Math.max(0, Math.min(100, 100 * position / duration)) + '%' : '0%';
  }

  function playerControls() {
    var controls = document.querySelector('.player-controls');
    if (playerTrackMenu) { return; }
    controls.style.display = 'block';
    addClass(document.getElementById('player-view'), 'has-hud');
    document.getElementById('player-exit').style.display = 'block';
    updatePlayerTimeline();
    if (playerTimelineTimer === null) {
      playerTimelineTimer = window.setInterval(function () {
        if (modal === 'player' && controls.style.display !== 'none') { updatePlayerTimeline(); }
      }, 500);
    }
    document.getElementById('clip-entry').style.display = playerController && playerController.getState()==='paused' && playerInfo && !playerIsTrailer && !playerIsClip ? 'block' : 'none';
    if (playerHideTimer !== null) { window.clearTimeout(playerHideTimer); }
    playerHideTimer = window.setTimeout(function () {
      if (modal === 'player' && !playerRetry && !playerAwaitingClock && playerController &&
          playerController.getState() === 'playing' && !seekRate && timelineScrubTarget === null && !timelineSeekPending) {
        focusElement(document.getElementById('player-toggle'));
        controls.style.display = 'none';
        removeClass(document.getElementById('player-view'), 'has-hud');
        document.getElementById('player-exit').style.display = 'none';
        document.getElementById('clip-entry').style.display = 'none';
      }
      playerHideTimer = null;
    }, 5000);
  }

  function stopFastSeek(message) {
    var wasRunning = seekRate !== 0;
    if (seekRunTimer !== null) { window.clearTimeout(seekRunTimer); seekRunTimer = null; }
    seekRate = 0; seekWaitingSince = 0;
    if (wasRunning && playerController && (playerController.getState() === 'playing' || playerController.getState() === 'paused')) { reportPlayer('progress'); }
    if (message && modal === 'player') { document.getElementById('player-status').textContent = message; playerControls(); }
  }
  function seekBy(seconds) {
    var duration, position, target, state;
    var queueEnabled = !playerIsClip;
    if (!playerController || !playerAdapter || playerRetry || playerResumePending || clipSelection || clipRestorePending) { return false; }
    state = playerController.getState();
    if (state !== 'playing' && state !== 'paused' && !(queueEnabled && (state === 'seeking' || state === 'buffering'))) { return false; }
    duration = playerAdapter.getDuration();
    position = playerTimelinePosition();
    if (!isFinite(duration) || duration <= 1 || !isFinite(position)) { return false; }
    target = Math.max(0.05, Math.min(duration - 0.05, position + seconds));
    if (Math.abs(target - position) < 0.05) { return queueEnabled; }
    if (!queueEnabled) { return playerController.seek(target); }
    return seekToPlayerTarget(target);
  }

  function seekToPlayerTarget(target) {
    var state = playerController.getState();
    if (state === 'seeking' || state === 'buffering' || playerSeekSettleTimer !== null) {
      playerNextSeek = target;
      playerControls();
      return true;
    }
    var position = playerAdapter.getPosition();
    playerSeekCheckpoint = isFinite(position) && position >= 0 ? { position: position, paused: state === 'paused' } : null;
    playerSeekTarget = target;
    if (playerController.seek(target)) { return true; }
    if (playerSeekTarget !== target) { return true; }
    playerSeekTarget = null;
    playerSeekCheckpoint = null;
    return false;
  }

  function showUnavailableJump() {
    if (playerRetry || playerResumePending || !playerController) { return; }
    var state = playerController.getState();
    if (state === 'playing' || state === 'paused') {
      document.getElementById('player-status').textContent = 'Springen nicht verfügbar.';
    }
  }

  function startQueuedPlayerSeek() {
    var target = playerNextSeek;
    if (playerSeekSettleTimer !== null) { return true; }
    if (target !== null && playerSeekTarget !== null && timelineNeedsConfirmation()) {
      var version = playerRevision;
      playerSeekTarget = null;
      playerSeekCheckpoint = null;
      playerSeekSettleTimer = window.setTimeout(function () {
        playerSeekSettleTimer = null;
        if (version === playerRevision && modal === 'player' && playerController && !playerRetry) {
          startQueuedPlayerSeek();
        }
      }, 300);
      playerControls();
      return true;
    }
    playerNextSeek = null;
    if (target !== null && seekToPlayerTarget(target)) { return true; }
    playerSeekTarget = null;
    playerSeekCheckpoint = null;
    timelineSeekPending = false;
    if (timelineScrubTarget === null) { timelineSeekDuration = 0; }
    return false;
  }

  function clearTimelineScrub(keepHold) {
    if (timelineScrubTimer !== null) { window.clearTimeout(timelineScrubTimer); timelineScrubTimer = null; }
    if (!keepHold) { timelineSeekHold = null; }
    timelineScrubTarget = null;
    if (!timelineSeekPending) { timelineSeekDuration = 0; }
  }

  function resetPlayerSeek() {
    if (playerSeekSettleTimer !== null) { window.clearTimeout(playerSeekSettleTimer); playerSeekSettleTimer = null; }
    timelineSeekPending = false;
    playerNextSeek = null;
    playerSeekTarget = null;
    playerSeekCheckpoint = null;
    clearTimelineScrub();
  }

  function applyTimelineScrub() {
    var target = timelineScrubTarget;
    if (target === null) { return; }
    if (canScrubTimeline() && Math.abs(target - playerTimelinePosition()) >= 0.05) {
      timelineSeekPending = true;
      clearTimelineScrub(true);
      if (!seekToPlayerTarget(target)) {
        timelineSeekPending = false;
        timelineSeekDuration = 0;
        showUnavailableJump();
      }
    } else { clearTimelineScrub(true); }
    updatePlayerTimeline();
  }

  function seekTimeline(key) {
    if (!canScrubTimeline()) { return; }
    var now = Date.now();
    var hold = timelineSeekHold;
    var duration = timelineSeekDuration || playerAdapter.getDuration();
    var position = timelineScrubTarget !== null ? timelineScrubTarget : playerTimelinePosition();
    var step, target, elapsed;
    if (!isFinite(duration) || duration <= 1 || !isFinite(position)) { return; }
    if (seekRate) { stopFastSeek(); }
    if (!hold || hold.key !== key || now < hold.lastKey || now - hold.lastKey > 900) {
      hold = timelineSeekHold = { key: key, since: now, lastKey: now, lastStep: now - 85 };
    }
    hold.lastKey = now;
    // Older remotes can repeat without setting KeyboardEvent.repeat.
    if (now - hold.lastStep >= 85) {
      hold.lastStep = now;
      elapsed = now - hold.since;
      step = timelineNeedsConfirmation() ? Math.max(1, Math.min(15, duration * 0.045)) :
        Math.max(1, Math.min(75, Math.max(Math.min(30, duration * 0.045), duration * 0.012)));
      step = Math.min(300, duration * 0.18, step * (elapsed >= 1600 ? 5 : (elapsed >= 600 ? 2.5 : 1)));
      target = Math.max(0.05, Math.min(duration - 0.05, position + (key === 39 ? step : -step)));
      if (Math.abs(target - position) >= 0.05) {
        timelineSeekDuration = duration;
        timelineScrubTarget = target;
      }
    }
    if (timelineScrubTarget === null) { return; }
    if (timelineScrubTimer !== null) { window.clearTimeout(timelineScrubTimer); }
    if (!timelineNeedsConfirmation()) { timelineScrubTimer = window.setTimeout(applyTimelineScrub, 200); }
    updatePlayerTimeline();
  }
  function fastSeekTick() {
    var state;
    seekRunTimer = null;
    if (!seekRate || modal !== 'player' || !playerController || !playerAdapter) { stopFastSeek(); return; }
    state = playerController.getState();
    if (state === 'seeking' || state === 'buffering') {
      if (!seekWaitingSince) { seekWaitingSince = new Date().getTime(); }
      if (new Date().getTime() - seekWaitingSince > 15000) { stopFastSeek('Spulen unterbrochen.'); return; }
      seekRunTimer = window.setTimeout(fastSeekTick, 250); return;
    }
    seekWaitingSince = 0;
    if (state !== 'playing' && state !== 'paused') { stopFastSeek('Spulen nicht verfügbar.'); return; }
    if (!seekBy(seekDirection * seekRate)) { stopFastSeek(seekDirection > 0 ? 'Ende erreicht.' : 'Anfang erreicht.'); return; }
    document.getElementById('player-status').textContent = (seekDirection > 0 ? 'Vorspulen' : 'Zurückspulen') + ' · ' + (seekRate / 60) + ' Min. pro Sprung · OK stoppen';
    seekRunTimer = window.setTimeout(fastSeekTick, 1000);
  }
  function remoteFastSeek(direction) {
    if (!playerController || !playerAdapter || playerResumePending || clipSelection || clipRestorePending || playerTrackMenu) { return; }
    clearTimelineScrub();
    if (seekRate) {
      if (direction === seekDirection) { seekRate = seekRate === 60 ? 300 : 60; }
      else { seekDirection = direction; seekRate = 60; }
      document.getElementById('player-status').textContent = (direction > 0 ? 'Vorspulen' : 'Zurückspulen') + ' · ' + (seekRate / 60) + ' Min. pro Sprung · OK stoppen';
      playerControls(); return;
    }
    seekDirection = direction; seekRate = 60; fastSeekTick(); playerControls();
  }

  function companionAddress(server) {
    var normalized, configured, defaults = window.SMAIRYS_DEVICE_DEFAULTS || {};
    try {
      normalized = window.SMAIRYS_JELLYFIN.normalizeAddress(server);
      configured = defaults.companionUrls && defaults.companionUrls[normalized];
      if (configured) {
        configured = window.SMAIRYS_JELLYFIN.normalizeAddress(configured);
        if (/^https:/i.test(normalized) && !/^https:/i.test(configured)) { return ''; }
        return configured;
      }
    } catch (error) { return ''; }
    var match = /^(https?):\/\/(\[[^\]]+\]|[^\/:?#]+)(?::\d+)?(?:\/.*)?$/i.exec(normalized);
    return match ? match[1] + '://' + match[2] + ':8787' : '';
  }

  function clipBase() {
    return companionAddress(serverInput.value);
  }
  function clipCall(action, body, callback) {
    var session = jellyfin && jellyfin.exportSession ? jellyfin.exportSession() : null, base = clipBase();
    if (!session || !session.token || !base) { window.setTimeout(function () { callback({type:'unavailable'}); }, 0); return null; }
    return window.SMAIRYS_HTTP.request({method:'POST',url:base+'/api/tv/clips/'+action,headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify(body),timeout:action === 'create' ? 22000 : 10000},callback);
  }
  function clipTime(value) {
    var total=Math.max(0,Math.floor(value || 0)), seconds=total%60, minutes=Math.floor(total/60)%60, hours=Math.floor(total/3600);
    return (hours<10?'0':'')+hours+':'+(minutes<10?'0':'')+minutes+':'+(seconds<10?'0':'')+seconds;
  }
  function currentClipAudio() {
    var tracks=playerInfo && playerInfo.audioTracks || [], current, nativeIndex=null, found=null, i, j;
    if (tracks.length===1) { return tracks[0].index; }
    current=playerAdapter && playerAdapter.getCurrentTracks();
    if (!current || !current.ok) { return null; }
    for (i=0;i<current.tracks.length;i+=1) { if (current.tracks[i].type==='AUDIO') { if (nativeIndex!==null) { return null; } nativeIndex=current.tracks[i].index; } }
    if (nativeIndex===null) { return null; }
    for (j=0;j<tracks.length;j+=1) { if (nativeAudioIndex(tracks[j])===nativeIndex) { if (found!==null) { return null; } found=tracks[j].index; } }
    return found;
  }
  function renderClipSelection() {
    var s=clipSelection.snapshot(), start=s.start===null?0:s.start, end=s.end===null?s.position:s.end;
    document.getElementById('clip-position').textContent=clipTime(s.position)+' / '+clipTime(s.duration);
    document.getElementById('clip-start').textContent='Start '+(s.start===null?'–':clipTime(s.start));
    document.getElementById('clip-end').textContent='Ende '+(s.end===null?'–':clipTime(s.end));
    document.getElementById('clip-length').textContent=s.end!==null?clipTime(s.end-s.start):'';
    document.getElementById('clip-cursor').style.left=(100*s.position/s.duration)+'%';
    document.getElementById('clip-range').style.left=(100*Math.min(start,end)/s.duration)+'%';
    document.getElementById('clip-range').style.width=(s.start===null?0:100*Math.abs(end-start)/s.duration)+'%';
    document.getElementById('clip-mark').textContent=s.start===null?'Start setzen':(s.end===null?'Ende setzen':'Neu markieren');
    document.getElementById('clip-save').style.display=s.ready?'inline-block':'none';
  }
  function seekClipPosition() {
    var pos;
    clipSeekTimer=null;
    if (!clipSelection || !playerController || !playerAdapter || clipSeekPending || playerController.getState()!=='paused') { return; }
    pos=clipSelection.snapshot().position;
    if (Math.abs(playerAdapter.getPosition()-pos)<0.1) { clipSeekDirty=false; document.getElementById('clip-status').textContent=''; return; }
    clipSeekDirty=false; clipSeekPending=true; document.getElementById('clip-status').textContent='Position wird geladen …';
    if (!playerController.seek(Math.max(0.05,Math.min(playerAdapter.getDuration()-0.05,pos)))) { clipSeekPending=false; document.getElementById('clip-status').textContent='Position nicht verfügbar'; }
  }
  function restoreClipPosition() {
    if (!clipRestorePending || !playerController || !playerAdapter || clipSeekPending || playerController.getState()!=='paused') { return; }
    if (clipRestorePending===2 || Math.abs(playerAdapter.getPosition()-clipOriginalPosition)<0.1) { clipRestorePending=false; playerReportsSuppressed=false; return; }
    clipRestorePending=2;
    if (!playerController.seek(Math.max(0.05,Math.min(playerAdapter.getDuration()-0.05,clipOriginalPosition)))) { clipRestorePending=false; document.getElementById('player-status').textContent='Position konnte nicht wiederhergestellt werden.'; }
  }
  function closeClipSelection() {
    if (!clipSelection) { return; }
    clipSelection=null; clipSeekDirty=false;
    if (clipSeekTimer!==null) { window.clearTimeout(clipSeekTimer); clipSeekTimer=null; }
    document.getElementById('clip-panel').style.display='none';
    clipRestorePending=1; focusElement(document.getElementById('clip-entry')); restoreClipPosition();
  }
  function openClipSelection() {
    var duration, position;
    if (!playerController || playerController.getState()!=='paused' || !playerInfo || playerIsTrailer || playerIsClip) { return; }
    if (playerInfo.playMethod!=='DirectPlay') { document.getElementById('player-status').textContent='Clips nur bei Direktwiedergabe verfügbar.'; return; }
    if (playerResumePending || clipRestorePending || !window.SMAIRYS_CLIP_SELECTION) { document.getElementById('player-status').textContent='Clip noch nicht verfügbar.'; return; }
    duration=playerAdapter.getDuration();position=playerAdapter.getPosition();
    if (duration<=1 || !isFinite(position) || position<0 || position>duration) { document.getElementById('player-status').textContent='Clipposition nicht verfügbar.'; return; }
    clipOriginalPosition=position; playerReportsSuppressed=true; clipSelection=window.SMAIRYS_CLIP_SELECTION.create(duration,position);
    document.getElementById('clip-status').textContent=''; document.getElementById('clip-panel').style.display='block'; renderClipSelection(); focusElement(document.getElementById('clip-mark'));
  }
  function saveClip() {
    var state, audio, item, source, selection=clipSelection, version=playerRevision, client=jellyfin;
    if (!clipSelection || clipSeekPending || clipSeekDirty || !playerController || playerController.getState()!=='paused' || !playerInfo || clipCreateRequest) { return; }
    state=clipSelection.snapshot();audio=currentClipAudio();item=playerInfo.itemId;source=playerInfo.mediaSourceId;
    if (!state.ready) { return; }
    if (audio===null) { document.getElementById('clip-status').textContent='Tonspur nicht eindeutig.'; return; }
    document.getElementById('clip-status').textContent='Clip wird vorbereitet …';
    clipCreateRequest=clipCall('create',{itemId:item,mediaSourceId:source,audioIndex:audio,start:state.start,end:state.end},function(error,data){
      clipCreateRequest=null;
      if (client!==jellyfin || !isConnected()) { return; }
      if (error || !data || typeof data.id !== 'string' || !data.id) {
        if (clipSelection === selection && playerRevision === version && modal === 'player') {
          document.getElementById('clip-status').textContent = error && error.type === 'http' && error.status < 500 ?
            'Clip konnte nicht erstellt werden.' : 'Speichern nicht bestätigt. Unter „Meine Clips“ prüfen oder erneut versuchen.';
        }
        return;
      }
      watchClipJob(item, data.id);
      if(clipSelection===selection && playerRevision===version && modal==='player'){document.getElementById('clip-status').textContent='Clip wird erstellt.';closeClipSelection();document.getElementById('player-status').textContent='Clip wird erstellt.';}
    });
  }
  function clearClipJobs() {
    var jobs = clipJobs;
    clipJobs = Object.create(null);
    Object.keys(jobs).forEach(function (id) {
      window.clearTimeout(jobs[id].timer);
      if (jobs[id].request) { jobs[id].request.abort(); }
    });
  }

  function watchClipJob(item, id) {
    if (clipJobs[id]) { return; }
    var job = { item: item, deadline: Date.now() + 15 * 60 * 1000, errors: 0 };
    clipJobs[id] = job;
    function poll() {
      if (clipJobs[id] !== job || !isConnected()) { return; }
      job.request = clipCall('status', {itemId:item,id:id}, function (error, data) {
        if (clipJobs[id] !== job) { return; }
        job.request = null;
        var state = data && data.state;
        job.errors = error || !data ? job.errors + 1 : 0;
        if (state !== 'failed' && state !== 'ready' && job.errors < 4 && Date.now() < job.deadline) {
          job.timer = window.setTimeout(poll, 4000);
          return;
        }
        delete clipJobs[id];
        var message = state === 'ready' ? 'Clip gespeichert.' :
          (state === 'failed' ? 'Clip konnte nicht erstellt werden.' : 'Clipstatus nicht verfügbar. Unter „Meine Clips“ prüfen.');
        if (modal === 'player' && activeMovieId === item && !clipSelection) {
          document.getElementById('player-status').textContent = message;
        } else if (modal === 'clip-list' && activeMovieId === item) {
          if (state === 'ready' && !document.getElementById('clip-list-items').firstChild) { openClipList(); }
          else { document.getElementById('clip-list-status').textContent = message; }
        }
      });
    }
    job.timer = window.setTimeout(poll, 2000);
  }
  function closeClipList() {
    clipListRevision+=1; if (clipRequest) { clipRequest.abort(); clipRequest=null; }
    document.getElementById('clip-list-view').style.display='none'; modal='detail'; focusElement(document.getElementById('detail-clips'));
  }
  function openClipList() {
    var revision=++clipListRevision, item=activeMovieId;
    if (!isConnected() || !item) { return; }
    modal='clip-list'; document.getElementById('clip-list-view').style.display='block';
    document.getElementById('clip-list-items').textContent=''; document.getElementById('clip-list-status').textContent='Wird geladen …'; focusElement(document.getElementById('clip-list-back'));
    clipRequest=clipCall('list',{itemId:item},function(error,data){
      var list=document.getElementById('clip-list-items'),i,button;
      if (modal!=='clip-list' || revision!==clipListRevision || item!==activeMovieId) { return; }
      clipRequest=null;
      if (error || !Array.isArray(data)) { document.getElementById('clip-list-status').textContent='Clips nicht verfügbar.'; return; }
      var pending = Object.keys(clipJobs).some(function (id) { return clipJobs[id].item === item; });
      document.getElementById('clip-list-status').textContent=data.length?'':(pending?'Clip wird erstellt …':'Noch keine Clips.');
      for(i=0;i<data.length && i<100;i+=1) { button=document.createElement('button');button.type='button';button.className='collection-actor-result';button.setAttribute('data-zone','clip-list');button.setAttribute('data-action','clip-play');button.setAttribute('data-clip-id',data[i].id);button.textContent='Clip '+(i+1)+' · '+clipTime(data[i].start)+' · '+clipTime(data[i].duration);list.appendChild(button); }
      if (list.firstChild) { focusElement(list.firstChild); }
    });
  }
  function playPersonalClip(id) {
    if (updater && updater.busy()) { return; }
    var revision=clipListRevision,item=activeMovieId,base=clipBase();
    if (clipRequest || !id || !base) { return; }
    document.getElementById('clip-list-status').textContent='Wird geladen …';
    clipRequest=clipCall('ticket',{itemId:item,id:id},function(error,data){
      var api=window.webapis && window.webapis.avplay,version;
      if (modal!=='clip-list' || revision!==clipListRevision) { return; }
      clipRequest=null;
      if (error || !data || !/^[A-Za-z0-9_-]{43}$/.test(data.ticket || '') || !api) { document.getElementById('clip-list-status').textContent='Clip nicht verfügbar.'; return; }
      document.getElementById('clip-list-view').style.display='none'; modal='player';playerIsClip=true;playerIsTrailer=false;playerReportsSuppressed=true;
      document.getElementById('player-audio').style.display='none';document.getElementById('player-text').style.display='none';
      document.getElementById('player-title').textContent='Clip · '+document.getElementById('detail-title').textContent;document.getElementById('player-status').textContent='Wird geladen …';document.getElementById('player-view').style.display='block';playerControls();focusElement(document.getElementById('player-toggle'));version=++playerRevision;
      try {
        playerAdapter = window.SMAIRYS_AVPLAY.create(api);
        playerController = window.SMAIRYS_PLAYBACK.createController(playerAdapter);
        playerController.subscribe(function (event) {
          if (version !== playerRevision || modal !== 'player') { return; }
          if (event.state === 'playing' || event.state === 'paused') {
            if (timelineSeekPending && startQueuedPlayerSeek()) { return; }
            document.getElementById('player-status').textContent = event.state === 'playing' ? 'Wiedergabe' : 'Pausiert';
            document.getElementById('player-toggle').textContent = event.state === 'playing' ? 'Pause' : 'Fortsetzen';
            playerControls();
          } else if (event.state === 'error') {
            resetPlayerSeek();
            document.getElementById('player-status').textContent = 'Wiedergabe fehlgeschlagen.';
            playerControls();
          } else if (event.state === 'stopped') { stopPlayer(); }
        });
        playerController.load(base + '/api/tv/clips/content/' + data.ticket);
      } catch (ignore) { document.getElementById('player-status').textContent = 'Wiedergabe nicht verfügbar.'; }
    });
  }

  function trackLanguage(language) {
    var code = String(language || '').toLowerCase().replace(/_/g, '-').split('-')[0];
    if (code === 'de' || code === 'deu' || code === 'ger') { return 'Deutsch'; }
    if (code === 'en' || code === 'eng') { return 'Englisch'; }
    return code ? code.toUpperCase() : 'Unbekannt';
  }

  function nativeAudioIndex(choice) {
    var result, nativeTracks = [], server, seen = {}, i, code, other, matches = [];
    if (!playerInfo || playerInfo.playMethod !== 'DirectPlay' || !playerAdapter || !choice) { return null; }
    server = playerInfo.audioTracks || [];
    result = playerAdapter.getTracks();
    if (!result.ok) { return null; }
    for (i = 0; i < result.tracks.length; i += 1) {
      if (result.tracks[i].type === 'AUDIO') {
        other = result.tracks[i];
        if (seen[other.index]) { return null; }
        seen[other.index] = true; nativeTracks.push(other);
      }
    }
    code = trackLanguage(choice.language);
    if (code !== 'Unbekannt') {
      for (i = 0; i < server.length; i += 1) { if (trackLanguage(server[i].language) === code) { matches.push(server[i]); } }
      if (matches.length === 1) {
        matches = [];
        for (i = 0; i < nativeTracks.length; i += 1) { if (trackLanguage(nativeTracks[i].language) === code) { matches.push(nativeTracks[i]); } }
        if (matches.length === 1) { return matches[0].index; }
      }
    }
    if (nativeTracks.length !== server.length) { return null; }
    seen = {};
    for (i = 0; i < server.length; i += 1) {
      if (seen[server[i].index]) { return null; }
      seen[server[i].index] = true;
      code = trackLanguage(server[i].language); other = trackLanguage(nativeTracks[i].language);
      if (code !== 'Unbekannt' && other !== 'Unbekannt' && code !== other) { return null; }
    }
    for (i = 0; i < server.length; i += 1) { if (server[i].index === choice.index) { return nativeTracks[i].index; } }
    return null;
  }

  function clearSubtitle() {
    if (subtitleTimer !== null) { window.clearTimeout(subtitleTimer); subtitleTimer = null; }
    document.getElementById('player-subtitle').textContent = '';
    document.getElementById('player-subtitle').style.display = 'none';
  }

  function stopServerSubtitle() {
    if (subtitlePoll !== null) { window.clearInterval(subtitlePoll); subtitlePoll = null; }
    removeClass(document.getElementById('player-subtitle'), 'is-server-subtitle');
    subtitleCues = null; subtitleServerIndex = null; clearSubtitle();
  }

  function showServerSubtitles(index, cues) {
    stopServerSubtitle();
    subtitleCues = cues; subtitleServerIndex = index; subtitleEnabled = true;
    addClass(document.getElementById('player-subtitle'), 'is-server-subtitle');
    updateServerSubtitle();
    subtitlePoll = window.setInterval(updateServerSubtitle, 250);
  }

  function parseSubtitleTime(value) {
    var parts = value.split(':');
    if ((parts.length !== 2 && parts.length !== 3) || !/^\d{2}\.\d{3}$/.test(parts[parts.length - 1]) || !/^\d{2}$/.test(parts[parts.length - 2]) || (parts.length === 3 && !/^\d{2,}$/.test(parts[0]))) { return NaN; }
    return Number(parts[parts.length - 1]) + Number(parts[parts.length - 2]) * 60 + (parts.length === 3 ? Number(parts[0]) * 3600 : 0);
  }

  function parseSubtitleCues(data) {
    var lines = data.replace(/\r\n?/g, '\n').split('\n'), cues = [], i, match, start, end, text, lastStart = -1;
    for (i = 0; i < lines.length; i += 1) {
      match = /^(\d{2,}:\d{2}(?::\d{2})?\.\d{3})\s+-->\s+(\d{2,}:\d{2}(?::\d{2})?\.\d{3})(?:\s.*)?$/.exec(lines[i]);
      if (!match) { continue; }
      start = parseSubtitleTime(match[1]); end = parseSubtitleTime(match[2]); text = '';
      while (++i < lines.length && lines[i] !== '') { text += (text ? '\n' : '') + lines[i]; }
      if (!isFinite(start) || !isFinite(end) || end <= start || start < lastStart || cues.length >= 10000) { continue; }
      text = text.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').substring(0, 3000);
      cues.push({ start: start, end: end, text: text }); lastStart = start;
    }
    return cues;
  }

  function updateServerSubtitle() {
    var position, low = 0, high, mid, cue, target;
    var state = playerController ? playerController.getState() : '';
    if (!subtitleCues || !playerAdapter || playerResumePending || playerAwaitingClock ||
        (state !== 'playing' && state !== 'paused')) { clearSubtitle(); return; }
    position = playerAdapter.getPosition(); high = subtitleCues.length - 1;
    while (low <= high) { mid = Math.floor((low + high) / 2); if (subtitleCues[mid].start <= position) { low = mid + 1; } else { high = mid - 1; } }
    cue = high >= 0 ? subtitleCues[high] : null;
    target = document.getElementById('player-subtitle');
    if (cue && position < cue.end) {
      if (target.textContent !== cue.text) { target.textContent = cue.text; }
      target.style.display = 'block';
    } else { clearSubtitle(); }
  }

  function closeTrackMenu() {
    var previous = playerTrackMenu;
    if (playerRequest) { playerRequest.abort(); playerRequest = null; }
    playerTrackMenu = ''; playerTrackChoices = [];
    document.getElementById('track-menu').style.display = 'none';
    playerControls();
    focusElement(document.getElementById(previous === 'TEXT' ? 'player-text' : 'player-audio'));
  }

  function openTrackMenu(type) {
    var result;
    var list = document.getElementById('track-list');
    var status = document.getElementById('track-status');
    var current;
    var active = {};
    var i, track, button, nativeIndex, selected, n, trackAvailable, trackLabel;
    if (!playerAdapter || !playerController || (playerController.getState() !== 'playing' && playerController.getState() !== 'paused')) { return; }
    playerTrackMenu = type; playerTrackChoices = [];
    document.querySelector('.player-controls').style.display = 'none';
    if (playerHideTimer !== null) { window.clearTimeout(playerHideTimer); playerHideTimer = null; }
    document.getElementById('track-menu').style.display = 'block';
    document.getElementById('track-title').textContent = type === 'AUDIO' ? 'Ton' : 'Untertitel';
    while (list.firstChild) { list.removeChild(list.firstChild); }
    if (type === 'AUDIO' && playerInfo && playerInfo.audioTracks && playerInfo.audioTracks.length && jellyfin && typeof jellyfin.selectAudio === 'function') {
      for (i = 0; i < playerInfo.audioTracks.length; i += 1) {
        track = playerInfo.audioTracks[i]; playerTrackChoices.push(track);
        button = document.createElement('button'); button.type = 'button'; button.className = 'track-option';
        button.setAttribute('data-zone', 'tracks'); button.setAttribute('data-action', 'server-audio-select'); button.setAttribute('data-track-index', String(track.index));
        nativeIndex = nativeAudioIndex(track); current = playerAdapter.getCurrentTracks(); selected = false;
        if (nativeIndex !== null && current.ok) { for (n = 0; n < current.tracks.length; n += 1) { if (current.tracks[n].type === 'AUDIO' && current.tracks[n].index === nativeIndex) { selected = true; } } }
        if (playerInfo.playMethod === 'Transcode' && playerInfo.audioStreamIndex === track.index) { selected = true; }
        button.textContent = (track.title || trackLanguage(track.language)) + ' · ' + (i + 1) + (nativeIndex === null ? ' · Neustart' : '') + (selected ? ' ✓' : ''); list.appendChild(button);
      }
      status.textContent = 'Nicht zuordenbare Spuren starten die Wiedergabe von vorn.';
      list.scrollTop = 0; focusElement(list.querySelector('[data-zone="tracks"]')); return;
    }
    result = playerAdapter.getTracks(); current = playerAdapter.getCurrentTracks();
    if (current.ok) { for (i = 0; i < current.tracks.length; i += 1) { if (current.tracks[i].type === type) { active[current.tracks[i].index] = true; } } }
    if (type === 'TEXT') {
      button = document.createElement('button'); button.type = 'button'; button.className = 'track-option'; button.setAttribute('data-zone', 'tracks'); button.setAttribute('data-action', 'track-off'); button.textContent = subtitleEnabled ? 'Aus' : 'Aus ✓'; list.appendChild(button);
    }
    if (type === 'TEXT' && playerInfo && playerInfo.subtitleTracks && jellyfin && typeof jellyfin.subtitleText === 'function') {
      for (i = 0; i < playerInfo.subtitleTracks.length; i += 1) {
        track = playerInfo.subtitleTracks[i];
        if (!track.text) { continue; }
        trackAvailable = playerInfo.playMethod === 'DirectPlay' || (playerInfo.fullHlsSubtitleClock && track.external);
        trackLabel = trackLanguage(track.language);
        trackLabel = track.forced && trackLabel === 'Deutsch' ? 'Deutsch · Fremdsprachige Szenen' : (track.title || trackLabel);
        if (trackAvailable) { playerTrackChoices.push({ type: 'SERVER_TEXT', index: track.index }); }
        button = document.createElement('button'); button.type = 'button'; button.className = 'track-option';
        button.setAttribute('data-zone', 'tracks'); button.setAttribute('data-action', 'server-text-select'); button.setAttribute('data-track-index', String(track.index));
        if (!trackAvailable) { button.disabled = true; button.removeAttribute('data-zone'); }
        button.textContent = trackLabel + (!trackAvailable ? ' · hier nicht verfügbar' : (subtitleServerIndex === track.index ? ' ✓' : '')); list.appendChild(button);
      }
    }
    if (result.ok) {
      for (i = 0; i < result.tracks.length; i += 1) {
        track = result.tracks[i]; if (track.type !== type) { continue; }
        playerTrackChoices.push(track);
        button = document.createElement('button'); button.type = 'button'; button.className = 'track-option';
        button.setAttribute('data-zone', 'tracks'); button.setAttribute('data-action', 'track-select'); button.setAttribute('data-track-index', String(track.index));
        button.textContent = trackLanguage(track.language) + ' · ' + (playerTrackChoices.length) + (active[track.index] && (type !== 'TEXT' || (subtitleEnabled && subtitleServerIndex === null)) ? ' ✓' : ''); list.appendChild(button);
      }
    }
    status.textContent = !result.ok && !playerTrackChoices.length ? 'Spuren sind hier nicht verfügbar.' : (!playerTrackChoices.length ? (type === 'TEXT' ? 'Keine auswählbaren Textspuren. Bilduntertitel werden noch nicht unterstützt.' : 'Keine auswählbaren Spuren.') : (type === 'AUDIO' && playerController.getState() === 'paused' ? 'Zum Wechseln die Wiedergabe fortsetzen.' : ''));
    list.scrollTop = 0;
    focusElement(list.querySelector('[data-zone="tracks"]') || document.querySelector('#track-menu [data-action="tracks-close"]'));
  }

  function preferGermanAudio() {
    var result, i, chosen = null, index, count = 0;
    if (playerLanguageApplied || !playerAdapter || !playerInfo || playerInfo.playMethod !== 'DirectPlay') { return; }
    if (!playerInfo.audioTracks || !playerInfo.audioTracks.length) {
      result = playerAdapter.getTracks();
      if (!result.ok || !result.tracks.length) { return; }
      for (i = 0; i < result.tracks.length; i += 1) {
        if (result.tracks[i].type === 'AUDIO') {
          count += 1;
          if (trackLanguage(result.tracks[i].language) === 'Deutsch') {
            if (chosen) { playerLanguageApplied = true; return; }
            chosen = result.tracks[i];
          }
        }
      }
      if (!count) { return; }
      if (!chosen) { playerLanguageApplied = true; return; }
      index = chosen.index;
    } else {
    for (i = 0; i < playerInfo.audioTracks.length; i += 1) {
      if (trackLanguage(playerInfo.audioTracks[i].language) === 'Deutsch') {
        if (chosen) { playerLanguageApplied = true; return; }
        chosen = playerInfo.audioTracks[i];
      }
    }
    if (!chosen) { playerLanguageApplied = true; return; }
    index = nativeAudioIndex(chosen);
    if (index === null) { return; }
    }
    // Some TVs report a selected track without applying it; explicitly select it once.
    if (playerAdapter.selectTrack('AUDIO', index).ok) { playerLanguageApplied = true; }
  }

  function canRetryPlayerReport(entry, firstLater) {
    var i;
    if (entry.kind === 'progress') { return playerReports.length === firstLater; }
    if (entry.kind !== 'stopped') { return false; }
    // A different movie still needs this final position. A new play of the
    // same movie supersedes it and must never be overwritten by a late retry.
    for (i = firstLater; i < playerReports.length; i += 1) {
      if (playerReports[i].info.itemId === entry.info.itemId) { return false; }
    }
    return true;
  }

  function sendPlayerReports() {
    var entry;
    var revision;
    var retryDelay;
    if (playerReportRequest) { return; }
    while (playerReports.length) {
      entry = playerReports[0];
      if (entry.client === jellyfin && entry.client.isAuthenticated() &&
          (!entry.retries || (canRetryPlayerReport(entry, 1) && Date.now() < entry.retryUntil))) { break; }
      playerReports.shift();
      if (playerReportTimer !== null) { window.clearTimeout(playerReportTimer); playerReportTimer = null; }
    }
    if (playerReportTimer !== null || !playerReports.length) { return; }
    entry = playerReports.shift();
    revision = playerReportRevision;
    playerReportRequest = entry.client.reportPlayback(entry.kind, entry.info, entry.position, entry.paused, function (error) {
      if (revision !== playerReportRevision) { return; }
      playerReportRequest = null;
      retryDelay = playerReportRetryDelays[entry.retries];
      if (error && entry.client === jellyfin && entry.client.isAuthenticated() && canRetryPlayerReport(entry, 0) &&
          retryDelay && Date.now() + retryDelay < entry.retryUntil &&
          (error.type === 'network' || error.type === 'timeout' || error.status === 502 || error.status === 503 || error.status === 504)) {
        entry.retries += 1;
        playerReports.unshift(entry);
        playerReportTimer = window.setTimeout(function () {
          if (revision !== playerReportRevision) { return; }
          playerReportTimer = null;
          sendPlayerReports();
        }, retryDelay);
        return;
      }
      if (!error && entry.kind === 'stopped' && entry.client === jellyfin) {
        homeDirty = true;
        filmBrowseDirty = true;
        if (page === 'start' && !modal) { refreshHome(); }
        if (page === 'sammlungen' && collectionId) { updateCollectionNext(true); }
      }
      sendPlayerReports();
    });
  }

  function reportPlayer(kind) {
    if (playerReportsSuppressed || playerResumePending || !playerStarted || !playerInfo || !jellyfin || !jellyfin.isAuthenticated()) { return; }
    if (playerAdapter && playerController && playerController.getState() !== 'seeking') { playerPosition = playerAdapter.getPosition(); }
    if (kind === 'stopped') { previewCache = null; }
    var paused = !!(playerController && playerController.getState() === 'paused');
    var last = playerReports[playerReports.length - 1];
    if (kind === 'progress' && last && last.kind === 'progress' && !last.retries && last.client === jellyfin &&
        last.info === playerInfo && last.paused === paused) {
      last.position = playerPosition;
      last.retryUntil = Date.now() + 30000;
    } else {
      playerReports.push({ client: jellyfin, kind: kind, info: playerInfo, position: playerPosition, paused: paused,
        retries: 0, retryUntil: Date.now() + 30000 });
    }
    sendPlayerReports();
  }

  function clearPlayerLoadDeadline() {
    if (playerLoadDeadline !== null) { window.clearTimeout(playerLoadDeadline); playerLoadDeadline = null; }
  }

  function disposePlayerController() {
    var controller = playerController;
    playerController = null;
    if (controller) { controller.dispose(); }
  }

  function finishPlayerMeasurement(outcome) {
    if (!playerMeasurement) { return; }
    ['details', 'source', 'start', 'clock', 'buffer', 'seek'].forEach(function (phase) {
      playerMeasurement.end(phase, outcome);
    });
    playerMeasurement = null;
  }

  function measurementOutcome(error) {
    if (!error) { return 'unavailable'; }
    if (error.type === 'open') { return 'network'; }
    return ['timeout', 'network', 'unauthorized', 'parse', 'http'].indexOf(error.type) >= 0 ? error.type : 'unavailable';
  }

  function showPlayerLoading(visible) {
    document.getElementById('player-loading').hidden = !visible;
  }

  function clearPlayerClockDeadline() {
    if (playerClockDeadline !== null) { window.clearTimeout(playerClockDeadline); playerClockDeadline = null; }
  }

  function updatePlayerRetryControls() {
    var forward = document.getElementById('player-forward');
    var canRestart = playerRetry && playerRetry.position > 0 && !playerRetry.trailer;
    ['player-back', 'player-audio', 'player-text', 'player-timeline'].forEach(function (id) {
      document.getElementById(id).style.display = playerRetry ? 'none' : '';
    });
    forward.style.display = playerRetry && !canRestart ? 'none' : '';
    forward.textContent = canRestart ? 'Von Anfang an' : '+10 s';
    forward.setAttribute('data-action', canRestart ? 'player-restart' : 'player-forward');
  }

  function offerPlayerRetry(text, allowAlternate) {
    var resume = playerStarted ? playerPosition : (playerDetails ? playerResumeTarget : null);
    var switchToHls = !!(tizen9Player && allowAlternate && playerInfo && playerInfo.playMethod === 'DirectPlay');
    finishPlayerMeasurement('unavailable');
    clearPlayerLoadDeadline();
    clearPlayerClockDeadline(); playerAwaitingClock = false; showPlayerLoading(false);
    resetPlayerSeek();
    stopServerSubtitle();
    playerRetry = { trailer: playerIsTrailer, position: resume, forceHls: playerForceHls || switchToHls, details: playerDetails };
    if (playerTrackMenu) { closeTrackMenu(); }
    updatePlayerRetryControls();
    document.getElementById('player-status').textContent = text;
    document.getElementById('player-toggle').textContent = switchToHls ? 'Alternativ starten' : 'Erneut versuchen';
    playerControls(); focusElement(document.getElementById('player-toggle'));
  }

  function reopenMovieAfterSeek(plan, position) {
    if (updater && updater.busy()) { return false; }
    playerPosition = plan.checkpoint.position;
    disposePlayerController();
    stopPlayer();
    recommendationOnPlayback = plan.recommendation;
    startPlayer(false, plan.details, { position: position, forceHls: plan.forceHls, seekRecovery: plan });
    return modal === 'player';
  }

  function recoverMovieSeek() {
    if (!playerStarted || !playerInfo || !playerDetails || playerIsTrailer || playerIsClip ||
        clipSelection || clipRestorePending || playerSeekTarget === null || !playerSeekCheckpoint) { return false; }
    var target = playerNextSeek !== null ? playerNextSeek : playerSeekTarget;
    return reopenMovieAfterSeek({
      target: target, atCheckpoint: false, checkpoint: playerSeekCheckpoint,
      details: playerDetails, forceHls: playerForceHls, recommendation: recommendationOnPlayback,
      sourceId: playerInfo.mediaSourceId, subtitleIndex: subtitleServerIndex, cues: subtitleCues
    }, target);
  }

  function failPlayerResume() {
    var plan = playerSeekRecovery;
    if (plan && !plan.atCheckpoint && Math.abs(plan.target - plan.checkpoint.position) >= 0.05) {
      plan.atCheckpoint = true;
      if (reopenMovieAfterSeek(plan, plan.checkpoint.position)) { return; }
    }
    disposePlayerController();
    offerPlayerRetry('Fortsetzen fehlgeschlagen.', true);
  }

  function playbackSourceMessage(error) {
    if (error && error.type === 'timeout') { return 'Jellyfin antwortet zu langsam.'; }
    if (error && (error.type === 'network' || error.type === 'open')) { return 'Verbindung zu Jellyfin unterbrochen.'; }
    if (error && error.status === 403) { return 'Jellyfin hat den Zugriff auf den Film verweigert.'; }
    if (error && error.status === 404) { return 'Der Film ist in Jellyfin nicht verfügbar.'; }
    if (error && error.type === 'http' && error.status >= 500) { return 'Jellyfin meldet einen Serverfehler (' + error.status + ').'; }
    if (error && error.type === 'parse') { return 'Videoantwort von Jellyfin konnte nicht gelesen werden.'; }
    return 'Jellyfin bietet keine passende Videoquelle an.';
  }

  function startPlayerDeadline(version, state) {
    clearPlayerLoadDeadline();
    playerLoadDeadline = window.setTimeout(function () {
      playerLoadDeadline = null;
      if (version !== playerRevision || modal !== 'player' || !playerController || playerController.getState() !== state) { return; }
      if (playerResumePending && playerResumeSeekStarted) {
        finishPlayerMeasurement('timeout');
        failPlayerResume();
        return;
      }
      if (state === 'seeking' || (state === 'buffering' && playerSeekTarget !== null)) {
        finishPlayerMeasurement('timeout');
        if (recoverMovieSeek()) { return; }
        disposePlayerController();
        offerPlayerRetry('Der Sprung hat zu lange gedauert.', true);
        return;
      }
      finishPlayerMeasurement('timeout');
      disposePlayerController();
      offerPlayerRetry(state === 'preparing' ? 'Video startet nicht.' : 'Video lädt zu lange nach.', true);
    }, state === 'buffering' ? 25000 : (state === 'preparing' ? 24000 : 18000));
  }

  function returnFromPlayer() {
    var pending = recommendationOnPlayback;
    stopPlayer();
    if (!pending || pending.client !== jellyfin || modal !== 'detail') { return; }
    closeDetail();
    if (pending.trail) { openConnection(); }
    if (pending.originFocus && isDisplayed(pending.originFocus)) { focusElement(pending.originFocus); }
    showRecommendation(pending.item);
    recommendationView.trail = pending.trail;
    recStatus('Wiedergabe noch nicht gestartet.');
    recNode('play-label').textContent = 'Erneut versuchen';
    recheckOpenRecommendation(recommendationView);
  }

  function stopPlayer() {
    recommendationOnPlayback = null;
    var returnToTrailer = playerIsTrailer;
    var returnToClips = playerIsClip;
    playerRevision += 1;
    finishPlayerMeasurement('abort');
    clearPlayerLoadDeadline();
    clearPlayerClockDeadline();
    playerRetry = null;
    updatePlayerRetryControls();
    playerAwaitingClock = false;
    resetPlayerSeek();
    showPlayerLoading(false);
    if (playerTimelineTimer !== null) { window.clearInterval(playerTimelineTimer); playerTimelineTimer = null; }
    document.getElementById('player-exit').style.display = 'none';
    stopFastSeek();
    if (clipSeekTimer!==null) { window.clearTimeout(clipSeekTimer); clipSeekTimer=null; }
    clipSelection=null; clipRestorePending=false; clipSeekPending=false; clipSeekDirty=false;
    document.getElementById('clip-panel').style.display='none';document.getElementById('clip-entry').style.display='none';
    if (playerRequest) { playerRequest.abort(); playerRequest = null; }
    if (playerTimer !== null) { window.clearInterval(playerTimer); playerTimer = null; }
    if (playerHideTimer !== null) { window.clearTimeout(playerHideTimer); playerHideTimer = null; }
    reportPlayer('stopped');
    disposePlayerController();
    stopServerSubtitle(); subtitleEnabled = false; playerLanguageApplied = false; playerTrackMenu = ''; playerTrackChoices = [];
    document.getElementById('track-menu').style.display = 'none';
    playerAdapter = null; playerInfo = null; playerStarted = false; playerPosition = 0; playerResumePending = false; playerResumeTarget = 0; playerResumeSeekStarted = false; playerReportsSuppressed = false;
    playerIsTrailer = false; playerIsClip=false;
    playerDetails = null;
    playerSeekRecovery = null;
    playerForceHls = false;
    document.getElementById('player-audio').style.display='inline-block';document.getElementById('player-text').style.display='inline-block';
    document.getElementById('player-view').style.display = 'none';
    if (modal === 'player') { modal = 'detail'; focusElement(document.getElementById(returnToClips ? 'detail-clips' : (returnToTrailer && trailerId ? 'trailer-button' : 'play-button'))); }
  }

  function startPlayer(asTrailer, preparedDetail, recovery) {
    var version;
    var measure;
    var cacheAge;
    var detailRetried = false;
    var lastConfirmedPosition = null;
    var targetId = asTrailer === true ? trailerId : activeMovieId;
    var api = window.webapis && window.webapis.avplay;
    var title = document.getElementById('detail-title').textContent;
    if (!isConnected() || !targetId || playerRequest || playerController) { return; }
    if (updater && updater.busy()) {
      document.getElementById('detail-footnote').textContent = 'Smairys wird aktualisiert.';
      return;
    }
    if (!api || !window.SMAIRYS_AVPLAY || typeof jellyfin.playbackInfo !== 'function') {
      document.getElementById('detail-footnote').textContent = 'Wiedergabe auf diesem Gerät nicht verfügbar.'; return;
    }
    if (tizen9Player && !asTrailer && !preparedDetail && previewCache && previewCache.client === jellyfin &&
        previewCache.id === targetId && previewCache.details && !previewCache.playbackUsed) {
      cacheAge = Date.now() - previewCache.time;
      if (cacheAge >= 0 && cacheAge < homeCacheLifetime) {
        preparedDetail = previewCache.details;
        previewCache.playbackUsed = true;
      }
    }
    modal = 'player';
    playerSeekRecovery = recovery && recovery.seekRecovery ? recovery.seekRecovery : null;
    playerIsTrailer = asTrailer === true;
    playerIsClip = false;
    playerAwaitingClock = tizen9Player;
    playerForceHls = !!(tizen9Player && recovery && recovery.forceHls);
    measure = playerMeasurement = tizen9Player && !playerIsTrailer ? window.SMAIRYS_MEASUREMENT.start(playerForceHls) : null;
    if (measure) { measure.begin('clock'); }
    document.getElementById('player-title').textContent = playerIsTrailer ? 'Trailer · ' + title : title;
    document.getElementById('player-status').textContent = playerSeekRecovery ? 'Wiedergabe wird wieder verbunden …' : (tizen9Player ? 'Filmdaten werden geladen …' : 'Wird geladen …');
    showPlayerLoading(tizen9Player || !!playerSeekRecovery);
    document.getElementById('player-toggle').textContent = 'Pause';
    document.getElementById('player-view').style.display = 'block';
    playerControls(); focusElement(document.getElementById('player-toggle'));
    version = ++playerRevision;
    function startWithDetail(detailError, detail) {
      var outcome, retryTimer;
      if (version !== playerRevision || modal !== 'player') { return; }
      playerRequest = null;
      if (tizen9Player && detailError && !detailRetried && !playerIsTrailer) {
        outcome = measurementOutcome(detailError);
        if (outcome === 'network' || outcome === 'timeout' || (outcome === 'http' && detailError.status >= 500)) {
          detailRetried = true;
          retryTimer = window.setTimeout(function () {
            if (version === playerRevision && modal === 'player') { playerRequest = jellyfin.movieDetails(targetId, startWithDetail); }
          }, 500);
          playerRequest = { abort: function () { window.clearTimeout(retryTimer); } };
          return;
        }
      }
      if (measure) { measure.end('details', detailError || !detail ? measurementOutcome(detailError) : (preparedDetail ? 'cached' : 'ok')); }
      if (tizen9Player && detailError && detailError.type === 'unauthorized') { sessionExpired(); return; }
      if (detailError || !detail) {
        if (tizen9Player) { offerPlayerRetry('Filmdaten konnten nicht geladen werden.', false); }
        else { document.getElementById('player-status').textContent = 'Film konnte nicht geladen werden.'; }
        return;
      }
      playerDetails = playerIsTrailer ? null : detail;
      playerResumeTarget = playerIsTrailer ? 0 : (recovery && recovery.position !== null ? recovery.position : detail.resumeSeconds);
      playerResumePending = playerResumeTarget > 0;
      if (tizen9Player) {
        document.getElementById('player-status').textContent = 'Videoquelle wird geladen …';
        if (measure) { measure.begin('source'); }
      }
      playerRequest = jellyfin.playbackInfo(targetId, function (error, info) {
      if (version !== playerRevision || modal !== 'player') { return; }
      playerRequest = null;
      if (measure) { measure.end('source', error || !info ? measurementOutcome(error) : (info.playMethod === 'DirectPlay' ? 'direct' : 'hls')); }
      if (tizen9Player && error && error.type === 'unauthorized') { sessionExpired(); return; }
      if (error || !info) {
        if (tizen9Player || playerResumePending || recovery) { offerPlayerRetry(playbackSourceMessage(error), false); }
        else { document.getElementById('player-status').textContent = 'Film konnte nicht geladen werden.'; }
        return;
      }
      playerInfo = info;
      playerReportsSuppressed = playerIsTrailer;
      try {
        if (measure) { measure.begin('start'); }
        playerAdapter = window.SMAIRYS_AVPLAY.create(api, tizen9Player ? { resumeBufferSeconds: 12 } : null);
        playerAdapter.setSubtitleListener(function (duration, text) {
          var milliseconds;
          if (version !== playerRevision || modal !== 'player' || !subtitleEnabled || subtitleCues) { return; }
          clearSubtitle();
          document.getElementById('player-subtitle').textContent = text.substring(0, 3000);
          document.getElementById('player-subtitle').style.display = 'block';
          milliseconds = Number(duration);
          subtitleTimer = window.setTimeout(clearSubtitle, isFinite(milliseconds) && milliseconds > 0 ? Math.min(milliseconds, 30000) : 4000);
        });
        playerController = window.SMAIRYS_PLAYBACK.createController(playerAdapter);
        if (tizen9Player || recommendationOnPlayback) {
          playerAdapter.setProgressListener(function (position) {
            if (version !== playerRevision || modal !== 'player' || !playerController) { return; }
            if (!playerStarted || playerResumePending || seekRate || playerSeekTarget !== null || playerController.getState() !== 'playing') {
              lastConfirmedPosition = null;
              return;
            }
            if (lastConfirmedPosition !== null && position > lastConfirmedPosition) {
              if (recommendationOnPlayback && recommendationOnPlayback.client === jellyfin && recommendationOnPlayback.movieId === targetId) {
                recommendations.acknowledge(recommendationOnPlayback.id);
                recommendationOnPlayback = null;
              }
              if (playerAwaitingClock) {
                playerAwaitingClock = false;
                clearPlayerClockDeadline();
                if (measure) { measure.end('clock', 'ok'); }
                showPlayerLoading(false);
                document.getElementById('player-status').textContent = 'Wiedergabe';
                playerControls();
              }
              playerAdapter.setProgressListener(null);
            }
            lastConfirmedPosition = position;
          });
        }
        playerController.subscribe(function (event) {
          var settledRecovery, restoreIndex, restoreTrack, trackIndex;
          if (version !== playerRevision || modal !== 'player' || !playerController) { return; }
          clearPlayerLoadDeadline();
          if (event.error === 'seek-rejected') {
            if (playerResumePending) { failPlayerResume(); return; }
            playerSeekTarget = null;
            playerSeekCheckpoint = null;
            timelineSeekPending = playerNextSeek !== null;
          }
          if (measure && event.state !== 'error' && event.state !== 'stopped') {
            if (event.state === 'playing') { measure.end('start', 'ok'); }
            if (event.previous === 'buffering') { measure.end('buffer', 'ok'); }
            if (event.previous === 'seeking') { measure.end('seek', event.error ? 'unavailable' : 'ok'); }
            if (event.state === 'buffering') { measure.begin('buffer'); }
            if (event.state === 'seeking') { measure.begin('seek'); }
          }
          if (event.state === 'playing') {
            if (playerResumePending) {
              if (!playerResumeSeekStarted) {
                playerResumeSeekStarted = true;
                if (!playerController.seek(playerResumeTarget) && !playerRetry) { failPlayerResume(); }
                return;
              }
              if (event.previous !== 'seeking' && event.previous !== 'buffering') { return; }
              playerPosition = playerAdapter.getPosition();
              if (Math.abs(playerPosition - playerResumeTarget) > 10) {
                failPlayerResume();
                return;
              }
              playerResumePending = false;
            }
            settledRecovery = playerSeekRecovery;
            playerSeekRecovery = null;
            if (settledRecovery) {
              if (settledRecovery.checkpoint.paused) { playerAwaitingClock = false; clearPlayerClockDeadline(); }
              restoreIndex = settledRecovery.subtitleIndex;
              if (settledRecovery.cues && settledRecovery.sourceId === info.mediaSourceId) {
                for (trackIndex = 0; trackIndex < info.subtitleTracks.length; trackIndex += 1) {
                  restoreTrack = info.subtitleTracks[trackIndex];
                  if (restoreTrack.index === restoreIndex && restoreTrack.text &&
                      (info.playMethod === 'DirectPlay' || (info.fullHlsSubtitleClock && restoreTrack.external))) {
                    showServerSubtitles(restoreIndex, settledRecovery.cues);
                    break;
                  }
                }
              }
            }
            if (!clipSelection && !clipRestorePending && startQueuedPlayerSeek()) { return; }
            showPlayerLoading(playerAwaitingClock);
            if (playerAwaitingClock && playerClockDeadline === null) {
              playerClockDeadline = window.setTimeout(function () {
                playerClockDeadline = null;
                if (!playerAwaitingClock || version !== playerRevision || modal !== 'player') { return; }
                finishPlayerMeasurement('timeout');
                disposePlayerController();
                offerPlayerRetry('Video startet nicht.', true);
              }, 10000);
            }
            preferGermanAudio();
            document.getElementById('player-status').textContent = seekRate ? (seekDirection > 0 ? 'Vorspulen' : 'Zurückspulen') + ' · ' + (seekRate / 60) + ' Min. pro Sprung · OK stoppen' : (playerAwaitingClock ? 'Video wird gestartet …' : 'Wiedergabe');
            document.getElementById('player-toggle').textContent = 'Pause';
            if (!playerStarted) {
              playerStarted = true;
              if (!playerIsTrailer && !playerIsClip) { rememberPlayedCollection(playerInfo.itemId); }
              reportPlayer('start');
            }
            else if (!seekRate) { reportPlayer('progress'); }
            playerControls();
            if (settledRecovery && settledRecovery.checkpoint.paused) { playerController.pause(); }
          } else if (event.state === 'paused') {
            clearPlayerClockDeadline();
            lastConfirmedPosition = null;
            showPlayerLoading(false);
            if (!clipSelection && !clipRestorePending && startQueuedPlayerSeek()) { return; }
            if (clipSeekPending) {
              clipSeekPending=false;
              if (clipSelection && !clipSeekDirty) { var actual=playerAdapter.getPosition(), desired=clipSelection.snapshot().position; clipSelection.move(actual-desired); renderClipSelection(); document.getElementById('clip-status').textContent=''; }
              if (clipRestorePending) { restoreClipPosition(); }
              else if (clipSelection && clipSeekDirty) { if(clipSeekTimer!==null){window.clearTimeout(clipSeekTimer);}clipSeekTimer=window.setTimeout(seekClipPosition,150); }
            } else if (clipRestorePending) { restoreClipPosition(); }
            document.getElementById('player-status').textContent = seekRate ? (seekDirection > 0 ? 'Vorspulen' : 'Zurückspulen') + ' · ' + (seekRate / 60) + ' Min. pro Sprung · OK stoppen' : 'Pausiert';
            document.getElementById('player-toggle').textContent = 'Fortsetzen';
            if (!seekRate) { reportPlayer('progress'); } playerControls();
          } else if (event.state === 'buffering' || event.state === 'preparing' || event.state === 'seeking') {
            lastConfirmedPosition = null;
            if (tizen9Player) {
              clearPlayerClockDeadline();
              showPlayerLoading(true);
              document.getElementById('player-status').textContent = event.state === 'preparing' ? 'Video wird gestartet …' : (event.state === 'seeking' ? 'Springt zur gewählten Stelle …' : 'Video puffert …');
              startPlayerDeadline(version, event.state);
            } else {
              document.getElementById('player-status').textContent = playerSeekRecovery ? 'Wiedergabe wird wieder verbunden …' : 'Wird geladen …';
              if (playerResumePending || event.state === 'seeking' || event.previous === 'seeking' ||
                  (recovery && event.state === 'preparing')) { startPlayerDeadline(version, event.state); }
            }
          } else if (event.state === 'error') {
            stopFastSeek();
            if (playerResumePending) { failPlayerResume(); }
            else if (recoverMovieSeek()) { return; }
            else if (tizen9Player || recovery || playerStarted) {
              offerPlayerRetry(event.previous === 'seeking' || timelineSeekPending ? 'Sprung fehlgeschlagen.' : 'Wiedergabe fehlgeschlagen.', true);
            }
            else { resetPlayerSeek(); document.getElementById('player-status').textContent = 'Wiedergabe fehlgeschlagen.'; playerControls(); }
          } else if (event.state === 'stopped') {
            if (playerResumePending) { failPlayerResume(); }
            else if (event.previous === 'seeking' && playerSeekTarget !== null && playerAdapter.getDuration() - playerSeekTarget > 3 && recoverMovieSeek()) { return; }
            else { stopPlayer(); }
          }
        });
        playerController.load(info.url);
        if (version === playerRevision && playerController) {
          playerTimer = window.setInterval(function () {
            if (version !== playerRevision || !playerController || playerController.getState() !== 'playing' || seekRate) { return; }
            preferGermanAudio();
            reportPlayer('progress');
          }, 10000);
        }
      } catch (ignore) {
        if (tizen9Player || playerResumePending || recovery) { offerPlayerRetry('Wiedergabe nicht verfügbar.', true); }
        else { document.getElementById('player-status').textContent = 'Wiedergabe nicht verfügbar.'; }
      }
      }, null, tizen9Player ? { forceHls: playerForceHls, retryTransient: true } : null);
    }
    if (playerIsTrailer) { startWithDetail(null, { resumeSeconds: 0 }); }
    else if (preparedDetail) { startWithDetail(null, preparedDetail); }
    else { playerRequest = jellyfin.movieDetails(targetId, startWithDetail); }
  }

  function closeDetail() {
    var previousIndex;
    var cards;
    var i;
    cancelDetailRequests(); castRestoreId = ''; castRestoreRole = '';
    removeClass(document.querySelector('.detail-panel'), 'is-opening');
    document.getElementById('detail-modal').style.display = 'none';
    setDetailImages('', '');
    modal = '';
    if (page === 'start' && homeDirty) { focusElement(returnFocus || currentNav()); refreshHome(); return; }
    if (returnFocus && returnFocus === visibleCollectionNext()) { focusElement(returnFocus); return; }
    if (isConnected() && isMoviePage()) {
      cards = activeCards();
      for (i = 0; i < cards.length; i += 1) {
        if (cards[i].getAttribute('data-movie-id') === activeMovieId) { focusElement(cards[i]); if (favoriteListDirty && page === 'merkliste') { favoriteListDirty = false; abortMovies(); loadMovies(0, false, true); } return; }
      }
      focusElement(currentNav()); return;
    }
    if (page === 'merkliste') {
      previousIndex = indexOfNode(activeCards(), returnFocus);
      renderSection();
      cards = activeCards();
      for (i = 0; i < cards.length; i += 1) {
        if (cards[i].getAttribute('data-item') === String(activeItem)) { focusElement(cards[i]); return; }
      }
      focusElement(cards[Math.min(Math.max(previousIndex, 0), cards.length - 1)] || currentNav());
    }
    else { focusElement(returnFocus || currentNav()); }
  }

  function activate(element) {
    var action = element && element.getAttribute('data-action');
    var targetPage = element && element.getAttribute('data-page');
    if (updatePanelOpen) { if (action === 'update-dismiss') { closeUpdatePanel(); } return; }
    if (modal === 'recommendation') { recommendationAction(action, element); return; }
    if (action === 'recommendation-inbox' && recommendations && recommendations.enabled()) { openRecommendationInbox(); return; }
    if (action === 'recommendation-suggest' && recommendations && recommendations.enabled() && activeMovieId) { openRecommendationSender(); return; }
    if (element && element.id === 'player-timeline') {
      if (element.getAttribute('aria-disabled') === 'true') { return; }
      if (timelineScrubTarget !== null) { applyTimelineScrub(); return; }
    }
    if (modal === 'player' && seekRate) { stopFastSeek('Spulen beendet.'); return; }
    if (action === 'login-submit') { submitLogin(); }
    else if (action === 'login-server') { if (loginBusy) { return; } document.getElementById('login-server-input').value = serverInput.value; document.getElementById('login-server-box').style.display = 'block'; focusElement(document.getElementById('login-server-input')); }
    else if (action === 'login-server-save') { saveLoginServer(); }
    else if (action === 'login-qr-retry') { if (retryLoginQr) { retryLoginQr(); } else { startLoginQuick(); } }
    else if (targetPage === 'filme' && page === 'suche' && !searchActorId && !seriesContext) { closeDiscoverSearch(); }
    else if (targetPage) { setPage(targetPage); }
    else if (action === 'connection') { openConnection(); }
    else if (action === 'app-update' && updater && !modal) { updater.install(); }
    else if (action === 'close-connection') { closeConnection(); }
    else if (action === 'check') { checkServer(); }
    else if (action === 'phone-open' || action === 'phone-retry') { showPhoneConnection(); }
    else if (action === 'phone-done') { closePhoneView(); }
    else if (action === 'phone-stop') { if (phoneBridge) { phoneBridge.close(); phoneBridge = null; } phoneIdentity(''); phoneStatus('Verbindung getrennt.'); phoneActions(true, false); document.getElementById('phone-qr').style.display = 'none'; document.getElementById('phone-qr').removeAttribute('src'); }
    else if (action === 'quick-open' || action === 'quick-retry') { openQuickConnect(); }
    else if (action === 'quick-cancel') { closeAuth(); focusElement(document.getElementById('quick-open')); }
    else if (action === 'profile-switch') { switchProfile(element.getAttribute('data-profile-id')); }
    else if (action === 'auth-open' && isConnected()) {
      endSession(true);
      openAuth();
      document.getElementById('auth-user').value = '';
      document.getElementById('auth-password').value = '';
      focusElement(document.getElementById('auth-user'));
    }
    else if (action === 'auth-open') { openAuth(); }
    else if (action === 'settings-open') {
      showProfileRemoval(false);
      document.getElementById('profile-main').style.display = 'none';
      document.getElementById('settings-view').style.display = 'block';
      document.getElementById('connection-title').textContent = 'Einstellungen';
      focusElement(serverInput);
    }
    else if (action === 'settings-back') {
      cancelRequest('Verbindung abgebrochen.');
      document.getElementById('settings-view').style.display = 'none';
      document.getElementById('profile-main').style.display = 'block';
      document.getElementById('connection-title').textContent = 'Wer schaut gerade?';
      focusElement(document.getElementById('settings-open'));
    }
    else if (action === 'forget-profile') { showProfileRemoval(element.getAttribute('aria-expanded') !== 'true'); }
    else if (action === 'profile-remove') { signOutProfile(element.getAttribute('data-remove-id')); }
    else if (action === 'auth-submit') { submitAuth(); }
    else if (action === 'auth-cancel') { closeAuth(); focusElement(document.getElementById('auth-open')); }
    else if (action === 'auth-logout') { var session = jellyfin && typeof jellyfin.exportSession === 'function' ? jellyfin.exportSession() : null; signOutProfile(session ? session.userId : undefined); }
    else if (action === 'samples') { focusElement(activeCards()[0]); }
    else if (action === 'detail') { openDetail(parseInt(element.getAttribute('data-item'), 10)); }
    else if (action === 'collection-open') { openCollection(element.getAttribute('data-movie-id')); }
    else if (action === 'home-collection') { openSuggestedCollection(); }
    else if (action === 'home-collection-dismiss') { dismissHomeCollection(); }
    else if (action === 'home-recent-open') { focusElement(homeCards(homeRails[2])[0]); }
    else if (action === 'collection-actor-open') { openCollectionActor(); }
    else if (action === 'collection-actor-close') { closeCollectionActor(); }
    else if (action === 'collection-actor-clear') { applyCollectionActor('', ''); }
    else if (action === 'collection-actor-select') { applyCollectionActor(element.getAttribute('data-actor-id'), element.getAttribute('data-actor-name')); }
    else if (action === 'actor-next' || action === 'actor-prev') {
      if (!collectionActorRequest && collectionActorTimer === null && element.getAttribute('aria-disabled') !== 'true') {
        searchCollectionActors(actorBrowseStart + (action === 'actor-next' ? actorPageSize : -actorPageSize));
      }
    }
    else if (action === 'actor-letter') {
      actorLetter = element.getAttribute('data-letter');
      actorLetters();
      searchCollectionActors(0, true);
    }
    else if (action === 'genre-filter') { openGenreFilter(); }
    else if (action === 'sort-filter') { openDiscoverOptions(element, discoverSort); }
    else if (action === 'period-filter') { openDiscoverOptions(element, discoverPeriod); }
    else if (action === 'favorites-filter') {
      if (page === 'filme') { openDiscoverOptions(element, discoverStatus); }
      else {
        favoriteFilter = favoriteFilter === 'all' ? 'unplayed' : (favoriteFilter === 'unplayed' ? 'played' : 'all');
        refreshFilteredMovies(element);
      }
    }
    else if (action === 'discover-options-close') { closeDiscoverOptions(); }
    else if (action === 'discover-option' && discoverOptionsTrigger) {
      var trigger = discoverOptionsTrigger, value = element.getAttribute('data-value');
      var changed = element.getAttribute('aria-pressed') !== 'true';
      if (trigger.id === 'sort-filter') { discoverSort = value; }
      else if (trigger.id === 'period-filter') { discoverPeriod = value; }
      else { discoverStatus = value; }
      closeDiscoverOptions();
      if (changed) { refreshFilteredMovies(trigger); }
    }
    else if (action === 'genre-toggle') {
      var genreId = element.getAttribute('data-genre-id'), genreAt = draftGenres.indexOf(genreId);
      if (genreAt >= 0) { draftGenres.splice(genreAt, 1); }
      else if (draftGenres.length < genreSelectionLimit) { draftGenres.push(genreId); }
      updateGenreSelection(element); renderGenreStatus();
    }
    else if (action === 'genre-clear') {
      var genreTiles = document.getElementById('genre-results').children, tileIndex;
      draftGenres = [];
      for (tileIndex = 0; tileIndex < genreTiles.length; tileIndex += 1) { updateGenreSelection(genreTiles[tileIndex]); }
      renderGenreStatus();
    }
    else if (action === 'genre-retry') { loadGenres(genreItems.length); }
    else if (action === 'genre-close') { closeGenreFilter(); }
    else if (action === 'genre-apply') { selectedGenres = draftGenres.slice(); closeGenreFilter(); refreshFilteredMovies(document.getElementById('genre-filter')); }
    else if (action === 'filter-reset') {
      selectedGenres = []; collectionActorId = ''; collectionActorName = '';
      if (page === 'filme') { resetDiscoverOptions(); }
      refreshFilteredMovies(document.getElementById(page === 'filme' ? 'favorites-filter' : (genreItems.length ? 'genre-filter' : 'collection-actor-filter')));
    }
    else if (action === 'discover-search') { openDiscoverSearch(); }
    else if (action === 'movie-retry') { loadMovies(0, false, true); }
    else if (action === 'watchlist-browse') { setPage('filme'); focusElement(document.getElementById('discover-search')); }
    else if (action === 'home-shortcut-latest') {
      var latestCard = homeCards(homeRails[1])[0];
      if (latestCard) {
        document.getElementById('home-latest-section').style.display = ''; focusElement(latestCard);
        if (!freshHomeRail(homeRails[1])) { loadHomeRail(homeRails[1], homeRails[1].start); }
      }
      else if (!homeRails[1].request) { loadHomeRail(homeRails[1], 0, 0); }
    }
    else if (action === 'home-shortcut-classics' && isConnected()) { setPage('klassiker'); focusElement(document.getElementById('classics-back')); }
    else if (action === 'classics-back') { closeClassics(); }
    else if (action === 'discover-search-close') { closeDiscoverSearch(); }
    else if (action === 'search-actors-retry') { loadSearchActors(searchActorStart, false); }
    else if (action === 'search-mode' || action === 'series-search') { if (action === 'series-search' && !seriesEnabled()) { return; } searchMode = action === 'series-search' ? 'series' : (searchMode === 'movies' ? 'people' : 'movies'); peopleStart = 0; peopleTotal = 0; renderSection(); focusElement(element); }
    else if (action === 'series-open') { seriesContext = { seriesId: element.getAttribute('data-series-id'), seriesName: element.getAttribute('data-series-name'), seasonId: '', seasonName: '', seasonStart: 0 }; abortPeople(); renderSection(); loadSeriesChildren(0, false); }
    else if (action === 'season-open' && seriesContext) { seriesContext.seasonStart = peopleStart; seriesContext.seasonId = element.getAttribute('data-season-id'); seriesContext.seasonName = element.getAttribute('data-season-name'); renderSection(); loadSeriesChildren(0, false); }
    else if (action === 'movie-detail') { openMovie(element.getAttribute('data-movie-id')); if (seriesContext && modal === 'detail') { document.querySelector('.detail-cast').style.display = 'none'; } }
    else if (action === 'actor-select') { openActor(element.getAttribute('data-actor-id'), element.getAttribute('data-actor-name')); }
    else if (action === 'director-select') { openActor(element.getAttribute('data-actor-id'), element.textContent, 'Director'); }
    else if (action === 'person-read') {
      document.getElementById('person-reading-title').textContent = document.getElementById('person-name').textContent;
      document.getElementById('person-reading').style.display = 'block';
      document.getElementById('person-reading-text').scrollTop = 0;
      modal = 'person-reading';
      focusElement(document.getElementById('person-reading-close'));
    }
    else if (action === 'person-reading-close') {
      document.getElementById('person-reading').style.display = 'none';
      modal = '';
      focusElement(document.getElementById('person-read'));
    }
    else if (action === 'actor-back') { if (seriesContext) { backSeries(); } else { backToPeople(); } }
    else if (action === 'play-movie') { startPlayer(); }
    else if (action === 'play-hls-test' && modal === 'detail' && tizen9Player && window.SMAIRYS_MEASUREMENT.enabled) {
      startPlayer(false, null, { forceHls: true, position: null });
    }
    else if (action === 'clips-open') { openClipList(); }
    else if (action === 'clips-close') { closeClipList(); }
    else if (action === 'clip-play') { playPersonalClip(element.getAttribute('data-clip-id')); }
    else if (action === 'clip-open') { openClipSelection(); }
    else if (action === 'clip-mark' && clipSelection && !clipSeekPending && !clipSeekDirty) { var mark=clipSelection.mark(); if (!mark.ok) { document.getElementById('clip-status').textContent=mark.reason==='too-long'?'Maximal 5 Minuten.':'Ende muss nach Start liegen.'; } else { document.getElementById('clip-status').textContent=''; renderClipSelection(); if(mark.state.ready){focusElement(document.getElementById('clip-save'));} } }
    else if (action === 'clip-save') { saveClip(); }
    else if (action === 'play-trailer') { startPlayer(true); }
    else if (action === 'player-stop') { returnFromPlayer(); }
    else if (action === 'tracks-audio') { openTrackMenu('AUDIO'); }
    else if (action === 'tracks-text') { openTrackMenu('TEXT'); }
    else if (action === 'tracks-close') { closeTrackMenu(); }
    else if (action === 'track-off') { subtitleEnabled = false; stopServerSubtitle(); closeTrackMenu(); }
    else if (action === 'server-text-select') {
      var subtitleIndex = parseInt(element.getAttribute('data-track-index'), 10), subtitleFound = false, subtitleChoice, subtitleVersion = playerRevision, subtitleInfo = playerInfo;
      for (subtitleChoice = 0; subtitleChoice < playerTrackChoices.length; subtitleChoice += 1) { if (playerTrackChoices[subtitleChoice].type === 'SERVER_TEXT' && playerTrackChoices[subtitleChoice].index === subtitleIndex) { subtitleFound = true; break; } }
      if (subtitleFound && playerTrackMenu === 'TEXT' && !playerRequest && subtitleInfo) {
        document.getElementById('track-status').textContent = 'Untertitel werden geladen …';
        playerRequest = jellyfin.subtitleText(subtitleInfo.itemId, subtitleInfo.mediaSourceId, subtitleIndex, function (error, data) {
          var cues;
          if (subtitleVersion !== playerRevision || playerTrackMenu !== 'TEXT' || playerInfo !== subtitleInfo) { return; }
          playerRequest = null;
          if (error) { document.getElementById('track-status').textContent = 'Untertitel konnten nicht geladen werden.'; return; }
          cues = parseSubtitleCues(data);
          if (!cues.length) { document.getElementById('track-status').textContent = 'Keine lesbaren Untertitel gefunden.'; return; }
          showServerSubtitles(subtitleIndex, cues); closeTrackMenu();
        });
      }
    }
    else if (action === 'server-audio-select') {
      var audioIndex = parseInt(element.getAttribute('data-track-index'), 10);
      var audioFound = false;
      var audioChoice;
      var audioRevision = playerRevision;
      var oldInfo = playerInfo;
      for (audioChoice = 0; audioChoice < playerTrackChoices.length; audioChoice += 1) { if (playerTrackChoices[audioChoice].index === audioIndex) { audioFound = true; break; } }
      if (audioFound && playerTrackMenu === 'AUDIO' && !playerRequest && oldInfo && playerController) {
        var mappedAudio = nativeAudioIndex(playerTrackChoices[audioChoice]);
        playerLanguageApplied = true;
        if (mappedAudio !== null) {
          if (playerAdapter.selectTrack('AUDIO', mappedAudio).ok) { closeTrackMenu(); }
          else { document.getElementById('track-status').textContent = playerController.getState() === 'paused' ? 'Zum Wechseln die Wiedergabe fortsetzen.' : 'Spur konnte nicht gewechselt werden.'; }
          return;
        }
        document.getElementById('track-status').textContent = 'Ton wird vorbereitet …';
        playerRequest = jellyfin.selectAudio(oldInfo.itemId, oldInfo.mediaSourceId, audioIndex, function (error, info) {
          if (audioRevision !== playerRevision || playerTrackMenu !== 'AUDIO' || playerInfo !== oldInfo) { return; }
          playerRequest = null;
          if (error || !info || info.playMethod !== 'Transcode' || info.audioStreamIndex !== audioIndex) { document.getElementById('track-status').textContent = 'Tonwechsel fehlgeschlagen. Wiedergabe läuft weiter.'; return; }
          reportPlayer('stopped');
          playerResumeTarget = playerAdapter ? playerAdapter.getPosition() : playerPosition;
          playerReportsSuppressed = false; playerStarted = false; playerResumePending = playerResumeTarget > 0; playerResumeSeekStarted = false;
          if (!info.audioTracks || !info.audioTracks.length) { info.audioTracks = oldInfo.audioTracks; }
          if (!info.subtitleTracks || !info.subtitleTracks.length) { info.subtitleTracks = oldInfo.subtitleTracks; }
          playerInfo = info; playerLanguageApplied = true; stopServerSubtitle(); subtitleEnabled = false;
          closeTrackMenu();
          document.getElementById('player-status').textContent = 'Neustart …';
          if (!playerController.load(info.url)) { document.getElementById('player-status').textContent = 'Neustart fehlgeschlagen.'; }
        });
      }
    }
    else if (action === 'track-select') {
      var index = parseInt(element.getAttribute('data-track-index'), 10);
      var found = false;
      var k;
      for (k = 0; k < playerTrackChoices.length; k += 1) { if (playerTrackChoices[k].index === index && playerTrackChoices[k].type === playerTrackMenu) { found = true; break; } }
      if (found && playerAdapter) {
        var result = playerAdapter.selectTrack(playerTrackMenu, index);
        if (result.ok) { if (playerTrackMenu === 'TEXT') { stopServerSubtitle(); subtitleEnabled = true; } else { playerLanguageApplied = true; } closeTrackMenu(); }
        else { document.getElementById('track-status').textContent = playerTrackMenu === 'AUDIO' && playerController.getState() === 'paused' ? 'Zum Wechseln die Wiedergabe fortsetzen.' : 'Spur konnte nicht gewechselt werden.'; }
      }
    }
    else if (action === 'player-back' || action === 'player-forward') { if (!seekBy(action === 'player-forward' ? 10 : -10)) { showUnavailableJump(); } playerControls(); }
    else if ((action === 'player-toggle' || action === 'player-restart') && playerRetry) {
      var retryPlayback = playerRetry, pendingRecommendation = recommendationOnPlayback;
      if (action === 'player-restart') { retryPlayback.position = 0; retryPlayback.forceHls = playerForceHls; }
      stopPlayer();
      recommendationOnPlayback = pendingRecommendation;
      startPlayer(retryPlayback.trailer, retryPlayback.details, retryPlayback);
      if (modal !== 'player') { recommendationOnPlayback = null; }
    }
    else if (action === 'player-toggle' && playerController) { if (playerController.getState() === 'playing') { playerController.pause(); } else if (playerController.getState() === 'paused') { playerController.play(); } playerControls(); }
    else if (action === 'close-detail') { closeDetail(); }
    else if (action === 'reading-close') { document.getElementById('reading-view').style.display = 'none'; modal = 'detail'; focusElement(document.getElementById('detail-read')); }
    else if (action === 'detail-read') {
      var readingArt = document.getElementById('reading-art');
      var detailArt = document.getElementById('detail-art');
      var detailPoster = document.getElementById('detail-poster');
      readingArt.className = detailArt.className.replace('detail-art', 'reading-art');
      readingArt.innerHTML = '';
      if (detailPoster && detailPoster.style.display !== 'none') {
        var readingPoster = detailPoster.cloneNode(false);
        readingPoster.removeAttribute('id');
        readingArt.appendChild(readingPoster);
      }
      document.getElementById('reading-title').textContent = document.getElementById('detail-title').textContent;
      document.getElementById('reading-text').textContent = document.getElementById('detail-description').textContent;
      document.getElementById('reading-view').style.display = 'block';
      document.getElementById('reading-text').scrollTop = 0;
      modal = 'reading'; focusElement(document.getElementById('reading-close'));
    }
    else if (action === 'motion') { setMotion(element.getAttribute('data-mode'), true); }
    else if (action === 'save') {
      if (isConnected()) { toggleFavorite(); return; }
      saved[activeItem] = !saved[activeItem];
      document.getElementById('save-button-label').textContent = saved[activeItem] ? 'Aus Merkliste entfernen' : 'Merken';
      document.getElementById('save-button').setAttribute('aria-pressed', saved[activeItem] ? 'true' : 'false');
    }
  }

  function sectionBackButton() {
    var back = document.getElementById(page === 'klassiker' ? 'classics-back' : 'actor-back');
    return back && isDisplayed(back) ? back : null;
  }

  function headerContentTarget(skip) {
    var back = sectionBackButton();
    var retry = nodesForZone('movie-retry')[0];
    var browse = nodesForZone('watchlist-browse')[0];
    if (back && back !== skip) { return back; }
    if (retry && retry !== skip) { return retry; }
    if (browse) { return browse; }
    if (headerReturnFocus && headerReturnFocus !== skip && document.getElementById('main-content').contains(headerReturnFocus) && isDisplayed(headerReturnFocus)) {
      return headerReturnFocus;
    }
    if (page === 'start') { return isConnected() ? firstHomeCard() : nodesForZone('hero')[0]; }
    if (page === 'suche' && !searchActorId && !seriesContext) { return searchInput; }
    return nodesForZone('favorites-filter')[0] ||
      visibleCollectionNext() || activeCards()[0] || currentNav();
  }

  function focusProfileTile(rail, tile) {
    if (!tile) { return; }
    focusElement(tile);
    var offset = tile.offsetLeft - rail.scrollLeft;
    if (offset < 6) { rail.scrollLeft += offset - 6; }
    else if (offset + tile.offsetWidth > rail.clientWidth - 6) {
      rail.scrollLeft += offset + tile.offsetWidth - rail.clientWidth + 6;
    }
  }

  var avatarIdleTile = null;
  var avatarIdleTimer = null;
  function resetAvatarIdle(tile) {
    if (avatarIdleTimer !== null) { window.clearTimeout(avatarIdleTimer); avatarIdleTimer = null; }
    if (avatarIdleTile) { removeClass(avatarIdleTile, 'is-avatar-idle'); avatarIdleTile = null; }
    if (motionMode !== 'full' || document.hidden || document.webkitHidden || !tile || !tile.parentNode ||
        (tile.parentNode.id !== 'profile-rows' && tile.getAttribute('data-action') !== 'recommendation-select')) { return; }
    avatarIdleTile = tile;
    avatarIdleTimer = window.setTimeout(function () {
      avatarIdleTimer = null;
      if (focused === tile && motionMode === 'full' && !document.hidden && !document.webkitHidden && isDisplayed(tile)) {
        addClass(tile, 'is-avatar-idle');
      }
    }, 2400);
  }

  function move(key) {
    var zone = focused && focused.getAttribute('data-zone');
    var cards;
    var index;
    if (modal === 'recommendation') {
      var choices = recNode('choices');
      var inChoices = focused && choices.contains(focused);
      if (recommendationView.mode === 'received') {
        if (recommendationView.readingTitle && (key === 38 || key === 40)) { recNode('title').scrollTop += key === 40 ? 120 : -120; }
        else if (key === 37 || key === 39) { moveWithin('recommendation', key === 37 ? -1 : 1); }
      } else if (recommendationView.mode === 'send' && inChoices) {
        recommendationView.recipientFocus = focused;
        if (key === 37 || key === 39) { focusProfileTile(choices, key === 37 ? focused.previousElementSibling : focused.nextElementSibling); }
        else if (key === 40) { focusElement(isDisplayed(recNode('send')) && recNode('send').getAttribute('aria-disabled') !== 'true' ? recNode('send') : recNode('close')); }
      } else if (inChoices && (key === 38 || key === 40)) {
        index = indexOfNode(choices.children, focused);
        var bottomAction = isDisplayed(recNode('send')) && recNode('send').getAttribute('aria-disabled') !== 'true' ? recNode('send') : recNode('close');
        focusElement(choices.children[index + (key === 38 ? -1 : 1)] || (key === 40 ? bottomAction : focused));
      } else if (!inChoices && key === 38 && choices.lastElementChild) {
        if (recommendationView.mode === 'send') { focusProfileTile(choices, recommendationView.recipientFocus || choices.firstElementChild); }
        else { focusElement(choices.firstElementChild); }
      } else if (!inChoices && (key === 37 || key === 39)) {
        var actions = nodesForZone('recommendation').filter(function (button) { return !choices.contains(button); });
        index = indexOfNode(actions, focused);
        focusElement(actions[index + (key === 37 ? -1 : 1)] || focused);
      }
      if (recommendationView.mode === 'inbox' && focused && choices.contains(focused)) { choices.scrollTop = Math.max(0, focused.offsetTop - choices.offsetTop - 60); }
      return true;
    }
    if (modal) {
      zone = modal;
      if (modal === 'discover-options') {
        if (key === 38 || key === 40) { moveWithin(modal, key === 38 ? -1 : 1); }
        return true;
      }
      if (modal === 'genre-modal') {
        var genres = document.querySelectorAll('#genre-results button');
        var genreIndex = indexOfNode(genres, focused);
        var genreActions = Array.prototype.filter.call(document.querySelectorAll('#genre-actions button'), isDisplayed);
        var genreActionIndex = indexOfNode(genreActions, focused);
        if (genreIndex >= 0) {
          var col = genreIndex % 3, row = genreIndex - col;
          if (key === 39 && (col === 2 || genreIndex === genres.length - 1)) { genreFocusIndex = genreIndex; focusElement(genreActions[0]); }
          else if ((key === 37 && col > 0) || key === 39) {
            var adjacent = genreIndex + (key === 39 ? 1 : -1);
            genreColumn = adjacent % 3;
            focusGenre(genres[adjacent]);
          } else if ((key === 38 && row > 0) || (key === 40 && row + 3 < genres.length)) {
            focusGenre(genres[Math.min(genres.length - 1, row + (key === 40 ? 3 : -3) + genreColumn)]);
          } else if (key === 40 && genreError && genreItems.length < genreTotal) {
            genreFocusIndex = genreIndex; focusElement(document.getElementById('genre-retry'));
          }
        } else if (genreActionIndex >= 0) {
          if (key === 37) { focusGenre(genres[genreFocusIndex] || genres[0]); }
          else if (key === 38 || key === 40) { focusElement(genreActions[Math.max(0, Math.min(genreActions.length - 1, genreActionIndex + (key === 40 ? 1 : -1)))]); }
        }
        return true;
      }
      if (modal === 'collection-actor') {
        var actors = document.querySelectorAll('#collection-actor-results [data-action="collection-actor-select"]');
        var actorIndex = indexOfNode(actors, focused);
        var actorActions = document.querySelectorAll('.actor-footer button');
        var actorActionIndex = indexOfNode(actorActions, focused);
        var letters = document.getElementById('actor-letters');
        var actorInput = document.getElementById('collection-actor-search');
        var letterIndex = indexOfNode(letters.children, focused);
        var activeLetter = actorResultsRanked ? letters.querySelector('[aria-pressed="true"]') : null;
        if (focused === actorInput) {
          if (key === 40) { focusElement(activeLetter || actors[0] || actorActions[2]); return true; }
          return key === 38;
        }
        if (letterIndex >= 0) {
          if (key === 37 || key === 39) { focusElement(letters.children[(letterIndex + letters.children.length + (key === 39 ? 1 : -1)) % letters.children.length]); }
          else if (key === 38) { focusElement(actorInput); }
          else if (key === 40) { focusElement(actors[0] || actorActions[2]); }
          return true;
        }
        if (actorIndex >= 0) {
          if (key === 37 && actorIndex % 3 > 0) { focusElement(actors[actorIndex - 1]); }
          else if (key === 39 && actorIndex % 3 < 2 && actorIndex + 1 < actors.length) { focusElement(actors[actorIndex + 1]); }
          else if (key === 38) { focusElement(actorIndex >= 3 ? actors[actorIndex - 3] : (activeLetter || actorInput)); }
          else if (key === 40) {
            if (actorIndex < 3 && actors.length > 3) { focusElement(actors[Math.min(actorIndex + 3, actors.length - 1)]); }
            else {
              actorLastIndex = actorIndex;
              focusElement(actorActions[1].getAttribute('aria-disabled') !== 'true' ? actorActions[1] :
                (actorActions[0].getAttribute('aria-disabled') !== 'true' ? actorActions[0] : actorActions[2]));
            }
          }
          return true;
        }
        if (actorActionIndex >= 0) {
          if (key === 37 || key === 39) { focusElement(actorActions[Math.max(0, Math.min(actorActions.length - 1, actorActionIndex + (key === 39 ? 1 : -1)))]); }
          else if (key === 38) { focusElement(actors[Math.min(actorLastIndex, actors.length - 1)] || activeLetter || actorInput); }
          return true;
        }
      }
      if (modal === 'connection' && document.getElementById('profile-main').style.display !== 'none' && focused && document.querySelector('.profile-actions').contains(focused)) {
        var profileRail = document.getElementById('profile-rows');
        var tools = document.querySelector('.profile-tools');
        var toolButtons = Array.prototype.filter.call(tools.querySelectorAll('button'), isDisplayed);
        var toolIndex = indexOfNode(toolButtons, focused);
        if (isConnected() && profileRail.contains(focused)) {
          if (key === 37 || key === 39) { focusProfileTile(profileRail, key === 37 ? focused.previousElementSibling : focused.nextElementSibling); }
          else if (key === 40) { profileRail.returnTile = focused; focusElement(toolButtons[0]); }
          return true;
        }
        if (isConnected() && toolIndex >= 0) {
          if (key === 37 && toolIndex % 3 > 0) { focusElement(toolButtons[toolIndex - 1]); }
          else if (key === 39 && toolIndex % 3 < 2) { focusElement(toolButtons[toolIndex + 1]); }
          else if (key === 40 && toolIndex + 3 < toolButtons.length) { focusElement(toolButtons[toolIndex + 3]); }
          else if (key === 38 && toolIndex >= 3) { focusElement(toolButtons[toolIndex - 3]); }
          else if (key === 38) { focusProfileTile(profileRail, profileRail.contains(profileRail.returnTile) ? profileRail.returnTile : (profileRail.querySelector('[aria-current]') || profileRail.firstElementChild)); }
          return true;
        }
        var profileButtons = document.querySelectorAll('.profile-actions [data-zone="connection"]');
        var visibleButtons = [], profileIndex, destination, profileButtonIndex;
        for (profileButtonIndex = 0; profileButtonIndex < profileButtons.length; profileButtonIndex += 1) { if (isDisplayed(profileButtons[profileButtonIndex])) { visibleButtons.push(profileButtons[profileButtonIndex]); } }
        profileIndex = indexOfNode(visibleButtons, focused); destination = profileIndex;
        if (key === 38 || key === 40) { destination = Math.max(0, Math.min(visibleButtons.length - 1, profileIndex + (key === 40 ? 1 : -1))); }
        if (visibleButtons[destination]) { focusElement(visibleButtons[destination]); }
        return true;
      }
      if (modal === 'connection' && document.getElementById('settings-view').style.display !== 'none') {
        var activeMotion = document.querySelector('.motion-choice[aria-pressed="true"]') || document.querySelector('.motion-choice');
        var action = focused && focused.getAttribute('data-action');
        if (focused === serverInput) { if (key === 40) { focusElement(document.getElementById('check-server')); return true; } if (key === 38) { return true; } return false; }
        if (action === 'check' || action === 'settings-back') {
          if (key === 38) { focusElement(serverInput); }
          else if (key === 40) { focusElement(activeMotion); }
          else if (key === 37 || key === 39) { focusElement(document.getElementById(key === 37 ? 'check-server' : 'settings-back')); }
          return true;
        }
        if (action === 'motion') {
          if (key === 38) { focusElement(document.getElementById('check-server')); }
          else if (key === 40) { focusElement(document.getElementById('forget-profile')); }
          else if (key === 37 || key === 39) { var choices = document.querySelectorAll('.motion-choice'); var choiceIndex = indexOfNode(choices, focused); focusElement(choices[Math.max(0, Math.min(choices.length - 1, choiceIndex + (key === 39 ? 1 : -1)))]); }
          return true;
        }
        if (action === 'forget-profile') {
          if (key === 38) { focusElement(activeMotion); }
          else if (key === 40) { focusElement(document.getElementById('profile-removal').firstChild); }
          return true;
        }
        if (action === 'profile-remove') {
          if (key === 38) { focusElement(document.getElementById('forget-profile')); }
          else if (key === 37 || key === 39) { focusProfileTile(document.getElementById('profile-removal'), key === 37 ? focused.previousElementSibling : focused.nextElementSibling); }
          return true;
        }
      }
      if (modal === 'reading' || modal === 'person-reading') {
        var readingText = document.getElementById(modal === 'reading' ? 'reading-text' : 'person-reading-text');
        if (key === 38 || key === 40) { readingText.scrollTop += key === 40 ? 300 : -300; }
        return true;
      }
      if (focused && focused.tagName === 'INPUT' && (key === 37 || key === 39)) { return false; }
      if (modal === 'detail' && isConnected()) {
        var detailActions = Array.prototype.filter.call(document.querySelectorAll('.detail-copy .modal-actions [data-zone="detail"]'), isDisplayed);
        var directors = isDisplayed(document.getElementById('detail-directors')) ? document.getElementById('detail-director-list').children : [];
        var detailActionIndex = indexOfNode(detailActions, focused);
        var directorIndex = indexOfNode(directors, focused);
        if (focused === document.getElementById('detail-close')) {
          if (key === 40 || key === 39) { focusElement(directors[0] || detailActions[0]); }
          return true;
        }
        if (directorIndex >= 0) {
          if (key === 37 || key === 39) { focusElement(directors[directorIndex + (key === 37 ? -1 : 1)]); }
          else if (key === 38) { focusElement(document.getElementById('detail-close')); }
          else if (key === 40) { focusElement(detailActions[0]); }
          return true;
        }
        if (detailActionIndex >= 0 && key === 38) { focusElement(directors[0] || document.getElementById('detail-close')); return true; }
        if (detailActionIndex >= 0 && (key === 37 || key === 39)) {
          focusElement(detailActions[detailActionIndex + (key === 37 ? -1 : 1)]);
          return true;
        }
      }
      if (modal === 'detail' && isConnected() && document.getElementById('cast-list').offsetWidth) {
        var castNodes = document.querySelectorAll('#cast-list [data-zone="detail"]');
        var castIndex = indexOfNode(castNodes, focused);
        if (castIndex >= 0) {
          if (key === 38) { focusElement(document.getElementById('play-button')); return true; }
          if (key === 37 && castIndex === 0 && castStart > 0) {
            castStart -= castPageSize;
            renderCast();
            castNodes = document.querySelectorAll('#cast-list [data-zone="detail"]');
            focusElement(castNodes[castNodes.length - 1]);
          } else if (key === 39 && castIndex === castNodes.length - 1 && castStart + castPageSize < castItems.length) {
            castStart += castPageSize;
            renderCast();
            focusElement(document.querySelector('#cast-list [data-zone="detail"]'));
          } else if (key === 37 || key === 39) {
            var adjacentCast = castNodes[castIndex + (key === 39 ? 1 : -1)];
            if (adjacentCast) { focusElement(adjacentCast); }
          }
          return true;
        }
        if (key === 40) { focusElement(castFocus || castNodes[0]); return true; }
      }
      if (modal === 'detail' && !isConnected() && (key === 38 || key === 40)) {
        var text = document.getElementById('detail-text-scroll');
        if (text.scrollHeight > text.clientHeight) {
          text.scrollTop += key === 40 ? 120 : -120;
          return true;
        }
      }
      if (key === 38 || key === 37) { moveWithin(zone, -1); }
      if (key === 40 || key === 39) { moveWithin(zone, 1); }
      return true;
    }
    if (zone === 'nav') {
      if (key === 37) { moveWithin('nav', -1); }
      else if (key === 39) {
        var tabs = nodesForZone('nav');
        if (focused === tabs[tabs.length - 1]) { focusElement(document.getElementById('profile-button')); }
        else { moveWithin('nav', 1); }
      }
      else if (key === 38 && focused.getAttribute('data-page') === 'start') { focusElement(document.getElementById('profile-button')); }
      else if (key === 40) { focusElement(headerContentTarget()); }
    } else if (zone === 'profile') {
      if (key === 39 && focused.id === 'profile-button' && isDisplayed(document.getElementById('app-update'))) {
        focusElement(document.getElementById('app-update'));
        return true;
      }
      if (key === 37 && focused.id === 'app-update') {
        focusElement(document.getElementById('profile-button'));
        return true;
      }
      if (key === 37) { var headerTabs = nodesForZone('nav'); focusElement(focused.id === 'profile-button' ? headerTabs[headerTabs.length - 1] : currentNav()); }
      else if (key === 38 && focused.id === 'actor-back') { focusElement(currentNav()); }
      else if (key === 39 && focused.id === 'actor-back') { focusElement(document.getElementById('profile-button')); }
      else if (key === 40 && focused.id === 'actor-back') {
        var biography = document.getElementById('person-read');
        focusElement(searchActorId && !biography.hidden && isDisplayed(biography) ? biography : (activeCards()[0] || nodesForZone('movie-retry')[0]));
      }
      else if (key === 40) { focusElement(headerContentTarget()); }
    } else if (zone === 'person') {
      if (key === 38) { focusElement(document.getElementById('actor-back')); }
      else if (key === 40) { focusElement(nearestHorizontal(focused, activeCards()) || nodesForZone('movie-retry')[0]); }
      else if (key === 37) { focusElement(sectionBackButton()); }
    } else if (zone === 'home-collection') {
      if (key === 37 && focused.id === 'home-collection-dismiss') { focusElement(document.getElementById('home-collection')); }
      else if (key === 37) { focusElement(currentNav()); }
      else if (key === 39 && focused.id === 'home-collection') { focusElement(document.getElementById('home-collection-dismiss')); }
      else if (key === 38 || key === 39) { focusElement(document.getElementById('profile-button')); }
      else if (key === 40) { focusElement(firstHomeCard()); }
    } else if (zone === 'home-shortcuts') {
      if (key === 37) { focusElement(focused.id === 'home-shortcut-latest' ? currentNav() : document.getElementById('home-shortcut-latest')); }
      else if (key === 39 && focused.id === 'home-shortcut-latest') { focusElement(document.getElementById('home-shortcut-classics')); }
      else if (key === 38) { focusElement(nearestHorizontal(focused, homeCards(homeRails[0])) || (suggestedCollection && document.getElementById('home-collection')) || document.getElementById('profile-button')); }
      else if (key === 40) { focusElement(nearestHorizontal(focused, homeCards(homeRails[2]))); }
    } else if (zone === 'home-recent-toggle') {
      if (key === 40 || key === 39) { focusElement(homeCards(homeRails[2])[0]); }
      else if (key === 38) { focusElement(document.getElementById('home-shortcut-latest')); }
      else if (key === 37) { focusElement(currentNav()); }
    } else if (zone === 'classics-back') {
      if (key === 37) { focusElement(currentNav()); }
      else if (key === 38) { focusElement(document.getElementById('profile-button')); }
      else if (key === 40) { focusElement(activeCards()[0] || (isDisplayed(document.getElementById('movie-retry')) && document.getElementById('movie-retry'))); }
    } else if (zone === 'home-resume' || zone === 'home-latest' || zone === 'home-recent') {
      var railIndex = zone === 'home-resume' ? 0 : (zone === 'home-latest' ? 1 : 2);
      var rail = homeRails[railIndex];
      cards = homeCards(rail); index = indexOfNode(cards, focused);
      if (key === 37 && index === 0 && rail.start > 0) { loadHomeRail(rail, Math.max(0, rail.start - 5), 4); }
      else if (key === 37) { focusElement(index > 0 ? cards[index - 1] : currentNav()); }
      else if (key === 39 && index === cards.length - 1 && rail.start + cards.length < rail.total) { loadHomeRail(rail, rail.start + 5, 0); }
      else if (key === 39) { focusElement(cards[Math.min(index + 1, cards.length - 1)]); }
      else if (key === 38 || key === 40) {
        if ((key === 40 && railIndex === 0) || (key === 38 && (railIndex === 1 || (railIndex === 2 && !isDisplayed(document.getElementById('home-latest-section')))))) {
          focusElement(nearestHorizontal(focused, nodesForZone('home-shortcuts')));
          return true;
        }
        var step = key === 38 ? -1 : 1;
        var next = railIndex + step;
        while (next >= 0 && next < homeRails.length && !homeCards(homeRails[next]).length) { next += step; }
        if (next >= 0 && next < homeRails.length) { var otherCards = homeCards(homeRails[next]); focusElement(otherCards[Math.min(index, otherCards.length - 1)]); }
        else if (key === 38) { focusElement(suggestedCollection ? document.getElementById('home-collection') : currentNav()); }
      }
    } else if (zone === 'hero') {
      if (key === 37 && indexOfNode(nodesForZone('hero'), focused) === 0) { focusElement(currentNav()); }
      else if (key === 37) { moveWithin('hero', -1); }
      else if (key === 39) { moveWithin('hero', 1); }
      else if (key === 38) { focusElement(currentNav()); }
      else if (key === 40) { focusElement(activeCards()[0]); }
    } else if (zone === 'cards') {
      cards = activeCards();
      index = indexOfNode(cards, focused);
      if (key === 37) {
        if (isConnected() && page === 'suche' && !searchActorId && index === 0 && peopleStart > 0) { if (seriesContext) { loadSeriesChildren(Math.max(0, peopleStart - 5), true); } else { searchPeople(Math.max(0, peopleStart - 5), true); } }
        else { focusElement(index > 0 ? cards[index - 1] : currentNav()); }
      }
      else if (key === 39) {
        if (isConnected() && page === 'suche' && !searchActorId && index === cards.length - 1 && peopleStart + cards.length < peopleTotal) { if (seriesContext) { loadSeriesChildren(peopleStart + 5, false); } else { searchPeople(peopleStart + 5, false); } }
        else if (isConnected() && isMoviePage() && index === cards.length - 1 && movieStart + movieItems.length < movieTotal && !movieNeedsRefresh) { loadMovies(movieStart + 5, 0, false, key); }
        else { focusElement(cards[Math.min(index + 1, cards.length - 1)]); }
      }
      else if (key === 38 && isConnected() && isMoviePage() && movieStart > 0 && !movieNeedsRefresh) { loadMovies(Math.max(0, movieStart - 5), index); }
      else if (key === 38 && page === 'filme') { focusElement(nearestHorizontal(focused, nodesForZone('favorites-filter'))); }
      else if (key === 38 && sectionBackButton()) { focusElement(sectionBackButton()); }
      else if (key === 38 && (page === 'sammlungen' || page === 'merkliste') && !collectionId && !nodesForZone('favorites-filter').length) { focusElement(currentNav()); }
      else if (key === 38) { var cardFilters = nodesForZone('favorites-filter'); focusElement(visibleCollectionNext() || (page === 'start' ? nodesForZone('hero')[0] : (page === 'suche' ? searchInput : (cardFilters[0] || document.getElementById('profile-button'))))); }
      else if (key === 40 && isConnected() && isMoviePage() && movieStart + movieItems.length < movieTotal && !movieNeedsRefresh) { loadMovies(movieStart + 5, index); }
      else if (key === 40 && page === 'suche' && !searchActorId && searchMode === 'movies') { focusElement(nearestHorizontal(focused, nodesForZone('search-actors')) || nodesForZone('search-actors-retry')[0]); }
      else if (key === 40 && page === 'filme') { focusElement(nodesForZone('people')[0]); }
    } else if (zone === 'search-actors') {
      var actors = nodesForZone('search-actors');
      var actorIndex = indexOfNode(actors, focused);
      if (key === 38) { focusElement(nearestHorizontal(focused, activeCards()) || searchInput); }
      else if (key === 37 && actorIndex === 0 && searchActorStart > 0) { loadSearchActors(Math.max(0, searchActorStart - 5), true); }
      else if (key === 37) { focusElement(actorIndex ? actors[actorIndex - 1] : currentNav()); }
      else if (key === 39 && actorIndex === actors.length - 1 && searchActorStart + actors.length < searchActorTotal) { loadSearchActors(searchActorStart + 5, false); }
      else if (key === 39) { focusElement(actors[Math.min(actorIndex + 1, actors.length - 1)]); }
    } else if (zone === 'search-actors-retry') {
      if (key === 13) { loadSearchActors(searchActorStart, false); }
      else if (key === 38) { focusElement(activeCards()[0] || searchInput); }
      else if (key === 37) { focusElement(currentNav()); }
    } else if (zone === 'people') {
      if (key === 37 && indexOfNode(nodesForZone('people'), focused) === 0) { focusElement(currentNav()); }
      else if (key === 37) { moveWithin('people', -1); }
      else if (key === 39) { moveWithin('people', 1); }
      else if (key === 38) { focusElement(activeCards()[0]); }
    } else if (zone === 'search') {
      if (key === 39) {
        try {
          if (typeof searchInput.selectionStart === 'number' && typeof searchInput.selectionEnd === 'number' && searchInput.selectionStart < searchInput.value.length) { return false; }
        } catch (ignoreSelection) {}
        focusElement(nodesForZone('search-mode')[0]);
      }
      else if (key === 37) { return false; }
      if (key === 38) { focusElement(currentNav()); }
      else if (key === 40) { focusElement(activeCards()[0] || nodesForZone('search-actors')[0] || nodesForZone('search-actors-retry')[0] || currentNav()); }
    } else if (zone === 'collection-next') {
      if (key === 37) { focusElement(currentNav()); }
      else if (key === 38) { focusElement(nodesForZone('favorites-filter')[0] || document.getElementById('profile-button')); }
      else if (key === 40) { focusElement(activeCards()[0] || currentNav()); }
    } else if (zone === 'watchlist-browse') {
      if (key === 38) { focusElement(document.getElementById('favorites-filter')); }
      else if (key === 37) { focusElement(currentNav()); }
    } else if (zone === 'movie-retry') {
      if (key === 38) { focusElement(sectionBackButton() || nearestHorizontal(focused, nodesForZone('favorites-filter')) || currentNav()); }
      else if (key === 37) { focusElement(currentNav()); }
    } else if (zone === 'favorites-filter') {
      if (key === 37 && indexOfNode(nodesForZone('favorites-filter'), focused) === 0) { focusElement(currentNav()); }
      else if (key === 37) { moveWithin('favorites-filter', -1); }
      else if (key === 39 && indexOfNode(nodesForZone('favorites-filter'), focused) === nodesForZone('favorites-filter').length - 1) { focusElement(document.getElementById('profile-button')); }
      else if (key === 39) { moveWithin('favorites-filter', 1); }
      else if (key === 38) { focusElement(currentNav()); }
      else if (key === 40) {
        var movieRetry = document.getElementById('movie-retry');
        if (page === 'filme') { focusElement(isDisplayed(movieRetry) ? movieRetry : nearestHorizontal(focused, activeCards())); }
        else { focusElement((isDisplayed(movieRetry) && movieRetry) || visibleCollectionNext() || activeCards()[0] || nodesForZone('watchlist-browse')[0] || currentNav()); }
      }
    } else if (zone === 'search-mode') {
      if (key === 37 && indexOfNode(nodesForZone('search-mode'), focused) === 0) { focusElement(searchInput); }
      else if (key === 37) { moveWithin('search-mode', -1); }
      else if (key === 39) { moveWithin('search-mode', 1); }
      else if (key === 40) { focusElement(activeCards()[0] || nodesForZone('search-actors')[0] || nodesForZone('search-actors-retry')[0] || searchInput); }
      else if (key === 38) { focusElement(currentNav()); }
    }
    return true;
  }

  document.addEventListener('focus', function (event) {
    if (event.target && event.target.getAttribute('data-zone')) {
      if (event.target.getAttribute('data-zone') === 'nav' && focused && focused.getAttribute('data-zone') === 'cards') {
        headerReturnFocus = focused;
      }
      if (focused !== event.target) { removeClass(focused, 'is-focused'); }
      focused = event.target;
      addClass(focused, 'is-focused');
      resetAvatarIdle(focused);
      showFocusedFilterValue();
      if (modal === 'genre-modal') { renderGenreStatus(); }
    }
  }, true);

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (avatarIdleTile) { resetAvatarIdle(focused); }
    recommendationLastInput = Date.now();
    if (modal === 'recommendation' && !recNode('modal').contains(target)) { return; }
    if (updatePanelOpen && !document.getElementById('update-panel').contains(target)) { return; }
    interruptIntro();
    if (modal === 'welcome') {
      if (!document.getElementById('welcome-modal').contains(target)) { return; }
      clearWelcomeTimer();
    }
    while (target && target !== document && !target.getAttribute('data-action') && !target.getAttribute('data-page')) { target = target.parentNode; }
    if (target && target !== document) { focusElement(target); activate(target); }
  });

  try { if (window.tizen && window.tizen.tvinputdevice) { window.tizen.tvinputdevice.registerKey('MediaFastForward'); window.tizen.tvinputdevice.registerKey('MediaRewind'); } } catch (ignoreRemoteRegistration) {}

  document.addEventListener('keydown', function (event) {
    var key = event.keyCode || event.which;
    if (avatarIdleTile) { resetAvatarIdle(focused); }
    recommendationLastInput = Date.now();
    var modalNodes;
    var modalIndex;
    var previousFocus;
    var started;
    var frame;
    if (updatePanelOpen) {
      event.preventDefault();
      if (!updatePanelBusy && (key === 10009 || key === 27 || key === 8 || key === 13)) { closeUpdatePanel(); }
      return;
    }
    interruptIntro();
    if (modal === 'welcome') { clearWelcomeTimer(); }
    if (modal === 'login') {
      if (key === 9) { moveWithin('login', event.shiftKey ? -1 : 1); event.preventDefault(); return; }
      if (key === 38 || key === 40) { moveWithin('login', key === 38 ? -1 : 1); event.preventDefault(); return; }
      if (key === 13 && event.target && event.target.tagName === 'INPUT') { event.preventDefault(); if (event.target.id === 'login-server-input') { saveLoginServer(); } else if (event.target.id === 'login-user') { focusElement(document.getElementById('login-password')); } else { submitLogin(); } return; }
      if (key === 10009 || key === 27) { event.preventDefault(); return; }
    }
    if (modal === 'player') {
      if (key !== 37 && key !== 39) { timelineSeekHold = null; }
      if (seekRate && (key === 13 || key === 10009 || key === 27 || key === 8 || key === 415 || key === 19 || key === 10252)) { event.preventDefault(); stopFastSeek('Spulen beendet.'); return; }
      if (clipSelection) {
        if (key===10009 || key===27 || key===8) { event.preventDefault();closeClipSelection();return; }
        if (key===37 || key===39) { var nowKey=new Date().getTime(),step;event.preventDefault();if(key===clipLastKey && nowKey-clipLastKeyTime<350){clipKeyRepeats+=1;}else{clipKeyRepeats=0;}clipLastKey=key;clipLastKeyTime=nowKey;step=clipKeyRepeats>=6?10:1;clipSelection.move(key===37?-step:step);clipSeekDirty=true;renderClipSelection();if(clipSeekTimer!==null){window.clearTimeout(clipSeekTimer);}clipSeekTimer=window.setTimeout(seekClipPosition,150);return; }
        if (key===38 || key===40) { event.preventDefault();focusElement(document.getElementById(key===40 && clipSelection.snapshot().ready?'clip-save':'clip-mark'));return; }
        if (key===415 || key===19 || key===10252) { event.preventDefault();return; }
      }
      if (clipRestorePending && (key===415 || key===19 || key===10252 || key===13)) { event.preventDefault();return; }
      if ((key === 417 || key === 412) && !clipSelection && !clipRestorePending && !playerTrackMenu) { event.preventDefault(); if (!event.repeat) { remoteFastSeek(key === 417 ? 1 : -1); } return; }
      if (playerTrackMenu) {
        if (key === 10009 || key === 27 || key === 8) { event.preventDefault(); closeTrackMenu(); return; }
        if (key >= 37 && key <= 40) {
          event.preventDefault(); moveWithin('tracks', key === 38 || key === 37 ? -1 : 1);
          if (focused && focused.parentNode === document.getElementById('track-list')) { document.getElementById('track-list').scrollTop = Math.max(0, focused.offsetTop - document.getElementById('track-list').offsetTop - 100); }
          return;
        }
      }
      var playerControlsHidden = document.querySelector('.player-controls').style.display === 'none';
      var timeline = document.getElementById('player-timeline');
      if (!playerControlsHidden && focused === timeline && (key === 37 || key === 39)) {
        event.preventDefault();
        seekTimeline(key);
        return;
      }
      playerControls();
      if (playerControlsHidden && (key === 37 || key === 39)) { event.preventDefault(); if (!seekBy(key === 39 ? 10 : -10)) { showUnavailableJump(); } return; }
      if (playerControlsHidden && key >= 37 && key <= 40) {
        focusElement(document.getElementById('player-toggle'));
        event.preventDefault();
        return;
      }
      if (key === 10009 || key === 27 || key === 8 || key === 413) {
        event.preventDefault();
        if (key !== 413 && timelineScrubTarget !== null) { clearTimelineScrub(); updatePlayerTimeline(); }
        else { returnFromPlayer(); }
        return;
      }
      if (key === 415 || key === 19 || key === 10252) {
        event.preventDefault();
        if (playerController && ((key === 415 && playerController.getState() === 'paused') || (key === 19 && playerController.getState() === 'playing') || key === 10252)) { activate(document.getElementById('player-toggle')); }
        return;
      }
      if (key >= 37 && key <= 40) {
        var clipEntry = document.getElementById('clip-entry');
        var playerExit = document.getElementById('player-exit');
        var bottomControls = nodesForZone('player');
        if (focused === timeline) {
          if (key === 38) { focusElement(playerExit); }
          else if (key === 40) { focusElement(bottomControls[bottomControls.length - 1]); }
        } else if (focused === playerExit || focused === clipEntry) {
          if (key === 37 && focused === clipEntry) { focusElement(playerExit); }
          else if (key === 39 && focused === playerExit && isDisplayed(clipEntry)) { focusElement(clipEntry); }
          else if (key === 40) { focusElement(focused === playerExit ? document.getElementById('player-toggle') : timeline); }
        } else if (key === 38) {
          focusElement(playerExit);
        } else if (!playerRetry && key === 39 && focused === bottomControls[bottomControls.length - 1]) {
          focusElement(timeline);
        } else if (key === 37 || key === 39) { moveWithin('player', key === 37 ? -1 : 1); }
        event.preventDefault(); return;
      }
    }
    if (key === 9 && modal) {
      modalNodes = nodesForZone(modal);
      modalIndex = indexOfNode(modalNodes, focused);
      if (modalIndex < 0) { modalIndex = 0; }
      focusElement(modalNodes[(modalIndex + (event.shiftKey ? -1 : 1) + modalNodes.length) % modalNodes.length]);
      event.preventDefault();
    } else if (key >= 37 && key <= 40) {
      previousFocus = focused;
      started = diagnostics ? diagnostics.now() : 0;
      if (move(key)) { event.preventDefault(); }
      if (diagnostics && previousFocus !== focused) {
        diagnostics.record('focus-dom', diagnostics.now() - started);
        frame = window.requestAnimationFrame || window.webkitRequestAnimationFrame;
        if (typeof frame === 'function') { frame.call(window, function () { diagnostics.record('focus-frame-callback', diagnostics.now() - started); }); }
      }
    } else if (key === 13) {
      if (event.target && event.target.tagName === 'INPUT') { return; }
      event.preventDefault();
      if (event.repeat && modal === 'recommendation') { return; }
      if (event.repeat && focused && /^(profile-remove|profile-switch|auth-logout)$/.test(focused.getAttribute('data-action'))) { return; }
      if (pressed && (modal === 'genre-modal' || pressed.getAttribute('data-zone') === 'genre-modal')) { return; }
      clearPressed();
      pressed = focused;
      addClass(pressed, 'is-pressed');
      activate(focused);
    } else if (key === 10009 || key === 27 || (key === 8 && (!event.target || event.target.tagName !== 'INPUT'))) {
      event.preventDefault();
      if (modal === 'recommendation') { recommendationAction('recommendation-close', recNode('close')); }
      else if (modal === 'reading') { activate(document.getElementById('reading-close')); }
      else if (modal === 'person-reading') { activate(document.getElementById('person-reading-close')); }
      else if (modal === 'clip-list') { closeClipList(); }
      else if (modal === 'genre-modal') { closeGenreFilter(); }
      else if (modal === 'discover-options') { closeDiscoverOptions(); }
      else if (modal === 'collection-actor') { closeCollectionActor(); }
      else if (modal === 'connection') { closeConnection(); }
      else if (modal === 'welcome') { closeWelcome(); }
      else if (modal === 'detail') { closeDetail(); }
      else if (page === 'suche' && seriesContext) { backSeries(); }
      else if (page === 'suche' && searchActorId) { backToPeople(); }
      else if (page === 'suche') { closeDiscoverSearch(); }
      else if (page === 'sammlungen' && collectionId) { backToCollections(); }
      else if (page === 'klassiker') { closeClassics(); }
      else if (page === 'start' && focused && focused.getAttribute('data-zone') === 'home-latest') { focusElement(document.getElementById('home-shortcut-latest')); }
      else if (focused && focused.getAttribute('data-zone') !== 'nav') { focusElement(currentNav()); }
      else if (page !== 'start') { setPage('start'); }
      else { focusElement(currentNav()); }
    }
  });

  document.addEventListener('keyup', function (event) {
    var key = event.keyCode || event.which;
    if (key === 13) { clearPressed(); }
    if (timelineSeekHold && key === timelineSeekHold.key) { timelineSeekHold = null; }
  });
  document.getElementById('player-timeline').addEventListener('blur', function () {
    timelineSeekHold = null;
    if (timelineNeedsConfirmation() && timelineScrubTarget !== null) {
      clearTimelineScrub();
      updatePlayerTimeline();
    }
  });
  document.addEventListener('visibilitychange', handleVisibility);
  document.addEventListener('webkitvisibilitychange', handleVisibility);
  document.addEventListener('visibilitychange', function () { resetAvatarIdle(focused); });
  document.addEventListener('webkitvisibilitychange', function () { resetAvatarIdle(focused); });
  window.addEventListener('blur', clearPressed);
  window.addEventListener('blur', function () { resetAvatarIdle(null); });
  window.addEventListener('unload', function () {
    if (updater) { updater.close(); }
    clearClipJobs(); if(clipCreateRequest){clipCreateRequest.abort();clipCreateRequest=null;}if(clipRequest){clipRequest.abort();clipRequest=null;}
    cancelCollectionActorSearch();
    if (actorRankRequest) { actorRankRequest.abort(); actorRankRequest = null; }
    resetCollectionNext();
    cancelLoginQuick();
    if (phoneBridge) { phoneBridge.close(); phoneBridge = null; }
    if (modal === 'player') { stopPlayer(); }
    cancelRequest();
    abortPeople();
    cancelDetailRequests();
    closeAuth();
    abortMovies();
    if (motionPreference && motionPreferenceHandler) {
      try {
        if (typeof motionPreference.removeEventListener === 'function') { motionPreference.removeEventListener('change', motionPreferenceHandler); }
        else if (typeof motionPreference.removeListener === 'function') { motionPreference.removeListener(motionPreferenceHandler); }
      } catch (error) {}
    }
  });
  document.getElementById('genre-results').onscroll = maybeLoadMoreGenres;
  searchInput.oninput = function () { if (page === 'suche') { if (isConnected() && !searchActorId) { peopleStart = 0; peopleTotal = 0; searchPeople(); } else if (!isConnected()) { renderSection(); } } };
  document.getElementById('auth-user').oninput = function () { document.getElementById('auth-password').value = ''; };
  document.getElementById('collection-actor-search').oninput = function () { actorInitialFocus = false; searchCollectionActors(0, true); };
  document.getElementById('collection-actor-clear').onblur = function () { actorInitialFocus = false; };
  document.getElementById('login-user').oninput = function () { cancelRestore(); document.getElementById('login-password').value = ''; };
  document.getElementById('login-password').oninput = function () { cancelRestore(); };
  (function () {
    var loginInputs = [document.getElementById('login-user'), document.getElementById('login-password'), document.getElementById('login-server-input')], i;
    function editStart() { addClass(document.getElementById('login-view'), 'is-editing'); }
    function editEnd() { window.setTimeout(function () { var active = document.activeElement; if (!active || (active.id !== 'login-user' && active.id !== 'login-password' && active.id !== 'login-server-input')) { removeClass(document.getElementById('login-view'), 'is-editing'); fitViewport(); } }, 0); }
    for (i = 0; i < loginInputs.length; i += 1) { loginInputs[i].addEventListener('focus', editStart, false); loginInputs[i].addEventListener('blur', editEnd, false); }
  }());
  serverInput.oninput = function () {
    cancelRestore();
    var base = serverInput.value.replace(/^\s+|\s+$/g, '').replace(/\/+$/, '');
    if (rememberedConnection && rememberedConnection.username) {
      document.getElementById('auth-user').value = rememberedConnection.server === base ? rememberedConnection.username : '';
    }
    document.getElementById('auth-password').value = '';
    updateAuthWarning();
    if (authRequest) {
      authRevision += 1; authRequest.abort(); authRequest = null;
      document.getElementById('auth-password').value = '';
      document.getElementById('auth-user').readOnly = false;
      document.getElementById('auth-password').readOnly = false;
      setConnectionStatus('', 'Adresse geändert. Bitte erneut anmelden.');
    }
    else if (request) { cancelRequest('Adresse geändert. Bitte erneut prüfen.'); }
    else { setConnectionStatus('', 'Noch nicht verbunden'); }
  };
  initializeConnection();
  initializeMotion();
  applyBranding();
  renderCards(document.getElementById('home-cards'), [0, 1, 2, 3, 4]);
  window.onresize = fitViewport;
  window.onload = function () {
    fitViewport();
    updater = window.SmairysUpdater.create((window.SMAIRYS_DEVICE_DEFAULTS || {}).appUpdate, renderUpdate, function () {
      return !document.hidden && !document.webkitHidden && modal !== 'player' && modal !== 'trailer';
    });
    if (updater) { window.setTimeout(function () { updater.check(); }, 0); }
    if (previewMode) { focusElement(currentNav()); restoreSavedSession(); return; }
    showLogin();
    welcomePending = restoreSavedSession();
    if (welcomePending) { loginStatus('Anmeldung wird geprüft …'); }
    else { startLoginQuick(); }
    playIntro();
  };
}());
