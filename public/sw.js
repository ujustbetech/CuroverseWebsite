const CACHE_VERSION = 'curoverse-v2';
const SHELL_CACHE = `${CACHE_VERSION}-shell`;
const ASSET_CACHE = `${CACHE_VERSION}-assets`;
const APP_SHELL = ['/', '/offline.html', '/manifest.webmanifest', '/favicon.png', '/pwa-icons/icon-192.png'];
const MAX_RUNTIME_ASSETS = 50;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    await cache.addAll(APP_SHELL);
    const page = await cache.match('/');
    const html = await page.text();
    const paths = new Set([...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/gi)].map((match) => new URL(match[1], self.location.origin)));
    await Promise.allSettled([...paths].filter((asset) => asset.origin === self.location.origin && asset.pathname.startsWith('/_astro/')).map((asset) => cache.add(asset.href)));
    // Page images, including lazy ones. The leading \s skips data-src attributes.
    const images = new Set([...html.matchAll(/\ssrc=["'](\/media\/[^"']+\.(?:png|jpe?g|webp))["']/gi)].map((match) => match[1]));
    // Background images are only named in the CSS.
    const styles = await Promise.all([...paths].filter((asset) => asset.pathname.endsWith('.css')).map(async (asset) => (await cache.match(asset.href))?.text() ?? ''));
    for (const match of [html, ...styles].join('\n').matchAll(/url\(\s*["']?(\/media\/[^"')]+\.(?:png|jpe?g|webp))/gi)) images.add(match[1]);
    const assets = await caches.open(ASSET_CACHE);
    await Promise.allSettled([...images].map((image) => assets.add(image)));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('curoverse-') && ![SHELL_CACHE, ASSET_CACHE].includes(name)).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function cacheRuntimeAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  // Search every cache: the install step stores CSS and JS in the shell cache.
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    while (keys.length > MAX_RUNTIME_ASSETS) await cache.delete(keys.shift());
  }
  return response;
}

async function refreshMediaImage(request, event) {
  const cache = await caches.open(ASSET_CACHE);
  const key = new Request(new URL(request.url).pathname);
  const cached = await cache.match(key);
  const refresh = fetch(request).then(async (response) => {
    if (response.ok && response.type === 'basic') {
      await cache.put(key, response.clone());
      const keys = await cache.keys();
      while (keys.length > MAX_RUNTIME_ASSETS) await cache.delete(keys.shift());
    }
    return response;
  });
  if (cached) {
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname === '/waitlist.php' || request.headers.has('range')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const canonicalUrl = new URL(request.url);
      canonicalUrl.search = '';
      const cacheKey = new Request(canonicalUrl.href);
      try {
        const response = await fetch(request);
        if (response.ok) (await caches.open(SHELL_CACHE)).put(cacheKey, response.clone());
        return response;
      } catch {
        return (await caches.match(cacheKey)) || (await caches.match('/offline.html'));
      }
    })());
    return;
  }

  const isMedia = url.pathname.startsWith('/media/');
  const isLargeMedia = /\.(mp4|m4a|mp3|wav|ogg)$/i.test(url.pathname);
  const isStaticAsset = url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/pwa-icons/') || url.pathname === '/favicon.png';
  if (isStaticAsset) event.respondWith(cacheRuntimeAsset(request));
  else if (isMedia && !isLargeMedia) event.respondWith(refreshMediaImage(request, event));
});
