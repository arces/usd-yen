/* Bump this release ID whenever an app-shell file changes. Install the shell atomically. */
const CACHE_NAME = "currency-converter-2026-10-13-v4";
const ASSETS = ["./", "index.html", "styles.css", "numbers.js", "rates.js", "app.js", "manifest.json", "icon-192x192.png", "icon-512x512.png"];
const assetURLs = new Set(ASSETS.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.map(path => new Request(new URL(path, self.registration.scope), { cache: "reload" })))));
  // Existing clients choose Reload before a waiting release takes over.
});
self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith("currency-converter-") && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  if (!assetURLs.has(url.href)) return; // Exchange-rate requests always reach the network.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(url.href);
    if (cached) return cached;
    return fetch(event.request);
  })());
});
