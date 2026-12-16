const CACHE = 'geoukur-gps-v3';
const SHELL = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
const CDN = ['https://cdn.tailwindcss.com', 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css', 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL).catch(() => {});
    await Promise.all(CDN.map((u) => c.add(new Request(u, { mode: 'no-cors' })).catch(() => {})));
  }));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isTile = /arcgisonline\.com|openstreetmap\.org/.test(url.hostname);
  if (isTile) {
    // peta: cache dulu, perbarui di latar belakang
    e.respondWith(caches.open(CACHE).then((c) => c.match(e.request).then((hit) => {
      const net = fetch(e.request).then((r) => { if (r && (r.status === 200 || r.type === 'opaque')) c.put(e.request, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  // halaman & aset: jaringan dulu, cache sebagai cadangan offline
  e.respondWith(fetch(e.request).then((r) => {
    if (r && (r.status === 200 || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request).then((h) => h || caches.match('./index.html'))));
});
