const CACHE_PREFIX = 'lilax-labs-';
const SHELL_CACHE = `${CACHE_PREFIX}shell-v15`;
const WEATHER_CACHE = `${CACHE_PREFIX}weather-v2`;
const scopeURL = new URL(self.registration.scope);
const SHELL_FILES = [
  './', './index.html', './style.css?v=15', './script.js?v=15', './config.js',
  './assets/lilax-mark.svg', './assets/winter-aurora.webp', './assets/lilax-weather-track.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(SHELL_FILES.map((path) => new Request(new URL(path, scopeURL), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && ![SHELL_CACHE, WEATHER_CACHE].includes(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Live Ottawa weather: return the last known response immediately while refreshing it.
  if (url.hostname === 'api.open-meteo.com' && url.pathname.startsWith('/v1/forecast')) {
    const cachePromise = caches.open(WEATHER_CACHE);
    const cachedPromise = cachePromise.then((cache) => cache.match(request));
    const updatePromise = cachePromise.then((cache) => fetch(request).then((response) => {
      if (response && response.ok) return cache.put(request, response.clone()).then(() => response);
      return response;
    }));
    // Extend the fetch event before yielding; this refreshes the forecast in the background.
    event.waitUntil(updatePromise.then(() => undefined).catch(() => undefined));
    event.respondWith(cachedPromise.then((cached) => {
      if (cached) return cached;
      return updatePromise.catch(() => new Response('{\"error\":\"offline\",\"cached\":false}', {
        status: 503, headers: { 'Content-Type': 'application/json' }
      }));
    }));
    return;
  }

  if (url.origin !== self.location.origin || url.href.includes('/sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      try {
        const response = await fetch(request);
        if (response && response.ok) cache.put(new URL('./index.html', scopeURL), response.clone());
        return response;
      } catch (_) {
        return (await cache.match(new URL('./index.html', scopeURL))) || Response.error();
      }
    })());
    return;
  }

  // Cache local versioned CSS/JS/fonts/images/audio. Skip range requests for media.
  if (request.headers.has('range')) return;
  const isAppAsset = /\.(?:css|js|svg|webp|png|woff2?|mp3)$/i.test(url.pathname) || url.pathname.endsWith('/config.js');
  if (!isAppAsset) return;
  event.respondWith((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) cache.put(request, response.clone());
      return response;
    } catch (_) { return Response.error(); }
  })());
});
