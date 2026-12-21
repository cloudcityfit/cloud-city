// Cloud City service worker: keeps the whole app on the phone so it opens and logs with no signal.
// Bump VERSION whenever any app file changes, so phones pick up the new files.
const VERSION = 'cc-v1.0.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/clouds.js', 'js/crew.js', 'js/store.js', 'js/engine/program.js', 'js/engine/progress.js', 'js/engine/points.js',
  'js/data/exercises.js', 'js/data/science.js', 'js/data/videos.js',
  'img/sky.jpg', 'img/logo-cloud-city-black.png', 'img/logo-cloud-city.svg', 'img/icons/today.svg', 'img/icons/progress.svg', 'img/icons/crew.svg', 'img/icons/me.svg', 'img/cloudman-glow.png', 'img/cloudman-captain.png', 'img/crew-handshake.png', 'img/cloud-face.png', 'img/cloudman-flex.png', 'img/cloudman-best.png', 'img/cloudman-rest.png', 'img/cloudman-waiting.png', 'img/cloudman-king.png', 'img/cloudman-stand.png',
  'img/icon-192.png', 'img/icon-512.png', 'img/icon-maskable-512.png', 'img/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// App files: cache first (instant, works offline). Anything else: network.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/video/')) return; // finish videos stream straight from the web (too big to keep offline)
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
