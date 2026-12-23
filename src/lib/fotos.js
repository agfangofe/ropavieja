import { useEffect, useReducer, useRef } from 'react'
import { supabase } from './supabase'
import { comprimirImagen, MINI } from './imagen'

// Las fotos son privadas: en la base de datos se guarda su dirección, pero con ella sola no se abren. Para verlas
// se pide un enlace firmado que caduca; solo se lo dan a quien puede ver esa publicación (reglas en supabase/20).
// Se guardan y se reutilizan, para que el móvil no descargue la misma foto cada vez.
const CUBO = 'bar-images', MARCA = `/storage/v1/object/public/${CUBO}/`
const CLAVE = 'barrio.copia.fotos' // «barrio.copia.»: se borra al cerrar sesión, como el resto de copias
const DURA = 3 * 86400, RENOVAR = 86400e3, MAXIMO = 600
const HORA = 3600e3, DE_MINIS = 'mini/'

function rutaDe(src) {
  const i = src ? src.indexOf(MARCA) : -1
  return i < 0 ? null : decodeURIComponent(src.slice(i + MARCA.length).split('?')[0])
}

let enlaces = null // ruta → { url, hasta }; url null: no hay miniatura de esa foto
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
  firmados.forEach(f => {
    if (f.signedUrl && !f.error) leer().set(f.path, { url: f.signedUrl, hasta })
    else if (f.path?.startsWith(DE_MINIS)) leer().set(f.path, { url: null, hasta: Date.now() + RENOVAR + HORA }) // se vuelve a mirar en una hora
  })
  if (firmados.length) guardar()
  lote.forEach(listos => listos.forEach(listo => listo()))
}

// --- Miniaturas: «mini/» + la ruta de la foto. Las ve quien puede ver la foto (reglas en supabase/23)
async function subirMini(ruta, archivo) {
  const mini = await comprimirImagen(archivo, MINI)
  if (mini.size > 80 * 1024) throw new Error('no se pudo reducir')
  const { error } = await supabase.storage.from(CUBO).upload(DE_MINIS + ruta, mini, { contentType: mini.type || 'image/jpeg', cacheControl: '31536000' })
  if (error && !/exist/i.test(error.message)) throw error // si ya la ha subido otra persona, mejor
}

// Sube una foto y devuelve la dirección que se guarda en la base de datos. La miniatura va detrás, sin hacer esperar
export async function subirFoto(ruta, archivo) {
  const { error } = await supabase.storage.from(CUBO).upload(ruta, archivo, { contentType: archivo.type || 'image/jpeg', cacheControl: '31536000' })
  if (error) throw error
  subirMini(ruta, archivo).catch(e => console.warn('miniatura', e)) // si falla, la hace el primero que la eche en falta
  return supabase.storage.from(CUBO).getPublicUrl(ruta).data.publicUrl
}

// Las fotos de antes no tienen miniatura: la hace, una sola vez, el primer móvil que la echa en falta
const pedidas = new Set()
let turno = Promise.resolve()
function hacerMini(ruta) {
  if (pedidas.has(ruta)) return
  pedidas.add(ruta)
  setTimeout(() => { // sin estorbar mientras se abre la app
    turno = turno.then(async () => {
      const url = leer().get(ruta)?.url
      if (!url || navigator.onLine === false) return
      let hasta = null
      try {
        const res = await fetch(url)
        if (!res.ok) return
        const blob = await res.blob()
        await subirMini(ruta, new File([blob], 'foto', { type: blob.type }))
      } catch (e) { console.warn('miniatura', e); hasta = Date.now() + RENOVAR + 7 * 86400e3 } // esta foto no se deja: no insistir
      if (hasta) leer().set(DE_MINIS + ruta, { url: null, hasta }); else leer().delete(DE_MINIS + ruta)
      guardar()
    })
  }, 4000)
}

// Al borrar una foto se borra también su archivo, con la miniatura, si ya no se usa en ningún otro sitio.
// Sin urls repasa lo que haya quedado suelto (p. ej. si otra persona borró el bar). La lista la da la base de datos (supabase/24)
export async function limpiarFotos(urls = []) {
  try {
    const { data } = await supabase.rpc('mis_fotos_sin_uso', { p_recientes: urls.map(rutaDe).filter(Boolean) })
    if (!data?.length) return
    const rutas = data.flatMap(r => r.startsWith(DE_MINIS) ? [r] : [r, DE_MINIS + r])
    const { error } = await supabase.storage.from(CUBO).remove(rutas)
    if (error) throw error
    rutas.forEach(r => leer().delete(r))
    guardar()
    // Y la copia de este móvil (public/sw.js), que se guarda por la ruta del archivo
    const copias = 'caches' in window && await caches.has('barrio-fotos') && await caches.open('barrio-fotos')
    if (copias) for (const c of await copias.keys()) if (rutas.some(r => decodeURIComponent(c.url).endsWith(`/${CUBO}/${r}`))) await copias.delete(c)
  } catch (e) { console.warn('limpiar fotos', e) } // no molesta a nadie: se vuelve a intentar en el repaso diario
}
const REPASO = 'barrio.repaso'
export function repasarFotos() {
  try {
    if (Date.now() - (Number(localStorage.getItem(REPASO)) || 0) < 86400e3 || navigator.onLine === false) return
    localStorage.setItem(REPASO, String(Date.now()))
  } catch { return }
  limpiarFotos()
}

const vale = e => !!e && e.hasta - Date.now() > RENOVAR

// Enlace con el que enseñar una foto guardada, o null mientras llega. Las que no son nuestras (Google) o aún no se han subido, tal cual.
// mini: basta con la pequeña; si no la hay, se enseña la grande
export function useFoto(src, mini) {
  const [, repintar] = useReducer(n => n + 1, 0)
  const reintentada = useRef(null), preguntada = useRef(null)
  const ruta = rutaDe(src)
  const rutaMini = mini && ruta ? DE_MINIS + ruta : null
  const m = rutaMini && leer().get(rutaMini)
  const grande = ruta && leer().get(ruta)
  // Mientras no se sepa si hay miniatura no se enseña la grande, para no descargarla a lo tonto
  const url = !ruta ? src || null : m?.url || (!rutaMini || m || preguntada.current === rutaMini ? grande?.url || null : null)
  useEffect(() => {
    if (!ruta) return
    const faltan = rutaMini ? (vale(leer().get(rutaMini)) && (leer().get(rutaMini).url || vale(leer().get(ruta))) ? [] : [rutaMini, ruta]) : vale(leer().get(ruta)) ? [] : [ruta]
    if (!faltan.length) return
    let vivo = true
    const tenia = !!url
    Promise.all(faltan.map(pedir)).then(() => { preguntada.current = rutaMini; if (vivo && !tenia) repintar() }) // si aún valía, el nuevo queda para la próxima vez
    return () => { vivo = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruta, rutaMini])
  const sinMini = !!rutaMini && !!m && !m.url && vale(m) && !!grande?.url
  useEffect(() => { if (sinMini) hacerMini(ruta) }, [sinMini, ruta])
  // Si no carga (p. ej. caducó con la app abierta), se pide otro enlace una vez
  const alFallar = () => {
    if (!ruta || reintentada.current === ruta || navigator.onLine === false) return
    reintentada.current = ruta
    Promise.all((rutaMini ? [rutaMini, ruta] : [ruta]).map(pedir)).then(() => { preguntada.current = rutaMini; repintar() })
  }
  return [url, alFallar]
}
