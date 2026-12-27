import { useState, useEffect, useCallback, useRef } from 'react'
import { useAlVolver } from './useAlVolver'
import { supabase } from '../lib/supabase'
import { leerCopia, guardarCopia } from '../lib/copia'
import { toast } from '../lib/ui'
import { comentarResena } from '../lib/comentarios'

const TANDA = 30

export function useFeed(userId, grupo) {
  const [feed, setFeed] = useState([])
  const [loading, setLoading] = useState(true)
  const [fallo, setFallo] = useState(false)
  const [hayMas, setHayMas] = useState(false) // quedan opiniones más antiguas por cargar
  const cuantas = useRef({}) // por grupo, cuántas se piden: crece al bajar
  const turno = useRef({ pedido: 0, puesto: 0 }) // una respuesta que llega tarde no pisa a otra más nueva

  const actual = useRef(null)
  actual.current = grupo?.id // si se cambia de grupo a medias, se descarta lo que llegue tarde

  // Devuelve si ha llegado bien
  const fetchFeed = useCallback(async () => {
    if (!grupo) return false
    const n = cuantas.current[grupo.id] || TANDA, orden = ++turno.current.pedido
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
      .in('user_id', grupo.ids)
      .order('created_at', { ascending: false })
      .limit(n + 1) // una de más, para saber si quedan

    if (error) { console.error(error); setLoading(false); setFallo(true); return false }

    if (actual.current !== grupo.id || orden < turno.current.puesto) return true
    turno.current.puesto = orden
    setHayMas(data.length > n)
    const del = x => grupo.ids.includes(x.user_id) // solo gente de este grupo
    const enriched = data.slice(0, n).map(r => {
      const post = { ...r, likes: r.likes.filter(del), comentarios: r.comentarios.filter(del).map(c => ({ ...c, reacciones: c.reacciones.filter(del) })) }
      const userLiked = post.likes.some(l => l.user_id === userId)
      return { ...post, userLiked, likeCount: post.likes.length }
    })

    // «Opinión caliente»: en el mismo bar hay notas separadas por 1,5 puntos o más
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

    const completo = enriched.map(p => ({ ...p, isHot: hotBars.has(p.bar_id) }))
    setFeed(completo)
    setLoading(false)
    setFallo(false)
    guardarCopia(`feed.${userId}.${grupo.id}`, completo.slice(0, TANDA))
    return true
  }, [userId, grupo])

  useEffect(() => {
    if (!userId || !grupo) return // los datos solo se ven con sesión
    const copia = leerCopia(`feed.${userId}.${grupo.id}`)
    if (copia) { setFeed(copia); setLoading(false) }
    setHayMas(false)
    fetchFeed()

    let t

    const programar = () => { clearTimeout(t); t = setTimeout(fetchFeed, 300) }

    const channel = supabase
      .channel(`feed-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resenas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comentarios' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reacciones' }, programar)
      .subscribe()

    return () => { clearTimeout(t); supabase.removeChannel(channel) }
  }, [fetchFeed, userId, grupo])

  useAlVolver(fetchFeed)

  async function cargarMas() {
    const antes = cuantas.current[grupo.id] || TANDA
    cuantas.current[grupo.id] = antes + TANDA
    const ok = await fetchFeed()
    if (!ok) cuantas.current[grupo.id] = antes
    return ok
  }

  async function toggleLike(resenaId, currentlyLiked) {
    const { error } = currentlyLiked
      ? await supabase.from('likes').delete().eq('resena_id', resenaId).eq('user_id', userId)
      : await supabase.from('likes').insert({ resena_id: resenaId, user_id: userId })
    if (error) { console.error(error); toast('No se pudo guardar', 'error'); return }
    if (!currentlyLiked) {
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

  // Devuelve si se ha enviado, para no perder lo escrito
  async function postComment(resenaId, texto) {
    const resena = feed.find(r => r.id === resenaId)
    try { await comentarResena({ resena, texto, userId, miembros: grupo.miembros }) }
    catch (e) { console.error(e); toast('No se pudo enviar el comentario', 'error'); return false }
    await fetchFeed()
    return true
  }

  async function deleteComment(comentarioId) {
    const { error } = await supabase.from('comentarios').delete().eq('id', comentarioId)
    if (error) toast('No se pudo eliminar', 'error')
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

  const addEmojiComment = postComment // un emoji es un comentario más

  return { feed, loading, fallo, hayMas, cargarMas, toggleLike, postComment, deleteComment, toggleReaccion, addEmojiComment, refetch: fetchFeed }
}
