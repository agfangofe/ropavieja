import { supabase } from './supabase'
import { comprimirImagen, CAPTURA } from './imagen'
import { ultimoError } from './errores'
import { estaInstalada } from './instalar'

// Por dónde ha ido pasando la persona, para saber de qué pantalla habla
let visitadas = []
export function anotarPantalla(nombre) {
  if (visitadas.at(-1) !== nombre) visitadas = [...visitadas, nombre].slice(-3)
}

export async function contarProblema({ texto, imagen }) {
  const { data } = await supabase.auth.getSession()
  const userId = data?.session?.user?.id
  if (!userId) throw new Error('sin sesión')
  let captura = null
  if (imagen) {
    const file = await comprimirImagen(imagen, CAPTURA)
    const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase()
    captura = `${userId}/${Date.now()}.${ext}`
    const { error } = await supabase.storage.from('capturas').upload(captura, file, { contentType: file.type || 'image/jpeg' })
    if (error) throw error
  }
  const { error } = await supabase.from('problemas').insert({
    texto: texto.trim().slice(0, 1000),
    captura,
    pantalla: visitadas.join(' → ').slice(0, 100) || null,
    navegador: `${estaInstalada() ? '[instalada] ' : ''}${navigator.userAgent}`.slice(0, 300),
    ultimo_error: ultimoError()?.slice(0, 500) || null,
  })
  if (error) throw error
}

// Si la app se cae, le llega a quien la lleva como un problema más, con su aviso al móvil.
// El mismo fallo, una vez al día por móvil: quien recarga varias veces no manda varios. Devuelve si está avisado
const CAIDAS = 'barrio.caidas'
export async function avisarDeCaida(error) {
  try {
    const hoy = new Date().toDateString(), clave = String(error?.message || error).slice(0, 200)
    let vistas = {}
    try { vistas = JSON.parse(localStorage.getItem(CAIDAS)) || {} } catch { /* sin almacenamiento */ }
    if (vistas.dia === hoy && vistas.fallos?.includes(clave)) return true
    await contarProblema({ texto: 'Se le ha caído la app (aviso automático)' })
    try { localStorage.setItem(CAIDAS, JSON.stringify({ dia: hoy, fallos: [...(vistas.dia === hoy ? vistas.fallos : []), clave] })) } catch { /* sin almacenamiento */ }
    return true
  } catch { return false } // sin sesión o sin conexión
}

// «iPhone · app instalada» a partir del texto larguísimo que manda el navegador
export function movil(navegador = '') {
  const aparato = /iPhone/.test(navegador) ? 'iPhone' : /iPad/.test(navegador) ? 'iPad' : navegador.match(/Android[^;)]*(;\s*[^;)]+)?/)?.[0] || (/Mac OS X/.test(navegador) ? 'Mac' : /Windows/.test(navegador) ? 'Windows' : 'Otro')
  return `${aparato} · ${navegador.startsWith('[instalada]') ? 'app instalada' : 'navegador'}`
}
