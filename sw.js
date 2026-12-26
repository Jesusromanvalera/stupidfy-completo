/* STUPIDFY · service worker · 6.1.0-755356c7
   Se genera con el paquete PWA: no hace falta editarlo. Guarda SOLO la propia app (HTML, manifest e iconos) para que arranque
   sin conexión. La música, los podcasts y las llamadas a APIs (YouTube, Apple, Audius…) pasan siempre directas, sin intermediario. */
const VERSION = '6.1.0-755356c7';
const CACHE = 'stupidfy-app-' + VERSION;
const SHELL = ['index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/favicon-32.png'];
const BASE = new URL('./', self.registration.scope);
const abs = p => new URL(p, BASE).href;
const SHELL_URLS = new Set(SHELL.map(abs));
const ROOT = BASE.pathname;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(async p => {
      const r = await fetch(new Request(abs(p), { cache: 'reload' }));
      if (!r.ok) throw new Error(p + ' → ' + r.status);
      await c.put(abs(p), r);
    }));
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('stupidfy-app-') && k !== CACHE) || k.startsWith('stupidfy-fonts-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

const shell = async () => (await caches.match(abs('index.html'), { cacheName: CACHE })) || fetch(abs('index.html'));
const fromCache = async (url, req) => (await caches.match(url, { cacheName: CACHE })) || fetch(req);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (req.mode === 'navigate') { if (u.pathname === ROOT || u.pathname === ROOT + 'index.html') e.respondWith(shell()); return; }
    if (SHELL_URLS.has(u.origin + u.pathname)) e.respondWith(fromCache(u.origin + u.pathname, req));
    return;                                   // lo demás (audio con Range, descargas…) pasa sin tocar
  }
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'skip') self.skipWaiting();
  else if (d.type === 'ver' && e.source) e.source.postMessage({ type: 'ver', v: VERSION });
});
