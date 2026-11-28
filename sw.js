/* ===== sw.js — بيخلّى اللعبة تشتغل من غير نت =====
   مع كل تحديث: غيّر رقم VERSION هنا (ونفس الرقم فى js/app.js) علشان الأجهزة تنزّل الملفات الجديدة. */
const VERSION = '1.0.0';
const CACHE = 'shater-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'fonts/baloo-arabic.woff2', 'fonts/baloo-latin.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'js/content.js', 'js/storage.js', 'js/audio.js', 'js/ui.js', 'js/drag.js',
  'js/games/balloons.js', 'js/games/counting.js', 'js/games/family.js', 'js/games/shapes.js',
  'js/games/collect.js', 'js/games/animals.js', 'js/games/memory.js',
  'js/parent.js', 'js/whatsnew.js', 'js/app.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shater-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
