const CACHE_SHELL = "kaestra-pwa-shell-v1";
const ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE_SHELL).then(function (c) { return c.addAll(ASSETS); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_SHELL; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  // Nunca cachear llamadas en vivo a Google Sheets / Apps Script
  if (req.method !== "GET" || req.url.indexOf("script.google.com") !== -1 || req.url.indexOf("googleusercontent.com") !== -1) {
    return;
  }
  // Stale-While-Revalidate: abre instantáneo y actualiza en segundo plano
  e.respondWith(
    caches.match(req).then(function (cached) {
      var red = fetch(req).then(function (resp) {
        if (resp && resp.status === 200) {
          var copia = resp.clone();
          caches.open(CACHE_SHELL).then(function (c) { c.put(req, copia); });
        }
        return resp;
      }).catch(function () { return cached; });
      return cached || red;
    })
  );
});