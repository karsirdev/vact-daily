/* Service worker: cho phép cài lên màn hình chính và dùng offline. Đổi VERSION mỗi lần cập nhật. */
const VERSION = 'vact-2026-11-29c';
const FILES = ['./', './index.html', './style.css', './gen.js', './gen2.js', './bank.js', './app.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request);
    const net = fetch(e.request).then(r => { if (r && r.ok && (new URL(e.request.url).origin === location.origin || /fonts\.(googleapis|gstatic)\.com/.test(e.request.url))) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
