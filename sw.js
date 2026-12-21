// Gobbo – funziona offline. Cambia VERSION quando aggiorni i file su GitHub.
var VERSION = 'gobbo-v11';
var FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png', './pwa.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }));
});
// L'utente ha toccato "Aggiorna"
self.addEventListener('message', function (e) { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Prima la copia salvata (parte subito anche senza rete), poi aggiorna in background
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (r) {
      if (r && r.ok && r.type === 'basic') { var cp = r.clone(); caches.open(VERSION).then(function (c) { c.put(e.request, cp); }); }
      return r;
    })['catch'](function () { return hit; });
    return hit || net;
  }));
});
