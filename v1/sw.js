// Service Worker „Mein Training" — App-Shell precachen, alte Caches entsorgen.
// Firestore-Daten laufen nicht durch den SW (SDK hat eigene IndexedDB-Persistenz);
// gleicher Dateiname wie beim alten Build → installierte PWAs übernehmen sauber.
const VERSION = '2026-12-09T16:59:10.649Z';
const CACHE = `vt-v1-${VERSION}`;
const PRECACHE = [
  './',
  './index.html',
  './app-OKV5PPMB.js',
  'design/tokens-59e46a48f3.css',
  'design/kit-6d4f91a745.css',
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache-first für die eigene Herkunft; alles andere (Firestore/Auth sind Cross-Origin)
// läuft unangetastet durch. Updates kommen über die neue BUILD_ID.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)),
  );
});
