// Apariencia: 'auto' sigue al móvil; 'claro' u 'oscuro' lo fuerzan. Se guarda en este dispositivo.
const CLAVE = 'barrio.tema'
const VALIDOS = ['auto', 'claro', 'oscuro']

export function leerTema() {
  try { const t = localStorage.getItem(CLAVE); return VALIDOS.includes(t) ? t : 'auto' } catch { return 'auto' }
}

export function aplicarTema(t = leerTema()) {
  if (t === 'auto') delete document.documentElement.dataset.tema
  else document.documentElement.dataset.tema = t
}

export function guardarTema(t) {
  try { localStorage.setItem(CLAVE, t) } catch { /* sin almacenamiento: vale solo hasta cerrar */ }
  aplicarTema(t)
}
