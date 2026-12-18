/* Shell cache only. Data always comes live from the CRM, never from a cache. */
var V = 'nebras-ksa-v44', FILES = ['./', './index.html', './app.js?v=30', './i18n.js?v=2', './help.js?v=11', './walkin.js?v=3', './manifest.json', './icon-192.png', './icon-512.png', './emblem.png', './favicon-32.png', './favicon-64.png', './apple-touch-icon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return Promise.all(FILES.map(function (f) { return fetch(f, {cache: 'no-store'}).then(function (r) { return r.ok ? c.put(f, r) : null; }).catch(function () {}); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== V; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
    var u = new URL(e.request.url);
    if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf('/api/') !== -1 || u.pathname.indexOf('/client/custom/pwa/') === -1) { return; }
    e.respondWith(fetch(e.request, {cache: 'no-store'}).then(function (r) { var cp = r.clone(); caches.open(V).then(function (c) { c.put(e.request, cp); }); return r; }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('./index.html'); }); }));
});
