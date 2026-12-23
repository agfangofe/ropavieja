import { supabase } from './supabase'
import { reportarError } from './errores'

// Para anunciar otro cambio grande: sube la versión y añade su punto en Novedades.jsx, quitando los que ya no digan nada nuevo (la fecha de abajo no se toca: marca quién conoció la app de antes)
export const VERSION = 15
const DESDE = '2026-12-20T15:18:00Z' // cuando llegaron los grupos

// Quien se registró después no conoció la app de antes: para esa persona no hay novedades
export const conocioLoAnterior = perfil => !!perfil && new Date(perfil.created_at) < new Date(DESDE)

// Si la columna aún no existe (undefined), no se muestra nada
export const hayNovedades = perfil => conocioLoAnterior(perfil) && perfil.novedades_vistas < VERSION

export async function marcarVistas(userId) {
  const { error } = await supabase.from('profiles').update({ novedades_vistas: VERSION }).eq('id', userId)
  if (error) reportarError(error, 'novedades') // volverá a salir la próxima vez
}
