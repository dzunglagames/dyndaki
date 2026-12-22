// One More Mango – service worker: gra działa offline i uruchamia się od razu.
// Stronę gry podaje z pamięci 'dyndaki-page'; nową wersję pobiera tam sama gra (updCheck w index.html), więc start zawsze
// pokazuje jedną, kompletną wersję. VERSION zmienia się przy każdym wydaniu (wydaj.py) – gra po nim rozpoznaje nową wersję.
// 0.42.4: tylko adres gry (katalog i index.html) korzysta z pamięci gry; inne strony (np. prywatnosc.html) idą z sieci.
// Gra trafia do pamięci już przy instalacji (działa offline od pierwszej wizyty), błędny wpis jest usuwany,
// a przy aktualizacji kasowane są wyłącznie stare pamięci tej gry (prefiks 'dyndaki-').
const VERSION = 'dyndaki-0.45.0';
const PAGE = 'dyndaki-page';
const FILES = ['./manifest.webmanifest', './icons/omm2-192.png', './icons/omm2-512.png', './icons/omm2-maskable-512.png', './icons/omm2-apple-180.png'];
const BASE = new URL('./', self.registration.scope).pathname;
const isGame = p => p === BASE || p === BASE + 'index.html';
const GAME_MARK = 'id="stage"';
async function goodPage(r) { try { return !!r && r.ok && (await r.clone().text()).includes(GAME_MARK); } catch (e) { return false; } }
async function seedPage() {
  const c = await caches.open(PAGE);
  const old = await c.match('./index.html');
  if (old && await goodPage(old)) return;
  if (old) await c.delete('./index.html');
  try { const r = await fetch(BASE, { cache: 'no-store' }); if (await goodPage(r)) await c.put('./index.html', r); } catch (e) {}
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(seedPage).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dyndaki-') && k !== VERSION && k !== PAGE).map(k => caches.delete(k))))
    .then(seedPage).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // strona gry: z pamięci (szybko, także bez internetu); pierwszy raz – z sieci i zapamiętaj (tylko jeśli to naprawdę gra)
    if (isGame(url.pathname)) {
      e.respondWith(caches.open(PAGE).then(c => c.match('./index.html').then(hit => hit || fetch(url.pathname, { cache: 'no-store' }).then(async r => { if (await goodPage(r)) await c.put('./index.html', r.clone()); return r; }))));
    }
    // inne strony (polityka prywatności itp.) – z sieci; bez internetu z pamięci przeglądarki, jeśli była
    else e.respondWith(fetch(e.request).catch(() => caches.match(e.request).then(r => r || Response.error())));
    return;
  }
  // sprawdzanie wersji i pobieranie nowej strony – zawsze z sieci
  if (url.search) return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
