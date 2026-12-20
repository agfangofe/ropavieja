import { supabase } from './supabase'

// Guarda los fallos de la app en la tabla errores_app (solo se pueden leer desde el panel de Supabase).
// Como mucho 5 por visita y sin repetir el mismo mensaje.
const VERSION = '2026-12'
const vistos = new Set()
let enviados = 0
let ultimo = null
export const ultimoError = () => ultimo

export async function reportarError(error, extra = '') {
  try {
    const mensaje = String(error?.message || error || 'Error desconocido').slice(0, 1000)
    ultimo = mensaje
    if (vistos.has(mensaje) || enviados >= 5) return
    vistos.add(mensaje); enviados++
    const { data } = await supabase.auth.getSession()
    if (!data?.session) return
    await supabase.from('errores_app').insert({
      mensaje,
      detalle: [extra, error?.stack].filter(Boolean).join('\n').slice(0, 4000) || null,
      url: location.href.slice(0, 500),
      navegador: navigator.userAgent.slice(0, 300),
      version: VERSION,
    })
  } catch { /* nunca romper la app por informar de un error */ }
}

export function instalarRegistroErrores() {
  window.addEventListener('error', e => reportarError(e.error || e.message, `${e.filename || ''}:${e.lineno || ''}`))
  window.addEventListener('unhandledrejection', e => reportarError(e.reason, 'promesa sin capturar'))
}
