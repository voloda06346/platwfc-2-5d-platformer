const CACHE_NAME = "platwfc-revolution-v7";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./src/game.js",
  "./src/audio.js",
  "./src/bots.js",
  "./src/multiplayer.js",
  "./src/progress.js",
  "./src/performance.js",
  "./src/animation.js",
  "./src/settings.js",
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    const network = fetch(request).then(response => {
      if (response.ok && (request.destination === "script" || request.destination === "style" || request.mode === "navigate")) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }).catch(() => null);
    return cached || await network || caches.match("./index.html");
  })());
});
