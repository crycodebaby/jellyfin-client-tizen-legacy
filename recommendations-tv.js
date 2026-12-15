(function (root) {
  'use strict';

  function create(options) {
    var config = options.config;
    var base = config && config.url;
    var routes = { contacts: 1, send: 1, inbox: 1, offer: 1, acknowledge: 1, film: 1 };
    var session = null;
    var requests = [];
    var polling = null;
    var timer = null;
    var failures = 0;
    var items = [];
    var offerCheckpoint = null;
    var initialOfferChecked = false;
    var waitingOffer = null;
    var lastPresentedOffer = null;
    var pending = {};
    var pendingRequests = {};
    var drafts = [];
    var nextDelay = 30000;
    var enabled = typeof base === 'string' && /^https:\/\/[A-Za-z0-9.-]+(?::[0-9]{1,5})?\/?$/.test(base) &&
      typeof config.mediaServer === 'string' && !!config.mediaServer;

    function cancelTimer() {
      if (timer !== null) { root.clearTimeout(timer); timer = null; }
    }

    function call(route, payload, callback) {
      var owner = session;
      var request;
      var cancelled = false;
      if (!session || !Object.prototype.hasOwnProperty.call(routes, route)) { return null; }
      request = options.transport.request({
        method: 'POST', url: base.replace(/\/$/, '') + '/api/recommendations/' + route,
        headers: { Authorization: 'Bearer ' + owner.token, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload), timeout: 9000
      }, function (error, data) {
        var index = requests.indexOf(request);
        if (index >= 0) { requests.splice(index, 1); }
        if (!cancelled && session === owner) { callback(error, data); }
      });
      requests.push(request);
      return {
        abort: function () {
          cancelled = true;
          var index = requests.indexOf(request);
          if (index >= 0) { requests.splice(index, 1); }
          request.abort();
        }
      };
    }

    function schedule(delay) {
      cancelTimer();
      if (session && options.visible()) {
        timer = root.setTimeout(function () { timer = null; refresh(); }, delay);
      }
    }

    function validItem(item) {
      return item && /^[a-f0-9-]{36}$/i.test(item.id) && typeof item.senderName === 'string' &&
        typeof item.acknowledged === 'boolean' && item.film && /^[a-f0-9]{32}$/i.test(item.film.id) &&
        typeof item.film.title === 'string';
    }

    function storageKey(kind) {
      return 'smairys.recommendations.' + kind + ':' + config.mediaServer + ':' + session.userId;
    }

    function loadPending() {
      try {
        var saved = JSON.parse(root.localStorage.getItem(storageKey('ack')) || '[]');
        if (!Array.isArray(saved)) { return; }
        saved.slice(-64).forEach(function (id) { if (typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id)) { pending[id] = true; } });
      } catch (ignore) {}
    }

    function savePending() {
      try { root.localStorage.setItem(storageKey('ack'), JSON.stringify(Object.keys(pending).slice(-64))); } catch (ignore) {}
    }

    function validDraft(entry) {
      return entry && typeof entry.movieId === 'string' && /^[a-f0-9]{32}$/i.test(entry.movieId) &&
        entry.selected && typeof entry.selected.id === 'string' && /^[a-f0-9]{32}$/i.test(entry.selected.id) &&
        typeof entry.selected.name === 'string' && entry.selected.name.length <= 80 &&
        typeof entry.operation === 'string' && /^[A-Za-z0-9-]{1,80}$/.test(entry.operation) &&
        typeof entry.expires === 'number' && entry.expires > Date.now();
    }

    function loadDrafts() {
      try {
        var saved = JSON.parse(root.localStorage.getItem(storageKey('drafts')) || '[]');
        if (Array.isArray(saved)) { drafts = saved.filter(validDraft).slice(-16); }
      } catch (ignore) {}
    }

    function draftFor(movieId) {
      return drafts.filter(function (entry) { return entry.movieId === movieId && validDraft(entry); })[0];
    }

    function rememberDraft(movieId, selected, operation) {
      if (!session) { return; }
      var entry = selected && { movieId: movieId, selected: { id: selected.id, name: selected.name },
        operation: operation, expires: Date.now() + 24 * 60 * 60 * 1000 };
      drafts = drafts.filter(function (existing) { return existing.movieId !== movieId && validDraft(existing); });
      if (validDraft(entry)) { drafts.push(entry); }
      drafts = drafts.slice(-16);
      try { root.localStorage.setItem(storageKey('drafts'), JSON.stringify(drafts)); } catch (ignore) {}
    }

    function acknowledge(id) {
      if (!session || !/^[a-f0-9-]{36}$/i.test(id)) { return; }
      pending[id] = true;
      savePending();
      items.forEach(function (item) { if (item.id === id) { item.acknowledged = true; } });
      if (pendingRequests[id]) { return; }
      pendingRequests[id] = true;
      call('acknowledge', { id: id }, function (error) {
        delete pendingRequests[id];
        if (!error || error.status === 404) { delete pending[id]; savePending(); }
      });
    }

    function readItems(data) {
      return data.items.filter(validItem).map(function (item) {
        if (pending[item.id]) { item.acknowledged = true; }
        return item;
      });
    }

    function refresh() {
      if (!session || !options.visible() || polling) { return; }
      cancelTimer();
      if (!options.canPoll()) { schedule(3000); return; }
      var offerRequest = initialOfferChecked ? { followup: true } : {};
      if (offerCheckpoint) { offerRequest.after = offerCheckpoint; }
      if (waitingOffer) { offerRequest.waiting = waitingOffer; }
      polling = call('offer', offerRequest, function (error, data) {
        polling = null;
        if (error || !data || !Array.isArray(data.items)) {
          failures += 1;
          if (error && (error.status === 401 || error.status === 403)) { items = []; }
          options.onInbox(items, error || { type: 'parse' });
          schedule(Math.min(nextDelay * Math.pow(2, failures - 1), 120000));
          return;
        }
        failures = 0;
        initialOfferChecked = true;
        offerCheckpoint = typeof data.checkpoint === 'string' && /^[a-f0-9-]{36}$/i.test(data.checkpoint) ? data.checkpoint : null;
        items = readItems(data);
        waitingOffer = offerCheckpoint && items[0] && !items[0].acknowledged && items[0].id !== lastPresentedOffer ? items[0].id : null;
        Object.keys(pending).forEach(acknowledge);
        options.onInbox(items, null);
        schedule(nextDelay);
      });
    }

    function setSession(next, mediaServer) {
      var owner = enabled && mediaServer === config.mediaServer && next &&
        typeof next.userId === 'string' && typeof next.token === 'string' && /^[A-Za-z0-9._~-]{1,512}$/.test(next.token) ? next : null;
      if ((owner === null && session === null) ||
          (owner && session && session.userId === owner.userId && session.token === owner.token)) { return !!session; }
      session = null;
      requests.forEach(function (request) { request.abort(); });
      requests = []; polling = null; failures = 0; items = []; pending = {}; pendingRequests = {}; drafts = [];
      offerCheckpoint = waitingOffer = lastPresentedOffer = null;
      initialOfferChecked = false;
      cancelTimer();
      options.onInbox(items, null);
      session = owner;
      if (session) { loadPending(); loadDrafts(); schedule(0); }
      return !!session;
    }

    function visibility() {
      if (!options.visible()) {
        cancelTimer();
        items = [];
        if (polling) { polling.abort(); polling = null; }
      } else if (session) { schedule(0); }
    }

    function consumeOffer(id) {
      lastPresentedOffer = id;
      if (waitingOffer === id) { waitingOffer = null; }
    }

    function page(after, callback) {
      return call('inbox', after ? { after: after } : {}, function (error, data) {
        if (error || !data || !Array.isArray(data.items)) { callback(error || { type: 'parse' }); return; }
        callback(null, readItems(data), typeof data.next === 'string' && /^[a-f0-9-]{36}$/i.test(data.next) ? data.next : null);
      });
    }

    return { setSession: setSession, refresh: refresh, visibility: visibility, call: call, acknowledge: acknowledge, page: page,
      draftFor: draftFor, rememberDraft: rememberDraft, consumeOffer: consumeOffer,
      enabled: function () { return !!session; }, items: function () { return items.slice(); } };
  }

  function createOfferQueue() {
    var seen = Object.create(null);
    var pending = '';
    function consider(items) {
      if (pending && !items.some(function (item) { return item.id === pending && !item.acknowledged; })) { pending = ''; }
      items.forEach(function (item) {
        if (!pending && !seen[item.id] && !item.acknowledged) { pending = item.id; }
        seen[item.id] = true;
      });
      return !!pending;
    }
    return {
      consider: consider,
      get: function (items) { return items.filter(function (item) { return item.id === pending && !item.acknowledged; })[0]; },
      dismiss: function (id) { if (pending === id) { pending = ''; } },
      reset: function () { seen = Object.create(null); pending = ''; }
    };
  }

  root.SMAIRYS_RECOMMENDATIONS = { create: create, createOfferQueue: createOfferQueue };
}(window));
