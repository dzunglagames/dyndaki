// One More Mango – service worker: gra działa offline i uruchamia się od razu.
// Stronę gry podaje z pamięci 'dyndaki-page'; nową wersję pobiera tam sama gra (updCheck w index.html), więc start zawsze
// pokazuje jedną, kompletną wersję. VERSION zmienia się przy każdym wydaniu (wydaj.py) – gra po nim rozpoznaje nową wersję.
const VERSION = 'dyndaki-0.42.2';
const PAGE = 'dyndaki-page';
const FILES = ['./manifest.webmanifest', './icons/omm-192.png', './icons/omm-512.png', './icons/omm-maskable-512.png', './icons/omm-apple-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== PAGE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // strona gry: z pamięci (szybko, także bez internetu); pierwszy raz – z sieci i zapamiętaj
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(PAGE).then(c => c.match('./index.html').then(hit => hit || fetch(url.pathname, { cache: 'no-store' }).then(r => { if (r.ok) c.put('./index.html', r.clone()); return r; }))));
    return;
  }
  // sprawdzanie wersji i pobieranie nowej strony – zawsze z sieci
  if (url.search) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
