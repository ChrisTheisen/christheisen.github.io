const CACHE_NAME = 'quarks-cache-v0.4';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './favicon.ico',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './src/numbers.js',
  './src/amount.js',
  './src/graph.js',
  './src/items.js',
  './src/recipes.js',
  './src/data.js',
  './src/util.js',
  './src/transmuter.js',
  './src/inventory.js',
  './src/enhancements.js',
  './src/story.js',
  './src/menu.js',
  './src/contextHelp.js',
  './src/game.js'
];

// Install: Cache all game files
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

// Activate: Delete old game caches on version update
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: Serve cached files first for instant offline play
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      return cachedResponse || fetch(event.request);
    })
  );
});
