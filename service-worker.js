const CACHE_NAME = 'cyclesavvy-cache-v2';
const staticAssets = [
  '/',
  '/index.html',
  '/manifest.json',
  '/style.css',
  '/compassicon.png',
  '/js/utils.js',
  '/js/supabase-config.js',
  '/js/map-manager.js',
  '/js/ride-tracker.js',
  '/js/auth.js',
  '/js/profile.js',
  '/js/app.js',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://cdn.jsdelivr.net/npm/localforage@1.9.0/dist/localforage.min.js',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet-gpx/1.5.0/gpx.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  '/preloaded_routes/ironhorse.gpx',
  '/preloaded_routes/gumbolimbo.gpx',
  '/preloaded_routes/laddercanyon.gpx',
  '/preloaded_routes/middleteton.gpx'
];
// Install event: triggered when the service worker is first installed.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(staticAssets);
    })
  );
});

// Activate event: triggered when the service worker becomes active.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.filter(cacheName => cacheName !== CACHE_NAME)
          .map(cacheName => caches.delete(cacheName))
      );
    })
  );
});

// Fetch event: intercepts network requests.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip caching for Supabase API calls
  if (url.hostname.includes('supabase.co')) {
    return;
  }

  // Dynamic caching for map tiles
  if (url.hostname.includes('tile.openstreetmap.org')) {
    event.respondWith(
      caches.open('osm-tiles').then(cache =>
        cache.match(event.request).then(resp => {
          return resp || fetch(event.request).then(networkResp => {
            cache.put(event.request, networkResp.clone());
            return networkResp;
          });
        })
      )
    );
    return;
  }

  // Cache first strategy for static assets
  event.respondWith(
    caches.match(event.request).then(resp => {
      return resp || fetch(event.request).then(networkResp => {
        // Cache successful responses for static assets
        if (networkResp.status === 200 && 
            (url.pathname.includes('.js') || 
             url.pathname.includes('.css') || 
             url.pathname.includes('.html') ||
             url.pathname.includes('.gpx'))) {
          const responseClone = networkResp.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResp;
      });
    })
  );
});