'use strict';

const fs = require('node:fs');
const { pairedDefaults } = require('./update-pairing.cjs');

function runtimeDefaults(source, { pairingFile, recommendationsFile }) {
  const withPairing = pairedDefaults(source, pairingFile);
  if (!recommendationsFile) { return withPairing; }
  const data = JSON.parse(fs.readFileSync(recommendationsFile, 'utf8').replace(/^\uFEFF/, ''));
  if (!data || Object.keys(data).length !== 2 || typeof data.url !== 'string' || typeof data.mediaServer !== 'string' ||
      !/^https:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?\/?$/i.test(data.url) ||
      !/^https?:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?(?:\/[a-z0-9._~-]+)*\/?$/i.test(data.mediaServer)) {
    throw new Error('Ungültige private Vorgabe für Filmvorschläge.');
  }
  const url = new URL(data.url).origin;
  const media = new URL(data.mediaServer);
  const defaults = { url, mediaServer: (media.origin + media.pathname).replace(/\/+$/, '') };
  return withPairing + '\nwindow.SMAIRYS_DEVICE_DEFAULTS.recommendations = ' + JSON.stringify(defaults) + ';\n';
}

function privateRuntimeSettings(env = process.env) {
  return { pairingFile: env.SMAIRYS_UPDATE_PAIRING, recommendationsFile: env.SMAIRYS_RECOMMENDATIONS_CONFIG };
}

module.exports = { privateRuntimeSettings, runtimeDefaults };
