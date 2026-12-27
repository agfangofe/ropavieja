import { useState, useEffect, useCallback } from 'react'
import { useAlVolver } from './useAlVolver'
import { supabase } from '../lib/supabase'

const CAMPOS = `
  *,
  from_user:profiles!notificaciones_from_user_id_fkey(display_name, avatar_url),
  bares(name),
  problemas(nombre, texto),
  historia_respuestas(historia_id, text, emoji)
`

export function useNotificaciones(userId) {
  const [notifs, setNotifs] = useState([])
  const [unread, setUnread] = useState(0)

  const fetch = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase
      .from('notificaciones')
      .select(CAMPOS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
    if (data) {
      setNotifs(data.map(n => n.from_user ? n : { ...n, from_user: { display_name: 'Alguien' } }))
      setUnread(data.filter(n => !n.read).length)
    }
  }, [userId])

  useEffect(() => {
    fetch()
    if (!userId) return
    const channel = supabase
      .channel(`notifs-${userId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notificaciones',
      }, (payload) => {
        // Only refetch if this notification is for us
        if (payload.new?.user_id === userId) fetch()
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [fetch, userId])

  useAlVolver(fetch)

  async function markAllRead() {
    await supabase.from('notificaciones').update({ read: true }).eq('user_id', userId).eq('read', false)
    fetch()
  }

  async function marcarLeida(id) {
    setNotifs(p => p.map(n => n.id === id ? { ...n, read: true } : n))
    await supabase.from('notificaciones').update({ read: true }).eq('id', id)
    fetch()
  }

  // El aviso que se ha tocado en el móvil, que queda leído. null = ya no existe (p. ej. se canceló la quedada)
  async function abrirUna(id) {
    const { data, error } = await supabase.from('notificaciones').select(CAMPOS).eq('id', id).maybeSingle()
    if (error) throw error
    if (data && !data.read) await supabase.from('notificaciones').update({ read: true }).eq('id', id)
    fetch()
    return data
  }

  async function createNotif(toUserId, type, extra = {}) {
    if (toUserId === userId) return // no te notifiques a ti mismo
    await supabase.from('notificaciones').insert({
      user_id: toUserId,
      from_user_id: userId,
      type,
      ...extra,
    })
  }

  return { notifs, unread, markAllRead, marcarLeida, abrirUna, createNotif, refetch: fetch }
}
