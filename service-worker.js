const CACHE_NAME = "streaming-cache-v1";
const urlsToCache = [
  "/",
  "/index.html",
  "/manifest.json",
  "/css/style.css",
  "/css/swiper-bundle.min.css",
  "/js/main.js",
  "/js/swiper-bundle.min.js",
  "/img/icon.webp",
  "/img/home-background.png"
];

// during install cache essential assets
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

// activate: cleanup old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    }).then(() => self.clients.claim())
  );
});

// fetch handler: cache-first for navigation and static files, network-first for others
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // For navigation requests (HTML) use network-first
  if (req.mode === "navigate" || (req.method === "GET" && req.headers.get("accept") && req.headers.get("accept").includes("text/html"))) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        return res;
      }).catch(() => caches.match("/index.html"))
    );
    return;
  }

  // For other requests use cache-first
  event.respondWith(
    caches.match(req).then((cached) => {
      return cached || fetch(req).then((networkRes) => {
        // put a copy in cache
        return caches.open(CACHE_NAME).then((cache) => {
          cache.put(req, networkRes.clone());
          return networkRes;
        });
      }).catch(() => {
        // optional fallback for images
        if (req.destination === "image") return caches.match("/img/icon.webp");
      });
    })
  );
});
