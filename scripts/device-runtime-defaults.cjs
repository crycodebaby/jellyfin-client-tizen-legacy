'use strict';

const fs = require('node:fs');
const { pairedDefaults } = require('./update-pairing.cjs');
const { measuredDefaults } = require('./playback-probe.cjs');

function runtimeDefaults(source, { pairingFile, recommendationsFile, measurementFile, target = 'legacy' }) {
  runtimeDirectoryName(target);
  if (measurementFile && target !== 'tizen9') {
    throw new Error('Die AVPlay-Messung benötigt das Tizen-9-Profil.');
  }
  let defaults = pairedDefaults(source, pairingFile);
  if (target === 'tizen9') {
    defaults += '\nwindow.SMAIRYS_DEVICE_DEFAULTS.tvTarget = "tizen9";\n';
  }
  if (measurementFile) { defaults = measuredDefaults(defaults, measurementFile); }
  return recommendationDefaults(defaults, recommendationsFile);
}

function recommendationDefaults(source, recommendationsFile) {
  if (!recommendationsFile) { return source; }
  const data = JSON.parse(fs.readFileSync(recommendationsFile, 'utf8').replace(/^\uFEFF/, ''));
  if (!data || Object.keys(data).length !== 2 || typeof data.url !== 'string' || typeof data.mediaServer !== 'string' ||
      !/^https:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?\/?$/i.test(data.url) ||
      !/^https?:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?(?:\/[a-z0-9._~-]+)*\/?$/i.test(data.mediaServer)) {
    throw new Error('Ungültige private Vorgabe für Filmvorschläge.');
  }
  const url = new URL(data.url).origin;
  const media = new URL(data.mediaServer);
  const defaults = { url, mediaServer: (media.origin + media.pathname).replace(/\/+$/, '') };
  return source + '\nwindow.SMAIRYS_DEVICE_DEFAULTS.recommendations = ' + JSON.stringify(defaults) + ';\n';
}

function runtimeDirectoryName(target) {
  if (target === 'legacy') { return 'runtime'; }
  if (target === 'tizen9') { return 'runtime-tizen9'; }
  throw new Error('Unbekanntes Tizen-Buildprofil.');
}

function privateRuntimeSettings(env = process.env) {
  return { target: env.SMAIRYS_TV_TARGET || 'legacy', pairingFile: env.SMAIRYS_UPDATE_PAIRING,
    recommendationsFile: env.SMAIRYS_RECOMMENDATIONS_CONFIG, measurementFile: env.SMAIRYS_PLAYBACK_MEASUREMENT_CONFIG };
}

module.exports = { privateRuntimeSettings, runtimeDefaults, runtimeDirectoryName };
