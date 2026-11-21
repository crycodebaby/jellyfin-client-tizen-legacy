'use strict';

const fs = require('node:fs');

function pairedDefaults(source, pairingFile) {
  if (!pairingFile) return source;
  const { url, id, token } = JSON.parse(fs.readFileSync(pairingFile, 'utf8').replace(/^\uFEFF/, ''));
  if (typeof url !== 'string' || !/^https?:\/\/[a-z0-9.-]+(?::[0-9]{2,5})?$/i.test(url) ||
      typeof id !== 'string' || !/^[a-z0-9-]{1,32}$/.test(id) ||
      typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw new Error('Ungültige TV-Update-Kopplung.');
  }
  return source + '\nwindow.SMAIRYS_DEVICE_DEFAULTS.appUpdate = ' + JSON.stringify({ url, id, token }) + ';\n';
}

module.exports = { pairedDefaults };
