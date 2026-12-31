const CACHE = 'plaspool-offline-v2';
const PAGE = '/offline.html';
const STYLES = 'plaspool-styles-v1';
const STYLES_KEPT = 40;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request(PAGE, { cache: 'reload' }))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== STYLES).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

/* Styling and fonts are kept, and a failed page visit gets the offline page. No page or price is ever kept. */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && /^\/_next\/static\/.+\.(css|woff2)$/.test(url.pathname)) {
    event.respondWith(style(event));
    return;
  }
  if (request.mode !== 'navigate') return;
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

/* These file names change whenever their content does, so a kept copy is never out of date. */
async function style(event) {
  const { request } = event;
  const cache = await caches.open(STYLES);
  const kept = await cache.match(request.url);
  if (kept) return kept;
  const response = await fetch(request.url).catch(
    () => new Promise((done) => setTimeout(done, 500)).then(() => fetch(request.url)),
  );
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(
      cache
        .put(request.url, copy)
        .then(() => cache.keys())
        .then((keys) => Promise.all(keys.slice(0, -STYLES_KEPT).map((key) => cache.delete(key))))
        .catch(() => {}),
    );
  }
  return response;
}
