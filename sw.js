// Offline support for the home page and every game. Uses the newest version when online, and the saved copy when
// offline or when the network is too slow to answer.
const CACHE = 'party-games-v3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'human-or-ai/', 'human-or-ai/index.html', 'human-or-ai/icon-180.png', 'human-or-ai/icon-192.png',
  'stop-at-10/', 'stop-at-10/index.html', 'stop-at-10/icon-180.png', 'stop-at-10/icon-192.png',
  'order-of-play/', 'order-of-play/index.html',
  'santa-hat/', 'santa-hat/index.html',
  'awards/', 'awards/index.html',
  ...['intro', 'shayal', 'akshay', 'aishu', 'neel', 'anoksha', 'raju', 'outro'].map(n => `santa-hat/audio/${n}.mp3`)
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => /^(party-games|human-or-ai|stop-at-10)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const fresh = fetch(e.request, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(e.request, res.clone());
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(e.request, { ignoreSearch: true });
    if (!saved) return fresh;
    const slow = new Promise(r => setTimeout(() => r(saved), 2500));
    return Promise.race([fresh.then(r => (r.ok ? r : saved), () => saved), slow]);
  })());
});
