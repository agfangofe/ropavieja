import { useEffect, useState } from 'react'
import { CIUDADES } from './ciudades'

export const MAX_CIUDAD = 60
const CLAVE = 'barrio.ciudades' // las buscadas en internet, para no repetir la búsqueda

const limpio = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const LISTA = CIUDADES.map(([nombre, lat, lng, ...otros]) => ({ nombre, lat, lng, claves: [nombre, ...otros].map(limpio) }))
const punto = c => c ? { lat: c.lat, lng: c.lng } : null

// Lo escrito, completado con la ciudad más grande que empieza así: «val» → «Valencia». Null si no hay ninguna.
// Compara letra a letra, sin acentos ni mayúsculas, para poder pintar lo que falta detrás de lo escrito.
const plano = s => s.normalize('NFC').replace(/./gu, c => c.normalize('NFD')[0]).toLowerCase()
const NOMBRES = CIUDADES.flatMap(([nombre, , , ...otros]) => [nombre, ...otros]).map(nombre => ({ nombre, plano: plano(nombre) }))
export function completarCiudad(texto) {
  const t = plano(texto)
  return t.trim().length < 2 ? null : NOMBRES.find(c => c.plano.startsWith(t))?.nombre ?? null
}

// "Madrid", "madrid " o "Madrid, España"
const enLista = texto => {
  const t = limpio(texto), sinResto = limpio((texto || '').split(/[,(]/)[0])
  return LISTA.find(c => c.claves.includes(t)) || LISTA.find(c => c.claves.includes(sinResto))
}

function leerBuscadas() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {} } catch { return {} } }

async function buscarCiudad(texto) {
  const pedir = async extra => {
    const q = new URLSearchParams({ q: texto, format: 'json', limit: 1, featureType: 'settlement', ...extra })
    const r = await fetch(`https://nominatim.openstreetmap.org/search?${q}`, { headers: { 'Accept-Language': 'es' }, signal: AbortSignal.timeout(4000) })
    if (!r.ok) throw new Error(`Nominatim ${r.status}`)
    const [s] = await r.json()
    return s ? { lat: parseFloat(s.lat), lng: parseFloat(s.lon) } : null
  }
  return await pedir({ countrycodes: 'es' }) || await pedir({})
}

// Dónde está la ciudad: un punto, null (no hay ciudad o no se encuentra) o undefined mientras se busca.
// Las de la lista salen al momento; los pueblos y el resto se buscan una vez y se recuerdan.
export function useCentroCiudad(texto) {
  const clave = limpio(texto)
  const [buscada, setBuscada] = useState({}) // { clave, punto }
  const conocida = !clave ? null : punto(enLista(texto)) ?? leerBuscadas()[clave]
  const falta = conocida === undefined

  useEffect(() => {
    if (!falta) return
    let vivo = true
    buscarCiudad(texto).then(p => {
      // Si no existe tal cual, vale la de la lista con la que empieza («Las Palmas de lo que sea»)
      const r = p || punto(LISTA.find(c => c.claves.some(k => clave.startsWith(`${k} `))))
      try { localStorage.setItem(CLAVE, JSON.stringify({ ...leerBuscadas(), [clave]: r })) } catch { /* sin almacenamiento */ }
      return r
    }).catch(e => { console.error(e); return null }).then(p => { if (vivo) setBuscada({ clave, punto: p }) })
    return () => { vivo = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, falta])

  if (!falta) return conocida
  return buscada.clave === clave ? buscada.punto : undefined
}
