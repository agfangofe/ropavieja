import { estaOculto } from './ocultar'

// Detección de plataforma y del aviso de instalación de Android/Chrome.
export const CLAVE_INSTALAR_OCULTO = 'barrio.instalar.oculto'

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''

export const esIOS = /iphone|ipad|ipod/i.test(ua) ||
  (typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
// Desde Safari 26, en el iPhone, Compartir va dentro del botón ··· (salvo que se cambie en Ajustes)
export const compartirEnPuntos = /iphone/i.test(ua) && /Version\/(2[6-9]|[3-9]\d)/.test(ua)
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
