import { estaOculto, ocultar } from './ocultar'

// En la pantalla principal sale un solo consejo a la vez (instalar, avisos, invitar, puntuar).
// Si se deja ahí sin hacerle caso tres días, descansa dos semanas y deja sitio al siguiente. El de puntuar, que sale el
// primero, solo espera un día: así no retrasa el de los avisos.
const VISTOS = 'barrio.consejos.vistos'
const PAUSA = 'barrio.consejos.pausa'
export const INVITAR_OCULTO = 'barrio.invitar.oculto'
const DIAS = 3, DIAS_DE = { votar: 1 }, DESCANSO = 14 * 864e5, MEDIO_DIA = 432e5
const hoy = () => new Date().toDateString()

function leer() { try { return JSON.parse(localStorage.getItem(VISTOS)) || {} } catch { return {} } }

export function cansado(id) {
  const v = leer()[id]
  return !!v && v.n >= (DIAS_DE[id] || DIAS) && v.dia !== hoy() && Date.now() - new Date(v.dia).getTime() < DESCANSO
}

export function anotarVisto(id) {
  const todos = leer(), v = todos[id]
  if (v?.dia === hoy()) return
  const n = v && v.n < DIAS ? v.n + 1 : 1
  try { localStorage.setItem(VISTOS, JSON.stringify({ ...todos, [id]: { n, dia: hoy() } })) } catch { /* sin almacenamiento */ }
}

// Al cerrar uno no aparece otro al momento: el siguiente espera medio día
export const enPausa = () => { try { return Date.now() - Number(localStorage.getItem(PAUSA) || 0) < MEDIO_DIA } catch { return false } }
export const pausar = () => ocultar(PAUSA)
export { estaOculto }
