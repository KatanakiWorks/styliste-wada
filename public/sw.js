// Offline support. Built files carry a hash in their name, so a cached one never goes stale;
// the page itself is always asked from the network first, to pick up new versions.
const CACHE = 'styliste-v1';
const HOME = '/styliste-wada/';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.add(HOME)));
});
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('styliste-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((r) => {
          if (r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(HOME, copy));
          }
          return r;
        })
        .catch(() => caches.match(HOME)),
    );
    return;
  }
  // our own files, and the pinned cutout runtime
  const ours = url.origin === location.origin && url.pathname.startsWith(HOME);
  if (!ours && !url.href.startsWith('https://cdn.jsdelivr.net/npm/onnxruntime-web@')) return;
  e.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ??
        fetch(request).then((r) => {
          if (r.ok) {
            const copy = r.clone();
            caches.open(CACHE).then((c) => c.put(request, copy));
          }
          return r;
        }),
    ),
  );
});
