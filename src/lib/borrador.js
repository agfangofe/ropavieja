import { useEffect } from 'react'
import { confirmar } from './ui'

// Fichas con algo a medio escribir. Antes de cerrarlas (fuera, arrastrando, «atrás» o Cancelar) se pregunta.
const aMedias = new Set()

export function useBorrador(ficha, hayCambios) {
  useEffect(() => {
    if (!hayCambios) return
    aMedias.add(ficha)
    return () => { aMedias.delete(ficha) }
  }, [ficha, hayCambios])
}

export const hayBorrador = ficha => aMedias.has(ficha)
export const soltarBorrador = ficha => { aMedias.delete(ficha) } // ya está guardado: se cierra sin preguntar

// Hace «cerrar» si no hay nada a medias o si se confirma. Devuelve si lo ha hecho
export async function salirDe(ficha, cerrar) {
  if (aMedias.has(ficha) && !(await confirmar('¿Salir sin guardar?', { boton: 'Salir sin guardar', volver: 'Seguir', detalle: 'Se perderá lo que has puesto.' }))) return false
  aMedias.delete(ficha)
  cerrar()
  return true
}
