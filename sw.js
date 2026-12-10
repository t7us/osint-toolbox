/* Offline cache (only active when served over https). Cache-first for same-origin static files. */
var CACHE = 'osint-toolbox-v2';
var FILES = ['./', 'index.html', 'css/style.css', 'icon.svg', 'manifest.webmanifest', 'js/i18n.js', 'js/app.js', 'js/lib/exif.js', 'js/lib/urltool.js', 'js/lib/mailheader.js', 'js/lib/ipcalc.js', 'js/lib/coords.js', 'js/lib/timeid.js', 'js/lib/codec.js', 'js/lib/dorks.js', 'js/lib/providers.js', 'data/catalog.js', 'data/checklists.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(function (hit) { return hit || fetch(e.request); }));
});
