// Service worker del Atlas Anatómico 3D (versión 5.1.0): precachea la aplicación completa para uso sin conexión.
const CACHE = 'atlas-anatomico-5.1.0';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './packs/male-lite.bin', './packs/female-lite.bin', './packs/male-full.bin', './packs/female-full.bin', './packs/detail-male.bin', './packs/z-male.bin'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; }))
    .catch(() => caches.match('./index.html')));
});
