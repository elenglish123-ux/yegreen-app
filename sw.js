// 앱 서비스워커: 항상 최신 내용을 먼저 받고, 안 되면 저장본을 보여 줌
const CACHE = 'yegreen-app-v4';
// 2026-12-09: 서버(수파베이스) 응답은 저장하지 않음 — 교인 글이 휴대폰 저장소에 남지 않게. 예전 저장본은 지움
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
});

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', 'index.html', 'app.css', 'app.js', 'manifest.json', 'logo-mark.svg', 'icon-192.png', 'icon-512.png'])));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;   // 다른 곳(서버·유튜브 등)은 그냥 통과
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

// 서버에서 온 알림 표시 (내용: {"title", "body", "url"})
self.addEventListener('push', (e) => {
  const msg = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(msg.title || '예그린교회', {
    body: msg.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: msg.tag || undefined,
    // 공지는 그 공지 글로 (2026-12-26). 주보·설교처럼 갈 곳이 정해진 알림은 그대로
    data: { url: /^n-serve_\d{4}-\d\d-\d\d_/.test(msg.tag || '') ? '#/serve/' + msg.tag.slice(8, 18) : /^n-[\w-]+$/.test(msg.tag || '') && ['', '#/news', '#/worship'].indexOf(msg.url || '') >= 0 ? '#/notices/' + msg.tag.slice(2) : msg.url || './' },
  }));
});

// 알림을 누르면 해당 화면 열기
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  // 열려 있는 앱 창이 있으면 그 창으로 (2026-12-10)
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => c.url.indexOf(self.registration.scope) === 0);
    if (w) return w.focus().then(() => w.navigate ? w.navigate(url) : null).catch(() => clients.openWindow(url));
    return clients.openWindow(url);
  }));
});
