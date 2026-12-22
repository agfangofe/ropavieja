import { useEffect, useReducer, useRef } from 'react'
import { supabase } from './supabase'

// Las fotos son privadas: en la base de datos se guarda su dirección, pero con ella sola no se abren. Para verlas
// se pide un enlace firmado que caduca; solo se lo dan a quien puede ver esa publicación (reglas en supabase/20).
// Se guardan y se reutilizan, para que el móvil no descargue la misma foto cada vez.
const CUBO = 'bar-images', MARCA = `/storage/v1/object/public/${CUBO}/`
const CLAVE = 'barrio.copia.fotos' // «barrio.copia.»: se borra al cerrar sesión, como el resto de copias
const DURA = 3 * 86400, RENOVAR = 86400e3, MAXIMO = 400

function rutaDe(src) {
  const i = src ? src.indexOf(MARCA) : -1
  return i < 0 ? null : decodeURIComponent(src.slice(i + MARCA.length).split('?')[0])
}

let enlaces = null // ruta → { url, hasta }
function leer() {
  if (!enlaces) { try { enlaces = new Map(JSON.parse(localStorage.getItem(CLAVE)) || []) } catch { enlaces = new Map() } }
  return enlaces
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify([...leer()].sort((a, b) => b[1].hasta - a[1].hasta).slice(0, MAXIMO))) } catch { /* sin espacio */ }
}
export function olvidarFotos() { enlaces = new Map() }

// Todas las que se piden a la vez (un feed entero) van en una sola petición
let cola = new Map()
function pedir(ruta) {
  return new Promise(listo => {
    if (!cola.size) setTimeout(enviar, 20)
    cola.set(ruta, [...(cola.get(ruta) || []), listo])
  })
}
async function enviar() {
  const lote = cola
  cola = new Map()
  let firmados = []
  try { firmados = (await supabase.storage.from(CUBO).createSignedUrls([...lote.keys()], DURA)).data || [] } catch (e) { console.error('fotos', e) }
  const hasta = Date.now() + DURA * 1000
  firmados.forEach(f => { if (f.signedUrl && !f.error) leer().set(f.path, { url: f.signedUrl, hasta }) })
  if (firmados.length) guardar()
  lote.forEach(listos => listos.forEach(listo => listo()))
}

// Enlace con el que enseñar una foto guardada, o null mientras llega. Las que no son nuestras (Google) o aún no se han subido, tal cual
export function useFoto(src) {
  const [, repintar] = useReducer(n => n + 1, 0)
  const reintentada = useRef(null)
  const ruta = rutaDe(src)
  const enlace = ruta && leer().get(ruta)
  useEffect(() => {
    if (!ruta) return
    const e = leer().get(ruta)
    if (e && e.hasta - Date.now() > RENOVAR) return
    let vivo = true
    pedir(ruta).then(() => { if (vivo && !e) repintar() }) // si aún valía, el nuevo queda para la próxima vez
    return () => { vivo = false }
  }, [ruta])
  // Si no carga (p. ej. caducó con la app abierta), se pide otro enlace una vez
  const alFallar = () => {
    if (!ruta || reintentada.current === ruta || navigator.onLine === false) return
    reintentada.current = ruta
    pedir(ruta).then(repintar)
  }
  return [ruta ? enlace?.url || null : src || null, alFallar]
}
