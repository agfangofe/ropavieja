import { useState, useEffect, useCallback } from 'react'
import { toast } from '../lib/ui'
import { supabase } from '../lib/supabase'
import { etiquetar } from '../lib/etiquetas'

export function usePosts(userId) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const { data } = await supabase
      .from('posts')
      .select(`*, profiles!posts_user_id_fkey(display_name, avatar_url), bares!posts_bar_id_fkey(name), bar_fotos!bar_fotos_post_id_fkey(id, image_url, created_at), post_etiquetas(user_id, profiles!post_etiquetas_user_id_fkey(display_name)), post_likes(user_id), post_comentarios(id, text, created_at, user_id, profiles!post_comentarios_user_id_fkey(display_name, avatar_url))`)
      .order('created_at', { ascending: false })
      .limit(30)
    if (data) {
      setPosts(data.map(p => ({ ...p, userLiked: p.post_likes.some(l => l.user_id === userId), likeCount: p.post_likes.length })))
    }
    setLoading(false)
  }, [userId])

  useEffect(() => {
    fetch()
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetch, 300) }
    const ch = supabase.channel('posts-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bar_fotos' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_etiquetas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comentarios' }, programar)
      .subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [fetch])

  async function createPost({ text, image_url, amigos }) {
    const { data: post, error } = await supabase.from('posts').insert({ user_id: userId, text, image_url }).select('id').single()
    if (error) throw error
    await etiquetar(post.id, amigos)
    fetch()
  }

  async function deletePost(postId) {
    const { error } = await supabase.from('posts').delete().eq('id', postId)
    if (error) toast('No se pudo eliminar el post', 'error')
    fetch()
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

  async function addComment(postId, text) {
    if (!text.trim()) return
    await supabase.from('post_comentarios').insert({ post_id: postId, user_id: userId, text: text.trim() })
    fetch()
  }

  async function deleteComment(commentId) {
    await supabase.from('post_comentarios').delete().eq('id', commentId)
    fetch()
  }

  async function uploadImage(file, uploadFn) {
    return uploadFn(file)
  }

  return { posts, loading, createPost, deletePost, quitarEtiqueta, toggleLike, addComment, deleteComment, refetch: fetch }
}
