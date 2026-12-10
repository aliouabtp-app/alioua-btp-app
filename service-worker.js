/* يونس | ALIOUA BTP — Service Worker
   الهدف: التطبيق يفتح حتى بلا إنترنت، ويتحدّث لوحدو ملي كاين اتصال.
   ما كيخزّن أبداً: Firebase، مفاتيح/طلبات الذكاء الاصطناعي، أي POST. */
const VERSION = 'yunus-2026-12-09a';
const CORE = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './vendor/pptxgen.bundle.js'];
const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await Promise.allSettled(CORE.map(u => c.add(new Request(u, {cache: 'reload'}))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

async function networkFirst(req, fallbackKey, ms) {
  const c = await caches.open(VERSION);
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(req, {signal: ctl.signal}); clearTimeout(t);
    if (r && r.ok) c.put(fallbackKey || req, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(fallbackKey || req, {ignoreSearch: true});
    if (hit) return hit;
    throw err;
  }
}
async function staleWhileRevalidate(req) {
  const c = await caches.open(VERSION), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, './index.html', 4000).catch(() => caches.match('./index.html'))); return; }
  if (url.origin === location.origin) { e.respondWith(staleWhileRevalidate(req)); return; }
  if (CDN_HOSTS.includes(url.hostname)) { e.respondWith(staleWhileRevalidate(req)); return; }
  // أي حاجة أخرى (Firebase, APIs): مباشرة للشبكة بلا تخزين
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow ? self.clients.openWindow('./') : null;
  }));
});
