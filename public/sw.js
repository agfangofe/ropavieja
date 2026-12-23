// Service worker: avisos push y copia de la app para abrirla sin conexión.
// Al publicar, vite.config.js cambia __VERSION__ por la huella de los archivos de la app: así el
// móvil ve que hay versión nueva y vuelve a guardarlos todos.
const VERSION = '__VERSION__'
const PREFIJO = 'barrio-app-'
const CACHE = PREFIJO + VERSION
const FOTOS = 'barrio-fotos', MAX_FOTOS = 300 // se borra al cerrar sesión (src/lib/copia.js)
const PACIENCIA = 1200 // lo que se espera a la red al abrir antes de tirar de la copia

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

// Una foto no cambia nunca, pero su enlace sí (caduca): se guarda por su ruta, sin la firma. Así no se descarga dos veces
async function foto(event, url) {
  const clave = url.origin + url.pathname
  try { const ya = await (await caches.open(FOTOS)).match(clave); if (ya) return ya } catch { /* sin almacenamiento */ }
  let res
  try { res = await fetch(url.href, { mode: 'cors', credentials: 'omit' }) } catch { return fetch(event.request) }
  if (res.ok) {
    const copia = res.clone()
    event.waitUntil((async () => {
      const c = await caches.open(FOTOS)
      await c.put(clave, copia)
      const todas = await c.keys()
      await Promise.all(todas.slice(0, Math.max(0, todas.length - MAX_FOTOS)).map((k) => c.delete(k)))
    })().catch(() => {}))
  }
  return res
}

// Se guarda lo propio de la app (página y archivos con huella) y las fotos ya vistas. Los datos
// (Supabase), el mapa y todo lo externo pasan sin tocar.
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.pathname.startsWith('/storage/v1/object/sign/bar-images/')) { event.respondWith(foto(event, url)); return }
  if (url.origin !== self.location.origin) return

  // Páginas: primero la red; sin red, o si tarda demasiado, la última copia (y la nueva queda para la próxima vez)
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const esLaApp = url.pathname === '/' || url.pathname === '/index.html'
      const red = fetch(req).then(async (res) => {
        if (res.ok && esLaApp) { const copia = res.clone(); await (await caches.open(CACHE)).put('/', copia) }
        return res
      })
      try {
        if (!esLaApp) return await red
        event.waitUntil(red.catch(() => {}))
        const tarde = new Promise((r) => setTimeout(r, PACIENCIA)).then(async () => (await caches.open(CACHE)).match('/'))
        return (await Promise.race([red, tarde])) || (await red)
      } catch {
        const c = await caches.open(CACHE)
        return (await c.match(req)) || (await c.match('/')) || Response.error()
      }
    })())
    return
  }

  // Archivos con huella en el nombre: no cambian nunca, se sirven de la copia
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/letras/')) {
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
