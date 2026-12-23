import { useState, useEffect, useCallback, useRef } from 'react'
import { chk, toast } from '../lib/ui'
import { useAlVolver } from './useAlVolver'
import { supabase } from '../lib/supabase'
import { etiquetar } from '../lib/etiquetas'
import { leerCopia, guardarCopia } from '../lib/copia'
import { limpiarFotos } from '../lib/fotos'

export function usePosts(userId, grupo) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  const actual = useRef(null)
  actual.current = grupo?.id // si se cambia de grupo a medias, se descarta lo que llegue tarde

  const grupoId = grupo?.id
  const gente = grupo?.ids.join() // si alguien entra o sale, se vuelve a pedir
  const fetch = useCallback(async () => {
    if (!grupoId) return
    const { data } = await supabase
      .from('posts')
      .select(`*, profiles!posts_user_id_fkey(display_name, avatar_url), bares!posts_bar_id_fkey(name), bar_fotos!bar_fotos_post_id_fkey(id, image_url, created_at), post_etiquetas(user_id, profiles!post_etiquetas_user_id_fkey(display_name)), post_likes(user_id, emoji), post_comentarios(id, text, created_at, user_id, profiles!post_comentarios_user_id_fkey(display_name, avatar_url))`)
      .eq('grupo_id', grupoId)
      .order('created_at', { ascending: false })
      .limit(30)
    if (actual.current !== grupoId) return
    if (data) {
      const ex = x => x.profiles ? x : { ...x, profiles: { display_name: 'Antiguo miembro' } }
      const completo = data.map(p => ({ ...ex(p), post_comentarios: p.post_comentarios.map(ex), post_etiquetas: p.post_etiquetas.map(ex) }))
      setPosts(completo)
      guardarCopia(`posts.${userId}.${grupoId}`, completo)
    }
    setLoading(false)
  }, [userId, grupoId])

  useEffect(() => {
    if (!userId || !grupoId) return // los datos solo se ven con sesión
    // Se enseña enseguida lo último visto mientras llega lo nuevo (o si no hay red)
    const copia = leerCopia(`posts.${userId}.${grupoId}`)
    setPosts(copia || [])
    setLoading(!copia)
    fetch()
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetch, 300) }
    const ch = supabase.channel(`posts-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bar_fotos' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_etiquetas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comentarios' }, programar)
      .subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [fetch, userId, grupoId, gente])

  useAlVolver(fetch)

  // Fotos ya subidas (urls) → una publicación en el grupo elegido, con su texto, su bar y sus amigos si los hay. Sin fotos, solo el texto
  async function publicarFotos({ urls, texto, bar_id, amigos, grupo: destino }) {
    const { data: post } = await chk(supabase.from('posts').insert({ user_id: userId, grupo_id: destino.id, bar_id, text: texto }).select('id').single())
    if (urls.length) try {
      const t = Date.now() // un milisegundo entre fotos, para que conserven el orden en que se eligieron
      await chk(supabase.from('bar_fotos').insert(urls.map((image_url, i) => ({ bar_id, user_id: userId, image_url, post_id: post.id, created_at: new Date(t + i).toISOString() }))))
    } catch (e) { await supabase.from('posts').delete().eq('id', post.id); throw e }
    await etiquetar(post.id, amigos)
    // Los etiquetados ya reciben su propio aviso
    const avisar = urls.length ? destino.ids.filter(id => id !== userId && !amigos.includes(id)) : []
    if (avisar.length) await chk(supabase.from('notificaciones').insert(avisar.map(id => ({ user_id: id, from_user_id: userId, type: 'new_photo', bar_id, post_id: post.id })))).catch(e => console.error('notif error', e))
    fetch()
  }

  async function deletePost(postId) {
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (error) toast('No se pudo eliminar el post', 'error')
    else { const p = posts.find(x => x.id === postId); limpiarFotos([p?.image_url, ...(p?.bar_fotos || []).map(f => f.image_url)]) }
    fetch()
  }

  // Cambia los etiquetados de un post propio; solo se avisa a los nuevos
  async function cambiarEtiquetas(postId, antes, ahora) {
    const nuevos = ahora.filter(id => !antes.includes(id))
    const fuera = antes.filter(id => !ahora.includes(id))
    try {
      if (fuera.length) await chk(supabase.from('post_etiquetas').delete().eq('post_id', postId).in('user_id', fuera))
      if (nuevos.length) await chk(supabase.from('post_etiquetas').insert(nuevos.map(user_id => ({ post_id: postId, user_id }))))
      if (nuevos.length || fuera.length) toast('Etiquetas guardadas ✓')
      return true
    } catch(e) {
      console.error(e); toast('No se pudieron guardar las etiquetas', 'error')
      return false
    } finally { await fetch() }
  }

  async function quitarEtiqueta(postId) {
    const { error } = await supabase.from('post_etiquetas').delete().eq('post_id', postId).eq('user_id', userId)
    if (error) toast('No se pudo quitar la etiqueta', 'error')
    fetch()
  }

  // puesta: si ya la había puesto yo, se quita
  async function reaccionar(postId, emoji, puesta) {
    // Se marca al instante; la recarga confirma después
    setPosts(p => p.map(x => x.id !== postId ? x : { ...x, post_likes: puesta ? x.post_likes.filter(l => l.user_id !== userId || l.emoji !== emoji) : [...x.post_likes, { user_id: userId, emoji }] }))
    const { error } = puesta
      ? await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId).eq('emoji', emoji)
      : await supabase.from('post_likes').insert({ post_id: postId, user_id: userId, emoji })
    if (error) toast('No se pudo guardar', 'error')
    fetch()
  }

  // Devuelve si se ha enviado, para no perder lo escrito
  async function addComment(postId, text) {
    const { error } = await supabase.from('post_comentarios').insert({ post_id: postId, user_id: userId, text: text.trim() })
    if (error) { toast('No se pudo enviar el comentario', 'error'); return false }
    fetch()
    return true
  }

  async function deleteComment(commentId) {
    await supabase.from('post_comentarios').delete().eq('id', commentId)
    fetch()
  }

  return { posts, loading, publicarFotos, deletePost, quitarEtiqueta, cambiarEtiquetas, reaccionar, addComment, deleteComment, refetch: fetch }
}
