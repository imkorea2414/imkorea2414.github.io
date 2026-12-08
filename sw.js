/* Offline support: app shell cached on install, fonts cached on first use. */
const VERSION = 'sr-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './privacy.html',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 숙제 알림장(/homework-app/)은 자기 서비스 워커가 따로 처리한다. 속독 앱 캐시에 섞이지 않게 그냥 통과.
  if (url.pathname.startsWith('/homework-app/')) return;
  // 학생 로드맵(/student-roadmap/)은 별도 교직원용 웹 앱이다. 속독 앱 캐시에 섞이지 않게 그냥 통과.
  if (url.pathname.startsWith('/student-roadmap/')) return;
  // Pages: network first so updates arrive, cache as fallback when offline.
  if (req.mode === 'navigate'){
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // Same-origin files and Google Fonts: cache first.
  if (url.origin === location.origin || /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque'){ const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});
