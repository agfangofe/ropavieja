// Service worker: avisos push y copia de la app para abrirla sin conexión.
// Al publicar, vite.config.js cambia __VERSION__ por la huella de los archivos de la app: así el
// móvil ve que hay versión nueva y vuelve a guardarlos todos.
const VERSION = '__VERSION__'
const PREFIJO = 'barrio-app-'
const CACHE = PREFIJO + VERSION

self.addEventListener('install', (e) => {
  // Se guarda de entrada la página y todos los archivos de la app, para que haya algo que
  // enseñar sin red desde la primera visita (también las pantallas que cargan al abrirlas)
  e.waitUntil((async () => {
    const c = await caches.open(CACHE)
    await c.add('/').catch(() => {})
    try {
      const lista = await (await fetch('/precache.json', { cache: 'no-store' })).json()
      // Los que no han cambiado se copian de la versión anterior, sin descargarlos otra vez
      await Promise.all(lista.map(async (f) => {
        const ya = await caches.match(f)
        return ya ? c.put(f, ya) : c.add(f)
      }).map((p) => p.catch(() => {})))
    } catch { /* sin lista (p. ej. en desarrollo): se irán guardando al usarlos */ }
    await self.skipWaiting()
  })())
})
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Se conserva la versión anterior por si la app estaba abierta con ella y aún le faltan pantallas por cargar
  const viejas = (await caches.keys()).filter((k) => k.startsWith(PREFIJO) && k !== CACHE)
  await Promise.all(viejas.slice(0, -1).map((k) => caches.delete(k)))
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
      const guardado = await caches.match(req)
      if (guardado) return guardado
      const res = await fetch(req)
      if (res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()) }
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
    data: { url: data.url || '/', aviso: data.aviso },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { url = '/', aviso } = event.notification.data || {}
  event.waitUntil((async () => {
    // Qué aviso se ha tocado, para que la app abra lo que anuncia (lo recoge useAvisoTocado.js)
    if (aviso) {
      try {
        const buzon = await caches.open('barrio-aviso')
        await buzon.put('/aviso', new Response(JSON.stringify({ id: aviso, cuando: Date.now() })))
      } catch { /* queda la dirección */ }
    }
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) {
      if (!('focus' in w)) continue
      try { await w.focus() } catch { continue }
      w.postMessage({ tipo: 'aviso' })
      return
    }
    return self.clients.openWindow(url)
  })())
})
