// Lưu sẵn app để mở được khi không có mạng
const VERSION = 'ht-v37';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'icons.js', 'i18n.js', 'store.js', 'install.js', 'ticket.js', 'mascot.png', 'look.js', 'album.js', 'nearby.js', 'app.js', 'duck-head.png', 'duck-torso.png', 'duck-armL.png', 'duck-armR.png', 'duck-beak.png',
  'vendor/supabase.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon.svg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'ht-tiles').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Ô bản đồ: lấy từ bộ nhớ nếu có, lưu lại những ô đã xem
  if ((url.hostname.endsWith('tile.openstreetmap.org') || url.hostname.endsWith('basemaps.cartocdn.com') || url.hostname === 'server.arcgisonline.com' || url.hostname === 'upload.wikimedia.org')) {
    e.respondWith(caches.open('ht-tiles').then(async c => {
      const hit = await c.match(e.request);
      if (hit) return hit;
      try { const r = await fetch(e.request); if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }
      catch { return new Response('', { status: 504 }); }
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // Mã app: mạng trước (để luôn có bản mới), mất mạng thì dùng bản đã lưu
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
