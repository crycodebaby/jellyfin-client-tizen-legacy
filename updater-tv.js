(function () {
  'use strict';

  var storageKey = 'smairys.update.device.v1';
  var versionPattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;

  function valid(settings) {
    return settings && typeof settings.url === 'string' &&
      /^https?:\/\/[a-z0-9.-]+(?::[0-9]{2,5})?$/i.test(settings.url) &&
      typeof settings.id === 'string' && /^[a-z0-9-]{1,32}$/.test(settings.id) &&
      typeof settings.token === 'string' && /^[a-f0-9]{64}$/.test(settings.token);
  }

  function deviceSettings(defaults) {
    try {
      if (valid(defaults)) {
        window.localStorage.setItem(storageKey, JSON.stringify(defaults));
        return defaults;
      }
      var stored = JSON.parse(window.localStorage.getItem(storageKey));
      return valid(stored) ? stored : null;
    } catch (error) { return null; }
  }

  function create(defaults, render, canPoll) {
    var version, settings, timer = null, request = null, requestingInstall = false;
    var available = '', job = null, lastDone = '', closed = false, lastPendingResponse = 0;
    try { version = window.tizen.application.getCurrentApplication().appInfo.version; } catch (error) { return null; }
    if (typeof version !== 'string' || !versionPattern.test(version)) { return null; }
    settings = deviceSettings(defaults);
    if (!settings) { return null; }

    var errorLabels = {
      offline: 'Fernseher für Updates nicht erreichbar.',
      'wrong-device': 'Fernseher-Zuordnung prüfen.',
      unconfirmed: 'Update-Start nicht bestätigt.',
      expired: 'Update erneut auswählen.',
      package: 'Update-Paket am PC prüfen.',
      certificate: 'Signatur am PC prüfen.',
      'developer-mode': 'Entwicklerverbindung prüfen.',
      busy: 'Ein anderer TV wird gerade aktualisiert.',
      changed: 'Die verfügbare Version hat sich geändert.'
    };

    function pending() {
      return job && /^(checking|installing|starting|recovering)$/.test(job.state);
    }

    function schedule(delay) {
      if (timer !== null) { window.clearTimeout(timer); }
      if (!closed) { timer = window.setTimeout(function () { timer = null; check(); }, delay); }
    }

    function busy() { return requestingInstall || (!!pending() && new Date().getTime() - lastPendingResponse < 15000); }

    function show(text, success, phase) {
      render({ visible: !!available || !!pending(), busy: busy(), text: text || '', success: !!success,
        phase: phase || (requestingInstall ? 'requesting' : (job && job.state) || 'idle'),
        version: available || (job && job.version) || '' });
    }

    function send(action) {
      var xhr, finished = false;
      if (closed || request) { return; }
      xhr = new XMLHttpRequest();
      request = xhr;

      function complete(failed) {
        var reply, text = '', success = false;
        if (finished || closed) { return; }
        finished = true;
        if (request !== xhr) { return; }
        request = null;
        requestingInstall = false;
        if (!failed) {
          try { reply = JSON.parse(xhr.responseText); } catch (error) {}
        }
        if (reply && xhr.status >= 200 && xhr.status < 300 && typeof reply.available === 'string') {
          available = versionPattern.test(reply.available) ? reply.available : '';
          job = reply.job;
          if (pending()) { lastPendingResponse = new Date().getTime(); text = job.state === 'recovering' ? 'Update wird geprüft …' : (job.state === 'starting' ? 'Smairys startet …' : 'Wird aktualisiert …'); }
          else if (job && job.state === 'failed') { text = errorLabels[job.reason] || 'Update fehlgeschlagen.'; }
          else if (job && job.state === 'done' && lastDone !== job.version) {
            lastDone = job.version;
            try {
              if (window.localStorage.getItem(storageKey + '.confirmed') !== version) {
                window.localStorage.setItem(storageKey + '.confirmed', version);
                text = 'Update installiert';
                success = true;
              }
            } catch (error) {}
          }
          show(text, success);
        } else if (action === 'install' || pending()) {
          show((reply && errorLabels[reply.reason]) || 'Update-PC nicht erreichbar.', false,
            reply && errorLabels[reply.reason] ? 'failed' : 'offline');
        }
        // A lost install response can still mean Windows accepted it. Recheck promptly.
        schedule(pending() || action === 'install' ? 2500 : 300000);
      }

      try {
        xhr.open('POST', settings.url + '/v1/' + action, true);
        xhr.timeout = 3500;
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.setRequestHeader('Authorization', 'Bearer ' + settings.token);
        xhr.setRequestHeader('X-Smairys-TV', settings.id);
        xhr.onload = function () { complete(false); };
        xhr.onerror = xhr.ontimeout = function () { complete(true); };
        xhr.send(JSON.stringify({ current: version, target: action === 'install' ? available : '' }));
      } catch (error) { complete(true); }
    }

    function check() {
      if (!canPoll()) { schedule(pending() ? 2500 : 60000); return; }
      send('check');
    }

    return {
      check: check,
      busy: busy,
      install: function () {
        var previous;
        if (!available || requestingInstall || pending() || !canPoll()) { return; }
        if (request) {
          previous = request;
          request = null;
          previous.abort();
        }
        requestingInstall = true;
        show('Wird aktualisiert …');
        send('install');
      },
      close: function () {
        closed = true;
        if (timer !== null) { window.clearTimeout(timer); }
        if (request) { request.abort(); }
      }
    };
  }

  window.SmairysUpdater = { create: create };
}());
