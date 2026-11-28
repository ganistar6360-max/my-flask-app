// Service Worker for Community Hall Booking PWA
const CACHE_NAME = "hallbook-v1";
const OFFLINE_URL = "/offline";

// Assets to cache on install
const STATIC_ASSETS = [
  "/",
  "/dashboard",
  "/halls",
  "/my-bookings",
  "/static/manifest.json",
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"
];

// Install: cache core assets
self.addEventListener("install", function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(STATIC_ASSETS).catch(function() {
        // Some CDN assets may fail offline - that is OK
        return Promise.resolve();
      });
    })
  );
  self.skipWaiting();
});

// Activate: remove old caches
self.addEventListener("activate", function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(key) { return key !== CACHE_NAME; })
            .map(function(key)  { return caches.delete(key); })
      );
    })
  );
  self.clients.claim();
});

// Fetch: network-first strategy (always try network, fall back to cache)
self.addEventListener("fetch", function(event) {
  // Skip non-GET and browser-extension requests
  if (event.request.method !== "GET") { return; }
  if (!event.request.url.startsWith("http")) { return; }

  event.respondWith(
    fetch(event.request)
      .then(function(response) {
        // Cache a copy of successful responses
        if (response && response.status === 200) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, copy);
          });
        }
        return response;
      })
      .catch(function() {
        // Network failed — serve from cache
        return caches.match(event.request).then(function(cached) {
          if (cached) { return cached; }
          // For navigation requests show offline page
          if (event.request.mode === "navigate") {
            return caches.match(OFFLINE_URL);
          }
        });
      })
  );
});
