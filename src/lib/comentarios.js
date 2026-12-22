import { supabase } from './supabase'
import { chk } from './ui'

// Sin tildes, espacios ni mayúsculas: «José Ruiz» y «@joseruiz» son la misma persona
export const comoMencion = s => (s || '').normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()

// Gente del grupo nombrada con @: por su nombre completo o, si no hay otro igual, solo por el de pila
export function mencionados(texto, miembros) {
  const nombres = [...texto.normalize('NFC').matchAll(/@([\p{L}\p{N}_.-]+)/gu)].map(m => comoMencion(m[1]))
  const pila = m => comoMencion(m.display_name?.trim().split(' ')[0])
  return miembros.filter(m => m.display_name && nombres.some(n => n === comoMencion(m.display_name)
    || (n === pila(m) && miembros.filter(x => pila(x) === n).length === 1)))
}

// Comenta una reseña y avisa a quien la escribió y a quien se nombre. Lanza un error si no se pudo guardar
export async function comentarResena({ resena, texto, userId, miembros }) {
  const t = texto.trim()
  const { data } = await chk(supabase.from('comentarios').insert({ resena_id: resena.id, user_id: userId, text: t }).select('id').single())
  const comun = { from_user_id: userId, type: 'mention', bar_id: resena.bar_id, resena_id: resena.id }
  const nombrados = mencionados(t, miembros).map(m => m.id).filter(id => id !== userId)
  const avisos = nombrados.map(user_id => ({ ...comun, user_id, comentario_id: data.id }))
  // Sin comentario enlazado, el aviso dice «comentó tu reseña» en vez de «te mencionó»
  if (resena.user_id !== userId && !nombrados.includes(resena.user_id)) avisos.push({ ...comun, user_id: resena.user_id })
  for (const a of avisos) { const { error } = await supabase.from('notificaciones').insert(a); if (error) console.error('notif error', error) }
}
