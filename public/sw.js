// Service worker: avisos push y copia de la app para abrirla sin conexión.
const VERSION = 'v2'
const CACHE = 'barrio-app-' + VERSION

self.addEventListener('install', (e) => {
  // Se guarda de entrada la página y todos los archivos de la app, para que haya algo que
  // enseñar sin red desde la primera visita (también las pantallas que cargan al abrirlas)
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    await c.add('/').catch(() => {})
    try {
      const lista = await (await fetch('/precache.json', { cache: 'no-store' })).json()
      await Promise.all(lista.map((f) => c.add(f).catch(() => {})))
    } catch { /* sin lista (p. ej. en desarrollo): se irán guardando al usarlos */ }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const claves = await caches.keys()
  await Promise.all(claves.filter((k) => k.startsWith('barrio-app-') && k !== CACHE).map((k) => caches.delete(k)))
  await self.clients.claim()
})()))

// Solo se guarda lo propio de la app (página y archivos con huella). Los datos
// (Supabase), el mapa y todo lo externo pasan sin tocar.
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  // Páginas: primero la red; sin red, la última copia
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req)
        if (res.ok && (url.pathname === '/' || url.pathname === '/index.html')) {
          const c = await caches.open(CACHE); c.put('/', res.clone())
        }
        return res
      } catch {
        const c = await caches.open(CACHE)
        return (await c.match(req)) || (await c.match('/')) || Response.error()
      }
    })())
    return
  }

  // Archivos con huella en el nombre: no cambian nunca, se sirven de la copia
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const c = await caches.open(CACHE)
      const guardado = await c.match(req)
      if (guardado) return guardado
      const res = await fetch(req)
      if (res.ok) c.put(req, res.clone())
      return res
    })())
  }
})

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data && event.data.text() } }
  const title = data.title || 'Barrio'
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag,
    data: { url: data.url || '/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) { if ('focus' in w) return w.focus() }
    return self.clients.openWindow(url)
  })())
})
