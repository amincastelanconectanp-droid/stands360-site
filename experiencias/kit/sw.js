/* ==========================================================================
   STANDS 360 · Experiencias — Service worker para funcionar sin internet.
   Cada producto pone en SU carpeta un archivo sw.js con una sola línea:
       importScripts('../kit/sw.js');
   y activa `offline: true` en su config (o llama a S360.offline()).
   Estrategia: primero la caché; si hay red, la copia se refresca en segundo
   plano para la siguiente carga. Al cambiar `version` en el config se
   descarta la caché anterior.
   ========================================================================== */
(function () {
  'use strict';
  var q = new URL(self.location.href).searchParams;
  var ID = q.get('id') || 'experiencia';
  var PREFIJO = 's360-' + ID + '-';
  var CACHE = PREFIJO + (q.get('v') || '1');

  function guardar(lista) {
    return caches.open(CACHE).then(function (c) {
      return Promise.all((lista || []).map(function (u) {
        return fetch(u, { cache: 'no-cache' }).then(function (r) {
          if (r && r.ok) return c.put(u, r);
        }).catch(function () { /* sin red: se conserva lo que ya había */ });
      }));
    });
  }

  self.addEventListener('install', function (e) {
    e.waitUntil(self.skipWaiting());
  });

  self.addEventListener('activate', function (e) {
    e.waitUntil(
      caches.keys().then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k.indexOf(PREFIJO) === 0 && k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      }).then(function () { return self.clients.claim(); })
    );
  });

  self.addEventListener('message', function (e) {
    var m = e.data || {};
    if (m.tipo === 's360-guardar' && m.archivos) e.waitUntil(guardar(m.archivos));
  });

  self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return;
    if (req.headers.get('range')) return;                 /* video por partes: directo a la red */

    e.respondWith(
      caches.open(CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          var red = fetch(req).then(function (r) {
            if (r && r.ok && r.status === 200) c.put(req, r.clone());
            return r;
          });
          if (hit) { red.catch(function () {}); return hit; }
          return red.catch(function () {
            return c.match(req, { ignoreSearch: true }).then(function (alt) {
              if (alt) return alt;
              if (req.mode === 'navigate') return c.match(new URL('./', self.registration.scope).href).then(function (raiz) {
                return raiz || c.match(new URL('index.html', self.registration.scope).href);
              });
            }).then(function (r) { return r || Response.error(); });
          });
        });
      })
    );
  });
})();
