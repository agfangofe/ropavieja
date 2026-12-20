import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { toast } from '../lib/ui'

export function useQuedadas(userId) {
  const [quedadas, setQuedadas] = useState([])

  const fetch = useCallback(async () => {
    const { data } = await supabase
      .from('quedadas')
      .select(`*, profiles!quedadas_user_id_fkey(display_name, avatar_url), bares(name), quedada_asistentes(user_id, profiles!quedada_asistentes_user_id_fkey(display_name, avatar_url))`)
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at', { ascending: true })
    if (data) setQuedadas(data)
  }, [])

  useEffect(() => {
    if (!userId) return // los datos solo se ven con sesión
    fetch()
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetch, 300) }
    const ch = supabase.channel('quedadas-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quedadas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quedada_asistentes' }, programar)
      .subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [fetch, userId])

  async function createQuedada({ title, description, bar_id, scheduled_at }) {
    const { data, error } = await supabase.from('quedadas').insert({ user_id: userId, title, description, bar_id, scheduled_at }).select().single()
    if (error) throw error
    if (data) {
      await supabase.from('quedada_asistentes').insert({ quedada_id: data.id, user_id: userId })
      // Avisar al resto del grupo
      try {
        const { data: otros } = await supabase.from('profiles').select('id').neq('id', userId)
        if (otros?.length) await supabase.from('notificaciones').insert(otros.map(p => ({ user_id: p.id, from_user_id: userId, type: 'quedada', bar_id: bar_id || null, quedada_id: data.id })))
      } catch (e) { console.error('notif error', e) }
    }
    fetch()
  }

  async function toggleAsistencia(quedadaId, attending) {
    const { error } = attending
      ? await supabase.from('quedada_asistentes').delete().eq('quedada_id', quedadaId).eq('user_id', userId)
      : await supabase.from('quedada_asistentes').insert({ quedada_id: quedadaId, user_id: userId })
    if (error) toast('No se pudo guardar', 'error')
    else toast(attending ? 'Ya no estás apuntado' : 'Apuntado ✓')
    fetch()
  }

  async function deleteQuedada(quedadaId) {
    await supabase.from('quedadas').delete().eq('id', quedadaId)
    fetch()
  }

  return { quedadas, createQuedada, toggleAsistencia, deleteQuedada, refetch: fetch }
}
