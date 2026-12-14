const CACHE_NAME = 'highreach-v2';

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll([
                '/icon.svg',
            ]);
        })
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Never intercept non-GET requests, navigations, Next.js assets, or API routes
    if (
        request.method !== 'GET' ||
        request.mode === 'navigate' ||
        url.pathname.startsWith('/_next/') ||
        url.pathname.startsWith('/api/')
    ) {
        return;
    }

    event.respondWith(
        caches.match(request).then((response) => {
            return response || fetch(request);
        })
    );
});
