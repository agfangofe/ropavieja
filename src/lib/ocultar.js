// Los avisos cerrados con ✕ vuelven a salir pasados 14 días.
export function estaOculto(clave) {
  try { return Date.now() - Number(localStorage.getItem(clave) || 0) < 14 * 864e5 } catch { return false }
}
export function ocultar(clave) {
  try { localStorage.setItem(clave, String(Date.now())) } catch { /* sin almacenamiento */ }
}
