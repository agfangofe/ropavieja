import { useState, useEffect, useCallback, useRef } from 'react'
import { chk, toast } from '../lib/ui'
import { supabase } from '../lib/supabase'
import { etiquetar } from '../lib/etiquetas'
import { leerCopia, guardarCopia } from '../lib/copia'

export function usePosts(userId, grupo) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  const actual = useRef(null)
  actual.current = grupo?.id // si se cambia de grupo a medias, se descarta lo que llegue tarde

  const grupoId = grupo?.id
  const fetch = useCallback(async () => {
    if (!grupoId) return
    const { data } = await supabase
      .from('posts')
      .select(`*, profiles!posts_user_id_fkey(display_name, avatar_url), bares!posts_bar_id_fkey(name), bar_fotos!bar_fotos_post_id_fkey(id, image_url, created_at), post_etiquetas(user_id, profiles!post_etiquetas_user_id_fkey(display_name)), post_likes(user_id), post_comentarios(id, text, created_at, user_id, profiles!post_comentarios_user_id_fkey(display_name, avatar_url))`)
      .eq('grupo_id', grupoId)
      .order('created_at', { ascending: false })
      .limit(30)
    if (actual.current !== grupoId) return
    if (data) {
      const ex = x => x.profiles ? x : { ...x, profiles: { display_name: 'Antiguo miembro' } }
      const completo = data.map(p => ({ ...ex(p), post_comentarios: p.post_comentarios.map(ex), post_etiquetas: p.post_etiquetas.map(ex), userLiked: p.post_likes.some(l => l.user_id === userId), likeCount: p.post_likes.length }))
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
  }, [fetch, userId, grupoId])

  // Alguien ha entrado o salido del grupo
  const gente = grupo?.ids.join()
  useEffect(() => { fetch() }, [fetch, gente])

  async function createPost({ text, image_url, amigos }) {
    const { data: post, error } = await supabase.from('posts').insert({ user_id: userId, grupo_id: grupoId, text, image_url }).select('id').single()
    if (error) throw error
    await etiquetar(post.id, amigos)
    fetch()
  }

  async function deletePost(postId) {
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (error) toast('No se pudo eliminar el post', 'error')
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

  async function toggleLike(postId, liked) {
    if (liked) await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId)
    else await supabase.from('post_likes').insert({ post_id: postId, user_id: userId })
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

  async function uploadImage(file, uploadFn) {
    return uploadFn(file)
  }

  return { posts, loading, createPost, deletePost, quitarEtiqueta, cambiarEtiquetas, toggleLike, addComment, deleteComment, refetch: fetch }
}
