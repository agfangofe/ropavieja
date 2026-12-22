// Historias que ya se han visto en este móvil (para el anillo de color). Basta con las últimas: duran un día.
const CLAVE = 'barrio.historias.vistas'
export function leerVistas() { try { return new Set(JSON.parse(localStorage.getItem(CLAVE)) || []) } catch { return new Set() } }
export function anotarVista(id) {
  try {
    const v = [...leerVistas()].filter(x => x !== id)
    localStorage.setItem(CLAVE, JSON.stringify([...v, id].slice(-100)))
  } catch { /* sin almacenamiento */ }
}
