// Distancia en metros entre dos puntos { lat, lng }
export function distancia(a, b) {
  const rad = Math.PI / 180
  const s = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(s))
}

// "350 m · 6 min a pie", "4,2 km". El paseo es una estimación: línea recta + 30 %, a 80 m/min.
export function textoDistancia(m) {
  const d = m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', ',')} km`
  return m < 3000 ? `${d} · ${Math.max(1, Math.round(m * 1.3 / 80))} min a pie` : d
}

// Los bares de una ciudad y sus alrededores: a menos de 25 km de su centro
export const enCiudad = (centro, b) => b.lat != null && b.lng != null && distancia(centro, b) < 25000

// El grupo principal de bares, sin los que pillan muy lejos (p. ej. uno en otra ciudad),
// para que el mapa no se abra enseñando media España.
export function grupoPrincipal(bares, radio = 20000) {
  return bares.reduce((mejor, centro) => {
    const g = bares.filter(b => distancia(centro, b) < radio)
    return g.length > mejor.length ? g : mejor
  }, [])
}

// El punto medio de unos bares, o null si no hay ninguno
export const medio = bares => bares.length ? { lat: bares.reduce((s, b) => s + b.lat, 0) / bares.length, lng: bares.reduce((s, b) => s + b.lng, 0) / bares.length } : null

// Busca calles y sitios en España. Nominatim no permite buscar mientras se escribe: solo al confirmar.
export async function buscarSitio(texto, { lat = 40.4168, lng = -3.7038 } = {}) {
  const q = new URLSearchParams({
    q: texto, format: 'json', limit: 5, countrycodes: 'es', bounded: 0,
    viewbox: [lng - 0.5, lat + 0.5, lng + 0.5, lat - 0.5].join(','),
  })
  const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, { headers: { 'Accept-Language': 'es' } })
  if (!r.ok) throw new Error(`Nominatim ${r.status}`)
  return (await r.json()).map(s => {
    const [titulo, ...resto] = s.display_name.split(',')
    return { lat: parseFloat(s.lat), lng: parseFloat(s.lon), titulo, detalle: resto.slice(0, 2).join(',').trim() }
  })
}
