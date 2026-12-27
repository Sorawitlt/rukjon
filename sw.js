/* รุกจน: keeps the game file so it opens without internet. The page is fetched fresh first, the copy is used when offline.
   It also adds the cross-origin isolation headers that GitHub Pages cannot send, so Fairy-Stockfish can use threads.
   signin.html is left alone: Google's sign-in window does not work on an isolated page. */
const CACHE = 'rukjon-v4';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png'];
const SIGNIN = /\/signin\.html$/;
const iso = r => {
  if (!r || r.status === 0 || r.type === 'opaque' || r.type === 'opaqueredirect') return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Embedder-Policy', 'credentialless');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
};
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (SIGNIN.test(url.pathname)) return; // straight from the network, no isolation headers
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { if (r.ok && /\/(index\.html)?$/.test(url.pathname)) { const c = r.clone(); caches.open(CACHE).then(x => x.put('./index.html', c)); } return iso(r); })
      .catch(() => caches.match('./index.html').then(iso)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)).then(iso));
});
