const CACHE = 'org-editor-v1';
const SCOPE = self.registration.scope;
const ROOT = new URL('./', SCOPE).href;
const MANIFEST = new URL('./manifest.webmanifest', SCOPE).href;
const CORE = [
  ROOT,
  MANIFEST,
  new URL('./favicon.png', SCOPE).href,
  new URL('./logo-128.png', SCOPE).href,
  new URL('./logo.png', SCOPE).href,
  new URL('./icons/apple-touch-icon.png', SCOPE).href,
  new URL('./icons/icon-192.png', SCOPE).href,
  new URL('./icons/icon-512.png', SCOPE).href,
];

async function cacheResponse(cache, request, response) {
  if (response && response.ok) {
    await cache.put(request, response.clone());
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const response = await fetch(ROOT, { cache: 'reload' });
      if (response.ok) {
        await cache.put(ROOT, response.clone());
        const html = await response.clone().text();
        const urls = new Set(CORE);
        for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
          const url = new URL(match[1], ROOT);
          const inScope = url.origin === self.location.origin && url.href.startsWith(SCOPE);
          if (inScope && !url.pathname.endsWith('/sw.js')) {
            urls.add(url.href);
          }
        }
        await Promise.all(
          [...urls].map(async (url) => {
            try {
              const res = await fetch(url, { cache: 'reload' });
              await cacheResponse(cache, url, res);
            } catch {
              // A missing optional asset must not block the service worker.
            }
          }),
        );
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith('/sw.js')) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(CACHE);
          await cacheResponse(cache, ROOT, response);
          return response;
        } catch {
          const cache = await caches.open(CACHE);
          return (
            (await cache.match(request)) ||
            (await cache.match(ROOT)) ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
          );
        }
      })(),
    );
    return;
  }

  if (url.pathname.endsWith('/manifest.webmanifest') || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(CACHE);
          await cacheResponse(cache, request, response);
          return response;
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match(request)) || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) {
        return cached;
      }
      const response = await fetch(request);
      const cache = await caches.open(CACHE);
      await cacheResponse(cache, request, response);
      return response;
    })(),
  );
});
