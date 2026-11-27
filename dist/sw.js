const cachePrefix = 'mi-compra-pwa:' + encodeURIComponent(self.registration.scope) + ':';
const cacheName = cachePrefix + '1.5.1';

const appFiles = [
  './index.html',
  './app.js',
  './shopping.js',
  './saved-data.js',
  './family.js',
  './family-core.js',
  './family-driver.js',
  './family-config.json',
  './styles.css',
  './manifest.webmanifest',
  './assets/bricolage.woff2',
  './assets/dm-sans.woff2',
  './assets/groceries.webp',
  './assets/icon-192.png',
  './assets/icon-512.png',
];

const appURLs = new Set(appFiles.map((file) => new URL(file, self.registration.scope).href));
const indexURL = new URL('./index.html', self.registration.scope).href;
const directoryURL = self.registration.scope;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll([...appURLs].map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  url.search = '';
  if (!appURLs.has(url.href) && url.href !== directoryURL) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(url.href === directoryURL ? indexURL : url.href)) ?? fetch(request);
  })());
});
