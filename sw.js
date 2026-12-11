// Dyndaki – service worker: gra działa offline. Zmień VERSION przy każdym wydaniu, żeby telefony pobrały nową wersję.
const VERSION = 'dyndaki-0.22.1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Strona: zawsze świeża z sieci (z pominięciem pamięci podręcznej przeglądarki – GitHub Pages trzyma pliki 10 min), bez sieci – kopia z pamięci gry. Reszta: najpierw pamięć gry.
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request.url, { cache: 'no-store' }).then(r => { if (!r.ok) throw r; return r; }).then(r => { const c = r.clone(); caches.open(VERSION).then(x => x.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html'))); return; }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
