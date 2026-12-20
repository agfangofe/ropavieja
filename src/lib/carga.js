// Tras publicar una versión nueva, quien tenía la app abierta pide trozos que ya no existen.
// En ese caso se recarga sola (una vez) en lugar de mostrar el error.
const CLAVE = 'barrio.recarga'

export async function cargar(importar) {
  try { return await importar() } catch (error) {
    let reciente = true
    try {
      reciente = Date.now() - Number(sessionStorage.getItem(CLAVE) || 0) < 30000
      if (!reciente) sessionStorage.setItem(CLAVE, String(Date.now()))
    } catch { /* sin almacenamiento no se puede evitar un bucle: no se recarga */ }
    if (reciente || navigator.onLine === false) throw error
    location.reload()
    return new Promise(() => {}) // se queda en "Cargando…" hasta que recarga
  }
}
