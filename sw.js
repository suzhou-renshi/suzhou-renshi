/* 看板 Service Worker v5：两看板时代（工作 changji + 日记 riji），旧四板地址为跳转壳 */
var CACHE = 'renshi-cache-v5';
var BASE = new URL('./', self.registration.scope).pathname;
var CORE = [BASE, BASE + 'changji.html', BASE + 'riji.html', BASE + 'data.js', BASE + 'notes.js', BASE + 'weekly.js', BASE + 'schedule.js', BASE + 'index.html', BASE + 'biji.html'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return fetch(u, { cache: 'no-store' }).then(function (res) {
          if (res && res.ok) return c.put(u, res);
        }).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  try { if (new URL(req.url).origin !== location.origin) return; } catch (err) { return; }
  e.respondWith(
    caches.match(req).then(function (hit) {
      var net = fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
