import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useFeed(userId) {
  const [feed, setFeed] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchFeed = useCallback(async () => {
    const { data, error } = await supabase
      .from('resenas')
      .select(`
        *,
        bares(name, barrio),
        profiles!resenas_user_id_fkey(display_name, avatar_url),
        likes(user_id),
        comentarios(
          id, text, created_at, user_id,
          profiles!comentarios_user_id_fkey(display_name, avatar_url),
          reacciones(emoji, user_id)
        )
      `)
      .order('created_at', { ascending: false })
      .limit(30)

    if (error) { console.error(error); return }

    const enriched = data.map(post => {
      const userLiked = post.likes.some(l => l.user_id === userId)
      return { ...post, userLiked, likeCount: post.likes.length }
    })

    // Detect "opinión caliente": same bar, score diff > 3
    const byBar = {}
    enriched.forEach(p => {
      if (!p.score) return
      if (!byBar[p.bar_id]) byBar[p.bar_id] = []
      byBar[p.bar_id].push(p.score)
    })
    const hotBars = new Set(
      Object.entries(byBar)
        .filter(([, scores]) => Math.max(...scores) - Math.min(...scores) >= 1.5)
        .map(([id]) => id)
    )

    setFeed(enriched.map(p => ({ ...p, isHot: hotBars.has(p.bar_id) })))
    setLoading(false)
  }, [userId])

  useEffect(() => {
    if (!userId) return // los datos solo se ven con sesión
    fetchFeed()

    let t

    const programar = () => { clearTimeout(t); t = setTimeout(fetchFeed, 300) }

    const channel = supabase
      .channel('feed-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resenas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comentarios' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reacciones' }, programar)
      .subscribe()

    return () => { clearTimeout(t); supabase.removeChannel(channel) }
  }, [fetchFeed, userId])

  async function toggleLike(resenaId, currentlyLiked) {
    if (currentlyLiked) {
      await supabase.from('likes').delete().eq('resena_id', resenaId).eq('user_id', userId)
    } else {
      await supabase.from('likes').insert({ resena_id: resenaId, user_id: userId })
      // Notify reseña author
      try {
        const { data: resena } = await supabase.from('resenas').select('user_id, bar_id').eq('id', resenaId).single()
        if (resena && resena.user_id !== userId) {
          await supabase.from('notificaciones').insert({ user_id: resena.user_id, from_user_id: userId, type: 'like', bar_id: resena.bar_id })
        }
      } catch(e) { console.error('notif error', e) }
    }
    await fetchFeed()
  }

  async function postComment(resenaId, text) {
    if (!text.trim()) return
    await supabase.from('comentarios').insert({ resena_id: resenaId, user_id: userId, text: text.trim() })
    // Notify reseña author
    try {
      const { data: resena } = await supabase.from('resenas').select('user_id, bar_id').eq('id', resenaId).single()
      if (resena && resena.user_id !== userId) {
        await supabase.from('notificaciones').insert({ user_id: resena.user_id, from_user_id: userId, type: 'mention', bar_id: resena.bar_id })
      }
    } catch(e) { console.error('notif error', e) }
    await fetchFeed()
  }

  async function toggleReaccion(comentarioId, emoji) {
    const existing = await supabase
      .from('reacciones')
      .select('id')
      .eq('comentario_id', comentarioId)
      .eq('user_id', userId)
      .eq('emoji', emoji)
      .single()

    if (existing.data) {
      await supabase.from('reacciones').delete().eq('id', existing.data.id)
    } else {
      await supabase.from('reacciones').insert({ comentario_id: comentarioId, user_id: userId, emoji })
    }
    await fetchFeed()
  }

  async function addEmojiComment(resenaId, emoji) {
    await supabase.from('comentarios').insert({ resena_id: resenaId, user_id: userId, text: emoji })
    await fetchFeed()
  }

  return { feed, loading, toggleLike, postComment, toggleReaccion, addEmojiComment, refetch: fetchFeed }
}
