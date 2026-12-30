/* BUSAN REAL GUIDE · 釜山リアルガイド — Service Worker (PWA)
 *
 *  · HTML navigations : Network-First  (opening offline falls back to the cached page)
 *  · Same-origin static assets : Stale-While-Revalidate
 *  · Cross-origin requests (Supabase auth/db, GA4, Open-Meteo, open.er-api,
 *    jsDelivr, unpkg, OpenStreetMap tiles …) are NEVER intercepted.
 *  · Only paths under this site's scope (/busan-guide/) are handled, because
 *    several GitHub Pages sites share the samsam09658-byte.github.io origin.
 *
 *  When you deploy changed HTML/CSS/JS, bump CACHE_VERSION so returning
 *  visitors receive the new file set on their next launch.
 */
const CACHE_PREFIX = 'busan-guide-';
const CACHE_VERSION = 'v20261230a';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

/* Relative to the worker scope → https://…/busan-guide/<path> */
const PRECACHE = [
  'index.html',
  'zh-tw/index.html',
  'en/index.html',
  'ko/index.html',
  'manifest.webmanifest',
  'zh-tw/manifest.webmanifest',
  'en/manifest.webmanifest',
  'ko/manifest.webmanifest',
  'assets/style.css',
  'assets/app.js',
  'assets/saved.js',
  'assets/community.js',
  'assets/explore.js',
  'assets/share.js',
  'assets/pwa.js',
  'assets/logo.svg',
  'assets/favicon.svg',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/apple-touch-icon.png',
  'assets/mascot-jp.png',
  'assets/mascot-tw.png',
  'assets/mascot-jp-sm.png',
  'assets/mascot-tw-sm.png',
  'assets/icon-tw-192.png',
  'assets/icon-tw-512.png',
  'assets/apple-touch-icon-tw.png',
  'assets/photos/photospot-dadaepo-1.jpg',
  'assets/photos/photospot-dadaepo-2.jpg',
  'assets/photos/photospot-dadaepo-3.jpg',
  'assets/photos/photospot-bay101.jpg',
  'assets/photos/photospot-gwangan-sunset.jpg',
  'assets/photos/photospot-samnak-cherry.jpg',
  'assets/photos/nampo-oliveyoung-kiosk.jpg',
  'assets/photos/nampo-oliveyoung-floor.jpg',
  'assets/photos/nampo-oliveyoung-torriden.jpg',
  'assets/photos/nampo-oliveyoung-iope.jpg',
  'assets/photos/nampo-oliveyoung-skin.jpg',
  'assets/photos/nampo-gwangbok-street.jpg',
  'assets/photos/nampo-hanilsa-front.jpg',
  'assets/photos/nampo-hanilsa-ssanghwa.jpg',
  'assets/photos/nampo-nightmarket-menu.jpg',
  'assets/photos/nampo-nightmarket-fry.jpg',
  'assets/photos/nampo-nightmarket-board.jpg',
  'assets/photos/nampo-haenyeo-platter.jpg',
  'assets/photos/nampo-haenyeo-grill.jpg',
  'assets/photos/nampo-haenyeo-menu.jpg',
  'assets/photos/nampo-haenyeo-mussel.jpg',
  'assets/photos/nampo-haenyeo-sannakji.jpg',
  'assets/photos/hotel-tt-night.jpg',
  'assets/photos/hotel-tt-day.jpg',
  'assets/photos/hotel-tt-tub.jpg',
  'assets/photos/hotel-tt-sauna.jpg',
  'assets/photos/hotel-tt-bath.jpg'
];

const SCOPE_URL = new URL(self.registration.scope);
const SCOPE_PATH = SCOPE_URL.pathname;                     // '/busan-guide/'
const SCOPE_BARE = SCOPE_PATH.replace(/\/$/, '');          // '/busan-guide'
const SW_PATH = new URL(self.location.href).pathname;      // '/busan-guide/sw.js'

/* Normalise a URL to a query-less cache key; folders map to index.html */
function cacheKey(input) {
  const u = new URL(typeof input === 'string' ? input : input.url, self.location.origin);
  let p = u.pathname;
  if (p.endsWith('/')) p += 'index.html';
  else if (!/\.[a-z0-9]+$/i.test(p)) p += '/index.html';
  return u.origin + p;
}

function keepAlive(event, promise) {
  try {
    if (event && typeof event.waitUntil === 'function') event.waitUntil(promise);
  } catch (e) { /* event already settled — the promise still runs */ }
}

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(PRECACHE.map(async (path) => {
    const url = new URL(path, self.registration.scope).href;
    try {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (res && res.ok) await cache.put(cacheKey(url), res);
    } catch (e) { /* one missing file must never block the install */ }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE_NAME)
        .map((k) => caches.delete(k))
    );
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers && req.headers.has('range')) return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* 1) Other origins: Supabase, GA4, weather/FX APIs, CDNs, map tiles → untouched */
  if (url.origin !== self.location.origin) return;

  /* 2) Same origin but outside this site's folder (other GitHub Pages sites) */
  if (url.pathname !== SCOPE_BARE && url.pathname.indexOf(SCOPE_PATH) !== 0) return;

  /* 3) Never intercept the service worker script itself */
  if (url.pathname === SW_PATH) return;

  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith(networkFirst(req, event));
  } else {
    event.respondWith(staleWhileRevalidate(req, event));
  }
});

async function networkFirst(req, event) {
  const cache = await caches.open(CACHE_NAME);
  const key = cacheKey(req.url);
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      keepAlive(event, cache.put(key, res.clone()).catch(() => {}));
      return res;
    }
    const cached = await cache.match(key);
    return cached || res;
  } catch (err) {
    const cached = await cache.match(key);
    if (cached) return cached;
    /* last resort: the cached home page */
    const home = await cache.match(cacheKey(new URL('index.html', self.location.href).href));
    if (home) return home;
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>Offline</title>' +
      '<p style="font-family:sans-serif;padding:24px;line-height:1.7">' +
      'オフラインです。一度開いたページは電波がなくても表示できます。<br>' +
      '目前離線。開過的頁面仍可離線查看。</p>',
      { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

async function staleWhileRevalidate(req, event) {
  const cache = await caches.open(CACHE_NAME);
  const key = cacheKey(req.url);
  const cached = await cache.match(key);

  const refresh = fetch(req).then((res) => {
    if (res && res.ok && res.type === 'basic') {
      keepAlive(event, cache.put(key, res.clone()).catch(() => {}));
    }
    return res;
  }).catch(() => null);

  if (cached) {
    keepAlive(event, refresh.then(() => {}).catch(() => {}));
    return cached;
  }
  const res = await refresh;
  if (res) return res;
  return new Response('', { status: 504, statusText: 'Offline' });
}
