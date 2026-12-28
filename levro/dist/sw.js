// Keeps the whole app on the phone, so cards open without a network. Cards themselves are never here.
const CACHE = 'levro-b995cd73a49a', FILES = ["./","app.js","fonts/manrope-cyrillic-500-normal.woff2","fonts/manrope-cyrillic-700-normal.woff2","fonts/manrope-cyrillic-800-normal.woff2","fonts/manrope-latin-500-normal.woff2","fonts/manrope-latin-700-normal.woff2","fonts/manrope-latin-800-normal.woff2","icon-180.png","icon-192.png","icon-512.png","icon-mask-512.png","icon.svg","levro.css","manifest.webmanifest","zxing_reader.wasm","zxing_writer.wasm"], INBOX = 'levro-inbox';

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((names) => Promise.all(names.filter((n) => n !== CACHE && n !== INBOX).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  // "Share → Левро" on Android: the file waits in the inbox until the page picks it up and deletes it.
  if (e.request.method === 'POST' && url.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const shared = (await e.request.formData()).get('file');
      if (shared instanceof File) await (await caches.open(INBOX)).put('shared', new Response(shared));
      return Response.redirect('./#prieto', 303);
    })());
    return;
  }
  if (e.request.method !== 'GET') return;
  const wanted = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(wanted, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
