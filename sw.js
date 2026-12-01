/* Acacia Books service worker.
   - Pages (HTML) always come from the network when online; a saved copy is used only if the connection fails.
   - Files requested with ?v=<hash> (scripts, styles) never change for that URL, so they are served straight
     from the cache: the second visit loads without re-downloading ~5 MB of code.
   - Images/icons are served from cache and refreshed in the background.
   Cross-origin requests (Supabase, CDNs) are never touched. */
var V = 'acx-books-v2';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-32.png', 'acaciabooks-logo.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf('acx-books-') === 0 && x !== V; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
function put(r, res) { if (res && res.ok) { var c = res.clone(); caches.open(V).then(function (ca) { ca.put(r, c); }); } return res; }
self.addEventListener('fetch', function (e) {
  var r = e.request; if (r.method !== 'GET') return;
  var u = new URL(r.url); if (u.origin !== self.location.origin) return;
  if (u.pathname.slice(-6) === '/sw.js') return;
  if (u.searchParams.has('v')) { /* versioned: cache-first */
    e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(function (res) { return put(r, res); }); }));
    return;
  }
  if (/\.(png|jpe?g|webp|svg|ico|woff2?)$/i.test(u.pathname)) { /* images: cache, refresh in background */
    e.respondWith(caches.match(r).then(function (m) {
      var net = fetch(r).then(function (res) { return put(r, res); }).catch(function () { return m; });
      return m || net;
    }));
    return;
  }
  e.respondWith(fetch(r).then(function (res) { return put(r, res); }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match('index.html'); }); }));
});
