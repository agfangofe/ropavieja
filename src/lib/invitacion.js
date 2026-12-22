// Enlace de invitación: https://…/?g=codigo. Se guarda porque entrar con Google recarga la página.
const CLAVE = 'barrio.invitacion'
// En el iPhone, quien pone Barrio en su pantalla de inicio desde una invitación la abre siempre con /?i=codigo
// (api/manifest.js). Solo cuenta la primera vez: si no, cada vez que abriera la app se le volvería a invitar.
const CLAVE_INICIO = 'barrio.invitacion.inicio'

export function leerCodigo(texto) {
  const t = (texto || '').trim()
  const m = t.match(/[?&]g=([0-9a-z]+)/i) || t.match(/^([0-9a-z]{8,})$/i)
  return m ? m[1].toLowerCase() : null
}

function deInicio() {
  const codigo = location.search.match(/[?&]i=([0-9a-z]{8,64})(?:&|$)/i)?.[1].toLowerCase()
  if (!codigo) return null
  try {
    if (localStorage.getItem(CLAVE_INICIO) === codigo) return null
    localStorage.setItem(CLAVE_INICIO, codigo)
  } catch { return null }
  return codigo
}

let enMemoria = leerCodigo(location.search) || deInicio()
if (enMemoria) {
  try { localStorage.setItem(CLAVE, enMemoria) } catch { /* sin almacenamiento */ }
}
if (/[?&][gi]=/.test(location.search)) {
  const url = new URL(location.href)
  url.searchParams.delete('g'); url.searchParams.delete('i')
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
