// Copia local de lo último que se vio, para poder abrir la app sin conexión.
// Guarda por persona (y grupo) para que nunca se mezcle lo de unas cuentas con otras.
const PREFIJO = 'barrio.copia.'

export function leerCopia(clave) {
  try {
    const t = localStorage.getItem(PREFIJO + clave)
    return t ? JSON.parse(t) : null
  } catch { return null }
}

export function guardarCopia(clave, valor) {
  try { localStorage.setItem(PREFIJO + clave, JSON.stringify(valor)) } catch { /* sin espacio o sin almacenamiento */ }
}

// Al cerrar sesión o borrar la cuenta no debe quedar nada en el móvil
export function borrarCopias() {
  try {
    Object.keys(localStorage).filter(k => k.startsWith(PREFIJO)).forEach(k => localStorage.removeItem(k))
  } catch { /* nada que borrar */ }
  try { caches.delete('barrio-fotos').catch(() => {}) } catch { /* sin almacenamiento */ } // las fotos ya vistas (public/sw.js)
}
