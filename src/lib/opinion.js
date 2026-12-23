import { supabase } from './supabase'
import { chk } from './ui'

// Guarda una opinión: nueva, o la que ya tenía (id). Si es nueva, avisa a quien ya había opinado de ese bar. Devuelve su id
export async function guardarOpinion({ bar, userId, id, datos }) {
  if (id) { await chk(supabase.from('resenas').update(datos).eq('id', id)); return id }
  const { data } = await chk(supabase.from('resenas').insert({ bar_id: bar.id, user_id: userId, ...datos }).select('id').single())
  const otros = [...new Set((bar.resenas || []).map(r => r.user_id))].filter(u => u !== userId)
  await Promise.all(otros.map(user_id => supabase.from('notificaciones').insert({ user_id, from_user_id: userId, type: 'new_opinion', bar_id: bar.id })))
  return data.id
}
