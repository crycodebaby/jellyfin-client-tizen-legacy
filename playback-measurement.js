(function (root) {
  'use strict';
  var sequence = 0;
  var settings = (root.SMAIRYS_DEVICE_DEFAULTS || {}).playbackMeasurement;
  var enabled = settings && /^http:\/\/[0-9.]+:\d{2,5}$/.test(settings.url) && /^[a-f0-9]{64}$/.test(settings.token);

  function now() {
    return root.performance && typeof root.performance.now === 'function' ? root.performance.now() : Date.now();
  }

  function start(forceHls) {
    if (!enabled) { return null; }
    var id = Date.now().toString(36) + (++sequence).toString(36);
    var starts = { details: now() };
    var count = 0;
    var mode = forceHls ? 'hls' : 'auto';
    function begin(phase) { starts[phase] = now(); }
    function end(phase, outcome) {
      if (typeof starts[phase] !== 'number' || count >= 40) { return; }
      var duration = Math.round(now() - starts[phase]);
      delete starts[phase]; count += 1;
      root.SMAIRYS_HTTP.request({
        method: 'POST', url: settings.url + '/measure', timeout: 2500, emptyResponse: true,
        headers: { Authorization: 'Bearer ' + settings.token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ run: id, mode: mode, phase: phase, ms: Math.max(0, Math.min(600000, duration)), outcome: outcome })
      }, function () {});
    }
    return { begin: begin, end: end };
  }

  root.SMAIRYS_MEASUREMENT = { enabled: !!enabled, start: start };
}(window));
