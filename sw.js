/* 看板 Service Worker v6：两看板时代（工作 changji + 日记 riji），页面走网络优先，避免改动被旧缓存挡住 */
var CACHE = 'renshi-cache-v6';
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

function isDoc(req) {
  try {
    var u = new URL(req.url);
    return req.mode === 'navigate' || /\/$/.test(u.pathname) || /\.html?$/i.test(u.pathname);
  } catch (err) { return false; }
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  try { if (new URL(req.url).origin !== location.origin) return; } catch (err) { return; }

  // 页面（HTML/导航）：网络优先，离线时才回退缓存 —— 保证每次都能看到最新看板
  if (isDoc(req)) {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok) {
          var cp = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cp); });
        }
        return res;
      }).catch(function () { return caches.match(req).then(function (hit) { return hit || caches.match(BASE + 'changji.html'); }); })
    );
    return;
  }

  // 静态资源：缓存优先 + 后台更新（js 带 ?v= 版本号，命中新版本会自然走网络）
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
