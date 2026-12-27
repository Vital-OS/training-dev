// Service Worker „Mein Training" — App-Shell precachen, alte Caches entsorgen.
// Firestore-Daten laufen nicht durch den SW (SDK hat eigene IndexedDB-Persistenz);
// gleicher Dateiname wie beim alten Build → installierte PWAs übernehmen sauber.
const VERSION = '__BUILD_ID__';
const CACHE = `vt-${VERSION}`;
const SESSION = /* SESSION_FILES */ [];
const PRECACHE = [
  './',
  './index.html',
  './app.js',
  './design/tokens.css',
  './design/kit.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vt-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache-first für die eigene Herkunft; alles andere (Firestore/Auth sind Cross-Origin)
// läuft unangetastet durch. Updates kommen über die neue BUILD_ID.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/v1/')) return;
  // Cache the exercise catalog only when the logger is opened.
  // /v2/ liefert v2/index.html (Hosting-Verzeichnis-Index).
  const pathname = url.pathname === '/v2/' ? '/v2/index.html' : url.pathname;
  if (SESSION.some(path => new URL(path, self.location).href === url.origin + pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const response = await fetch(e.request);
      if (response.ok) await cache.put(e.request, response.clone()).catch(() => {});
      return response;
    })());
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)),
  );
});

self.addEventListener('message', event => {
  const { type, tag, title, body } = event.data || {};
  if (!['fitness-workout-session', 'fitness-workout-hour-reminder'].includes(tag)) return;
  if (type === 'CLEAR_WORKOUT_TIMER_NOTIFICATION') {
    event.waitUntil(self.registration.getNotifications({ tag }).then(items => items.forEach(item => item.close())));
  } else if (type === 'SHOW_WORKOUT_TIMER_NOTIFICATION' || type === 'SHOW_WORKOUT_HOUR_REMINDER') {
    event.waitUntil(self.registration.showNotification(title, {
      body, tag, silent: type === 'SHOW_WORKOUT_TIMER_NOTIFICATION', icon: './icons/icon-192.png',
    }));
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('./session.html'));
});
