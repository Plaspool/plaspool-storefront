const CACHE = 'plaspool-offline-v2';
const PAGE = '/offline.html';
const STYLES = 'plaspool-styles-v1';
const STYLES_KEPT = 40;
/* For a page saved before the style guard existed. A newer page shows the guard's own panel. */
const BARE = `html:not(:has(#style-guard)){background:#fff}
html:not(:has(#style-guard)) body{display:none}
html:not(:has(#style-guard))::before{content:"Weak connection\\A Refresh this page to try again.";white-space:pre-line;display:block;padding:35vh 24px 0;color:#0a0a0a;font:18px/1.8 ui-monospace,Menlo,Consolas,monospace;text-align:center}`;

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
  ).catch(() => new Response(BARE, { headers: { 'content-type': 'text/css', 'x-plaspool-style': 'dropped' } }));
  if (response.headers.get('x-plaspool-style') === 'dropped') return response;
  if (!response.ok || response.headers.get('x-plaspool-style') === 'gone') {
    event.waitUntil(refresh(event.clientId));
    return response;
  }
  const copy = response.clone();
  event.waitUntil(
    cache
      .put(request.url, copy)
      .then(() => cache.keys())
      .then((keys) => Promise.all(keys.slice(0, -STYLES_KEPT).map((key) => cache.delete(key))))
      .catch(() => {}),
  );
  return response;
}

/* The browser showed its saved copy of a page from an earlier release. Visiting again fetches today's. */
const refreshed = new Map();
async function refresh(id) {
  const page = id && (await self.clients.get(id));
  if (!page || Date.now() - (refreshed.get(page.url) ?? 0) < 15000) return;
  refreshed.set(page.url, Date.now());
  await page.navigate(page.url).catch(() => {});
}
