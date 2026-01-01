const CACHE_NAME = 'jamz-v1';
const ASSETS = [
    './',
    './index.html',
    './create.html',
    './join.html',
    './room.html',
    './offline.html',
    './css/style.css',
    './js/app.js',
    './js/room.js',
    './js/player.js',
    './js/sync.js'
    // Icons will be cached dynamically or if explicit
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS);
        })
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request).then((response) => {
            return response || fetch(event.request).catch(() => {
                if (event.request.mode === 'navigate') {
                    return caches.match('./offline.html');
                }
            });
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});
