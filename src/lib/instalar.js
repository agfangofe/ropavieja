import { estaOculto } from './ocultar'

// Detección de plataforma y del aviso de instalación de Android/Chrome.
export const CLAVE_INSTALAR_OCULTO = 'barrio.instalar.oculto'

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''

export const esIOS = /iphone|ipad|ipod/i.test(ua) ||
  (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
// En el iPhone, Compartir va dentro de otro botón: en Safari 26 es ··· y desde el 27, el de las rayitas junto a la dirección.
// En los demás (Safari de antes, iPad, Chrome) está a la vista. La versión de iOS no vale: Safari dice siempre 18
const safari = /iphone/i.test(ua) ? Number(ua.match(/Version\/(\d+)/)?.[1]) || 0 : 0
export const compartirDentroDe = safari >= 27 ? 'rayitas' : safari === 26 ? 'puntos' : null
export const esAndroid = /android/i.test(ua)
export const esMovil = esIOS || esAndroid
// Navegadores dentro de otras apps (Instagram, Facebook, etc.): ahí no se puede instalar
export const esNavegadorInterno = /Instagram|FBAN|FBAV|Line\/|Snapchat|TikTok|; wv\)/i.test(ua)

export function estaInstalada() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

export function instalarOcultado() {
  return estaOculto(CLAVE_INSTALAR_OCULTO)
}

// Android/Chrome avisa de que se puede instalar con este evento; lo guardamos para usarlo en un botón.
let eventoInstalar = null
const oyentes = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); eventoInstalar = e; oyentes.forEach(f => f()) })
  window.addEventListener('appinstalled', () => { eventoInstalar = null; oyentes.forEach(f => f()) })
}
export const puedeInstalarDirecto = () => !!eventoInstalar
export function alCambiarInstalable(fn) { oyentes.add(fn); return () => oyentes.delete(fn) }
export async function lanzarInstalacion() {
  if (!eventoInstalar) return false
  eventoInstalar.prompt()
  const { outcome } = await eventoInstalar.userChoice
  eventoInstalar = null
  oyentes.forEach(f => f())
  return outcome === 'accepted'
}
