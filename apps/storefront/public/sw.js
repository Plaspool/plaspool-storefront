const CACHE = 'plaspool-offline-v2';
const PAGE = '/offline.html';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(PAGE, { cache: 'reload' }))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/* Only a page visit that failed is touched. No page or price is ever kept. */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  event.respondWith(visit(request));
});

async function visit(request) {
  try {
    const response = await fetch(request);
    if (response.status < 500 || response.headers.has('x-plaspool-page')) return response;
    return (await caches.match(PAGE)) ?? response;
  } catch (err) {
    const page = await caches.match(PAGE);
    if (page) return page;
    throw err;
  }
}
