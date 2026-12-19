import { supabase } from './supabase'
import { toast } from './ui'

// Etiqueta a los amigos en un post ya creado. Si falla, el post se queda igual.
export async function etiquetar(postId, ids) {
  if (!ids?.length) return
  const { error } = await supabase.from('post_etiquetas').insert(ids.map(user_id => ({ post_id: postId, user_id })))
  if (error) { console.error(error); toast('Publicado, pero no se pudo etiquetar a tus amigos', 'error') }
}
