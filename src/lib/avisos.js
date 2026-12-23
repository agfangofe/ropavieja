import { supabase } from './supabase'
import { chk } from './ui'
import { pushState } from './push'
import { estaOculto, ocultar } from './ocultar'

// Lo que cada persona puede elegir. Los tipos de aviso de cada tema están en la función notificar_push (supabase/25).
export const TEMAS = [
  { id: 'fotos', icono: 'camara', nombre: 'Fotos', detalle: 'Cuando alguien sube una' },
  { id: 'bares', icono: 'cerveza', nombre: 'Bares nuevos', detalle: 'Cuando alguien añade un bar' },
  { id: 'quiero', icono: 'marcador', nombre: 'Quiero ir', detalle: 'Cuando alguien quiere ir al mismo bar que tú' },
  { id: 'opiniones', icono: 'estrella', nombre: 'Opiniones', detalle: 'Cuando alguien puntúa un bar' },
  { id: 'comentarios', icono: 'chat', nombre: 'Comentarios y respuestas', detalle: 'En tus fotos, opiniones e historias' },
  { id: 'etiquetas', icono: 'amigos', nombre: 'Etiquetas', detalle: 'Cuando te etiquetan en una foto' },
]

export async function leerSilenciados(userId) {
  const { data } = await chk(supabase.from('avisos_silenciados').select('tema').eq('user_id', userId))
  return data.map(f => f.tema)
}

export async function silenciar(userId, tema, si) {
  const t = supabase.from('avisos_silenciados')
  await chk(si
    ? t.upsert({ user_id: userId, tema }, { onConflict: 'user_id,tema', ignoreDuplicates: true })
    : t.delete().eq('user_id', userId).eq('tema', tema))
}

// Tras publicar una foto: ¿toca preguntar por los avisos? Si dicen que no, en 14 días no se repite.
const PREGUNTADO = 'barrio.avisos.preguntado'
export async function tocaPreguntar() {
  if (estaOculto(PREGUNTADO)) return null
  const s = await Promise.race([pushState(), new Promise(r => setTimeout(r, 1500, 'on'))]).catch(() => 'unsupported')
  return ['default', 'denied', 'ios-install'].includes(s) ? s : null // cómo están los avisos, o null si no hay que preguntar
}
export const yaPreguntado = () => ocultar(PREGUNTADO)
