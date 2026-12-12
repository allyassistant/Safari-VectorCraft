/* VectorCraft — offline shell for the Safari / iOS package.
 *
 * The app's main wasm is 177 MB raw, so this package ships it gzip-compressed
 * (65 MB) and the page decompresses it in the browser. That is what makes it
 * fit inside GitHub's 100 MB per-file limit.
 */

const VERSION = '0.25.3-3';
const CACHE_PREFIX = 'vectorcraftapp-';
const CACHE = CACHE_PREFIX + VERSION;

const APP = [
  './',
  './index.html',
  './manifest.json',
  './icons/ai.storyteller.vectorcraft.svg',
  './icons/32/ai.storyteller.vectorcraft.png',
  './icons/256/ai.storyteller.vectorcraft.png',
  './icons/pwa/icon-192.png',
  './icons/pwa/icon-512.png',
  './icons/pwa/apple-touch-icon.png',
  './vectorcraft-web-1d9588aa1f0d0535.js',
  './vectorcraft-web-1d9588aa1f0d0535_bg.wasm.gz',
  './vectorcraft-plugin-worker.js',
  './vectorcraft-plugin-worker_loader.js',
  './vectorcraft-plugin-worker_bg.wasm',
  './snippets/eframe-d31a8450ea12dfc1/inline0.js',
];

/* Fonts are optional: if they fail to cache the app still works (Arabic text
 * falls back to boxes until the font is fetched again). */
const OPTIONAL = [
  './fonts/573e525d9f4923d3/NotoSansDevanagari-Regular.ttf',
  './fonts/5a1c559bb539583c/NotoSansThai.ttf',
  './fonts/63111b5b2e074dd4/NotoSansArabic.ttf',
  './fonts/76f45ef4a6bcff34/NanumGothic-Regular.ttf',
  './fonts/9608b94603a82d09/NotoSansLao.ttf',
  './fonts/9901d8552f1dd5d2/NotoSansGujarati.ttf',
  './fonts/dc591156f36842d3/NotoSansGeorgian.ttf',
  './fonts/ui/nanum-gothic/NanumGothic-Regular.ttf',
  './fonts/ui/noto-sans-arabic/NotoSansArabic.ttf',
  './fonts/ui/noto-sans-devanagari/NotoSansDevanagari-Regular.ttf',
  './fonts/ui/noto-sans-georgian/NotoSansGeorgian.ttf',
  './fonts/ui/noto-sans-gujarati/NotoSansGujarati.ttf',
  './fonts/ui/noto-sans-lao/NotoSansLao.ttf',
  './fonts/ui/noto-sans-thai/NotoSansThai.ttf',
];

const abs = (u) => new URL(u, self.location.href).href;

/* The 65 MB wasm. The page downloads it anyway, so it hands the bytes over
 * (STORE_FILE) instead of letting install fetch them a second time. */
const WASM_GZ = './vectorcraft-web-1d9588aa1f0d0535_bg.wasm.gz';

/* The plug-in worker names carry no hash and must not go stale. */
const NO_CACHE = /vectorcraft-plugin-worker[^/]*$/;

/* Fill the cache. With force every file is refetched; without it only the
 * missing ones are, which is cheap and also repairs a cache that a partly
 * failed download (or a host mid-deploy) left incomplete. */
async function warm(force) {
  const cache = await caches.open(CACHE);
  const add = async (u) => {
    const url = abs(u);
    if (force && url === abs(WASM_GZ)) return; // comes from the page
    if (!force && (await cache.match(url))) return;
    await cache.add(new Request(url, { cache: force ? 'reload' : 'default' }));
  };
  await Promise.allSettled(APP.map(add));
  await Promise.allSettled(OPTIONAL.map(add));
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    await warm(true);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE)
        .map((k) => caches.delete(k)),
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        const cache = await caches.open(CACHE);
        cache.put(abs('./index.html'), res.clone());
        return res;
      } catch {
        const cache = await caches.open(CACHE);
        return (
          (await cache.match(abs('./index.html'))) ||
          (await cache.match(abs('./'))) ||
          Response.error()
        );
      }
    })());
    return;
  }

  // The plug-in worker is revalidated so a new build is never paired with an
  // old worker; everything else is cache-first.
  if (NO_CACHE.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req, res.clone());
        return res;
      } catch {
        return (await cache.match(req)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data === 'SKIP_WAITING') self.skipWaiting();
  // The page asks for this on every start; it only downloads what is missing.
  if (data === 'RECACHE') event.waitUntil(warm(false));
  // The page hands over the wasm it has already downloaded.
  if (data && data.type === 'STORE_FILE' && typeof data.url === 'string' && data.blob) {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      if (await cache.match(data.url)) return;
      await cache.put(
        data.url,
        new Response(data.blob, {
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(data.blob.size),
          },
        }),
      );
    })());
  }
});
