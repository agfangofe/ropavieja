// Enlace de invitación: https://…/?g=codigo. Se guarda porque entrar con Google recarga la página.
const CLAVE = 'barrio.invitacion'

export function leerCodigo(texto) {
  const t = (texto || '').trim()
  const m = t.match(/[?&]g=([0-9a-z]+)/i) || t.match(/^([0-9a-z]{8,})$/i)
  return m ? m[1].toLowerCase() : null
}

let enMemoria = leerCodigo(location.search)
if (enMemoria) {
  try { localStorage.setItem(CLAVE, enMemoria) } catch { /* sin almacenamiento */ }
  const url = new URL(location.href)
  url.searchParams.delete('g')
  history.replaceState(null, '', url)
}

export function invitacionPendiente() {
  try { return enMemoria || localStorage.getItem(CLAVE) } catch { return enMemoria }
}
export function olvidarInvitacion() {
  enMemoria = null
  try { localStorage.removeItem(CLAVE) } catch { /* sin almacenamiento */ }
}
export const enlaceInvitacion = codigo => `${location.origin}/?g=${codigo}`
