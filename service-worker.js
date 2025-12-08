const CACHE_VERSION = 'v2';
const CACHE_NAME = `currency-converter-${CACHE_VERSION}`;

// Static assets that rarely change - cache these
const STATIC_ASSETS = [
  'icon-192x192.png',
  'icon-512x512.png'
];

// App files that should use stale-while-revalidate
const APP_FILES = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'manifest.json'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing new version:', CACHE_VERSION);
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        // Cache all app files and static assets
        const allAssets = [...APP_FILES, ...STATIC_ASSETS];
        return Promise.all(
          allAssets.map(url => {
            return cache.add(url).catch(err => {
              console.warn('[SW] Failed to cache:', url, err);
              return Promise.resolve();
            });
          })
        );
      })
      .then(() => {
        // Skip waiting to activate immediately
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating new version:', CACHE_VERSION);
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME && cacheName.startsWith('currency-converter-')) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        // Take control of all pages immediately
        return self.clients.claim();
      })
      .then(() => {
        // Notify all clients that an update is available
        return self.clients.matchAll().then(clients => {
          clients.forEach(client => {
            client.postMessage({
              type: 'SW_UPDATED',
              version: CACHE_VERSION
            });
          });
        });
      })
  );
});

// Fetch event - different strategies for different resources
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Never cache API calls - always go to network
  if (url.hostname !== location.hostname) {
    event.respondWith(
      fetch(event.request).catch(error => {
        console.error('[SW] API fetch failed:', error);
        return new Response(JSON.stringify({ error: 'Network unavailable' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
    return;
  }
  
  // For app files: stale-while-revalidate
  event.respondWith(staleWhileRevalidate(event.request));
});

// Stale-while-revalidate strategy
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  
  // Try to get from cache first (fast!)
  const cachedResponse = await cache.match(request);
  
  // Fetch from network in background
  const networkPromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse.ok) {
        // Clone the response before caching (streams can only be read once)
        const responseToCache = networkResponse.clone();
        
        // Update the cache with the new version
        await cache.put(request, responseToCache);
        
        // Check if this is different from cached version
        if (cachedResponse) {
          const cachedText = await cachedResponse.clone().text();
          const networkText = await networkResponse.clone().text();
          
          if (cachedText !== networkText) {
            // Content has changed! Notify clients
            const clients = await self.clients.matchAll();
            clients.forEach(client => {
              client.postMessage({
                type: 'CONTENT_UPDATED',
                url: request.url
              });
            });
          }
        }
      }
      return networkResponse;
    })
    .catch(error => {
      console.warn('[SW] Network fetch failed for:', request.url, error);
      return null;
    });
  
  // Return cached response immediately if available
  if (cachedResponse) {
    // Let network update happen in background
    networkPromise;
    return cachedResponse;
  }
  
  // If no cache, wait for network
  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }
  
  // If both fail, return error
  return new Response('Offline - content not available', {
    status: 503,
    statusText: 'Service Unavailable'
  });
}
