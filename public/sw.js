/* onlinekhataapp — Offline-First Service Worker (Shop Panel ONLY) */
const STATIC_CACHE = 'hisab-static-v50';
const SHOP_SHELL_CACHE = 'hisab-shop-shell-v50';

async function cacheStaticAssetsFromHtml(html) {
  if (!html) return;
  const staticUrls = new Set();
  const re = /(?:src|href)=["'](\/_next\/static\/[^"'#?]+(?:\?[^"'#]*)?)["']/g;
  let match;
  while ((match = re.exec(html)) !== null) {
    staticUrls.add(match[1]);
  }
  if (staticUrls.size === 0) return;

  const staticCache = await caches.open(STATIC_CACHE);
  await Promise.all(
    Array.from(staticUrls).map(async (assetUrl) => {
      try {
        const existing = await staticCache.match(assetUrl);
        if (existing) return;
        const res = await fetch(assetUrl);
        if (res && res.ok) {
          await staticCache.put(assetUrl, res.clone());
        }
      } catch {
        // ignore individual asset errors
      }
    })
  );
}

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'CLEAR_SHOP_CACHE') {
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
    return;
  }
  if (event.data.type === 'WARM_SHOP_ROUTES' && Array.isArray(event.data.routes)) {
    event.waitUntil(
      caches.open(SHOP_SHELL_CACHE).then(async (cache) => {
        for (const route of event.data.routes) {
          if (typeof route !== 'string') continue;
          let parsed;
          try {
            parsed = new URL(route, self.location.origin);
          } catch {
            continue;
          }
          if (parsed.origin !== self.location.origin || !isShopPage(parsed.pathname)) continue;
          try {
            const res = await fetch(parsed.pathname + parsed.search, {
              credentials: 'include',
              headers: { Accept: 'text/html' },
            });
            if (res && res.ok && !res.redirected) {
              const htmlCopy = res.clone();
              await cache.put(parsed.pathname, res.clone());
              const html = await htmlCopy.text().catch(() => '');
              await cacheStaticAssetsFromHtml(html);
            }
          } catch {
            // ignore warm errors when offline
          }
        }
      })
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

  // 1. Static assets: Cache-First in production for immutable hashed /_next/static/ & icons (0ms instant load!)
  // On localhost/dev, Turbopack reuses chunk URLs across edits, so use Network-First to avoid stale JS hydration mismatch.
  if (isStaticAsset(pathname)) {
    const isLocalDev =
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1' ||
      url.hostname.endsWith('.local');
    const isImmutableHashed =
      !isLocalDev &&
      (pathname.startsWith('/_next/static/') ||
        pathname.startsWith('/icons/') ||
        /\.(?:woff2?|ttf|png|jpg|jpeg|webp|avif|svg|ico)$/i.test(pathname));

    if (isImmutableHashed) {
      event.respondWith(
        caches.open(STATIC_CACHE).then(async (cache) => {
          const cached = await cache.match(request);
          if (cached) return cached;
          try {
            const fresh = await fetch(request);
            if (fresh && fresh.ok) cache.put(request, fresh.clone());
            return fresh;
          } catch {
            return Response.error();
          }
        })
      );
      return;
    }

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

  // 2. Shop Panel HTML navigation (/shop, /shop/reports, etc.): Network-First with EXACT route cache fallback
  const isRscRequest =
    request.headers.get('rsc') === '1' ||
    request.headers.get('next-router-state-tree') !== null ||
    url.searchParams.has('_rsc');
  const acceptsHtml = (request.headers.get('accept') || '').includes('text/html');

  if (!isRscRequest && (request.mode === 'navigate' || acceptsHtml) && isShopPage(pathname)) {
    event.respondWith(
      caches.open(SHOP_SHELL_CACHE).then(async (cache) => {
        try {
          const fresh = await fetch(request);
          // IMPORTANT: store under exact pathname ONLY so /shop/reports never overwrites /shop!
          if (fresh && fresh.ok && !fresh.redirected) {
            cache.put(pathname, fresh.clone());
          }
          return fresh;
        } catch {
          const exact = await cache.match(pathname, { ignoreSearch: true });
          if (exact) return exact;
          return new Response(
            '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>onlinekhataapp Offline</title></head><body style="font-family:sans-serif;text-align:center;padding:48px;background:#f3f3ec;color:#10201d"><h2>Offline Mode</h2><p>This page has not been saved for offline use yet. Please connect to the internet once to open and cache it.</p><a href="/shop" style="display:inline-block;margin-right:8px;padding:10px 20px;border-radius:10px;background:#0f6960;color:#fff;font-weight:700;text-decoration:none">Go to Shop Register</a><button onclick="location.reload()" style="padding:10px 20px;border-radius:10px;border:1px solid #0f6960;background:#fff;color:#0f6960;font-weight:700;cursor:pointer">Retry</button></body></html>',
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }
      })
    );
  }
});
