// Cloud City service worker: keeps the whole app on the phone so it opens and logs with no signal.
// Bump VERSION whenever any app file changes, so phones pick up the new files.
const VERSION = 'cc-v1.0.0';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/barlow-condensed-700.woff2', 'fonts/barlow-condensed-800.woff2',
  'js/app.js', 'js/clouds.js', 'js/crew.js', 'js/store.js', 'js/engine/program.js', 'js/engine/progress.js', 'js/engine/points.js', 'js/engine/restore.js',
  'js/data/exercises.js', 'js/data/science.js', 'js/data/videos.js',
  'img/sky.webp', 'img/logo-cloud-city-black.webp', 'img/logo-cloud-city.svg', 'img/icons/today.svg', 'img/icons/progress.svg', 'img/icons/crew.svg', 'img/icons/me.svg', 'img/cloudman-glow.webp', 'img/cloudman-captain.webp', 'img/crew-handshake.webp', 'img/cloud-face.png', 'img/cloudman-flex.webp', 'img/cloudman-best.webp', 'img/cloudman-rest.webp', 'img/cloudman-waiting.webp', 'img/cloudman-king.webp', 'img/cloudman-stand.webp', 'img/cloudman-gym.webp', 'img/gym-brick.webp', 'img/gym-garage.webp', 'img/gym-dungeon.webp', 'img/gym-beach.webp', 'img/gym-viking.webp', 'img/gym-pirate.webp', 'img/gym-space.webp', 'img/gym-cats.webp', 'img/gym-glam.webp', 'img/gym-fairy.webp', 'img/gym-plants.webp', 'img/gym-dog.webp',
  'img/icon-192.png', 'img/icon-512.png', 'img/icon-maskable-512.png', 'img/apple-touch-icon.png',
];

// 'reload' skips the browser's own 10-minute copy, so a phone never saves an old file under the new version.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
