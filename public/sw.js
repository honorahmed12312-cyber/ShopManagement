/* onlinekhataapp — Offline-First Service Worker (Shop Panel ONLY) */
const STATIC_CACHE = 'hisab-static-v5';
const SHOP_SHELL_CACHE = 'hisab-shop-shell-v5';

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_SHOP_CACHE') {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith('hisab-shop-shell'))
              .map((k) => caches.delete(k))
          )
        )
    );
  }
});

const PRECACHE_ASSETS = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_ASSETS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== SHOP_SHELL_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isShopPage(pathname) {
  return pathname === '/shop' || pathname.startsWith('/shop/');
}

function isStaticAsset(pathname) {
  return (
    pathname.startsWith('/_next/static/') ||
    pathname.startsWith('/icons/') ||
    pathname === '/manifest.webmanifest' ||
    /\.(?:png|jpg|jpeg|webp|avif|svg|ico|woff2?|ttf|css|js)$/i.test(pathname)
  );
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const { pathname } = url;

  // NEVER intercept Admin Panel, API routes, or Next.js dev HMR/hot-update requests
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/api/') ||
    pathname === '/sw.js' ||
    pathname.includes('hot-update') ||
    pathname.includes('webpack-hmr') ||
    pathname.includes('__nextjs')
  ) {
    return;
  }

  // 1. Static assets: Network-First with cache fallback so updates/deploys NEVER serve stale JS
  if (isStaticAsset(pathname)) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) cache.put(request, fresh.clone());
          return fresh;
        } catch {
          const cached = await cache.match(request);
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 2. Shop Panel navigation (/shop, /shop/reports, etc.): Network-First with cached shell fallback
  if (request.mode === 'navigate' && isShopPage(pathname)) {
    event.respondWith(
      caches.open(SHOP_SHELL_CACHE).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok && !fresh.redirected) {
            cache.put(pathname, fresh.clone());
            cache.put('/shop', fresh.clone());
          }
          return fresh;
        } catch {
          // Offline! Return exact cached route or /shop shell so React + IndexedDB boot smoothly
          const exact = await cache.match(pathname);
          if (exact) return exact;
          const fallback = await cache.match('/shop');
          if (fallback) return fallback;
          return new Response(
            '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>onlinekhataapp Offline</title></head><body style="font-family:sans-serif;text-align:center;padding:48px;background:#f3f3ec;color:#10201d"><h2>Offline Mode</h2><p>Please connect to the internet once while logged into your shop so it can be cached for offline use.</p><button onclick="location.reload()" style="padding:10px 20px;border-radius:10px;border:0;background:#0f6960;color:#fff;font-weight:700;cursor:pointer">Retry</button></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }
      })
    );
  }
});
