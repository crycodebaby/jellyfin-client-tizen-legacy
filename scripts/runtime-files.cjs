'use strict';

const path = require('node:path');
const root = path.resolve(__dirname, '..');

function runtimeFiles() {
  return [
    'LICENSE', 'config.xml', 'index.html', 'styles.css', 'motion.css', 'app.js', 'banner-texts.js', 'diagnostics.js', 'jellyfin-http.js', 'jellyfin-client.js', 'companion-tv.js', 'updater-tv.js', 'device-defaults.js', 'playback.js', 'playback-measurement.js', 'avplay-adapter.js', 'clip-selection.js',
    'recommendations-tv.js', 'branding/config.js', 'branding/app-icon.png', 'branding/tv-mark.png', 'branding/tv-icon.png',
    'assets/duo.svg', 'assets/hero-landscape.svg', 'assets/portrait.svg',
    'assets/home-latest.jpg', 'assets/home-classics.jpg',
    'assets/home-latest-panorama.jpg', 'assets/home-classics-panorama.jpg',
    'assets/poster-collection.svg', 'assets/poster-dunes.svg', 'assets/poster-horizon.svg',
    'assets/poster-night.svg', 'assets/poster-orbit.svg', 'assets/poster-tide.svg'
  ];
}

module.exports = { root, runtimeFiles };
