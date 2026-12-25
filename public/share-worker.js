// When Kal Nahi is installed on a phone, it shows up in the Share list. A shared letter arrives here as a form.
// It is put aside on this phone, the app opens and picks it up. Nothing else passes through this file.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'POST' || new URL(e.request.url).pathname !== '/share') return;
  e.respondWith((async () => {
    const file = (await e.request.formData()).get('letter');
    if (!(file instanceof File) || !file.size) return Response.redirect('/', 303);
    await (await caches.open('shared-letter')).put('/letter', new Response(file, { headers: { 'Content-Type': file.type } }));
    return Response.redirect('/?shared=1', 303);
  })().catch(() => Response.redirect('/#photo', 303)));
});
