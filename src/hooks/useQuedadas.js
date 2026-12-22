import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { toast } from '../lib/ui'

// Una quedada sigue a la vista un rato después de empezar, para quien llega tarde
const EN_MARCHA = 4 * 3600 * 1000

export function useQuedadas(userId, grupo) {
  const [quedadas, setQuedadas] = useState([])

  const actual = useRef(null)
  actual.current = grupo?.id // si se cambia de grupo a medias, se descarta lo que llegue tarde

  const grupoId = grupo?.id
  const fetch = useCallback(async () => {
    if (!grupoId) return
    const { data } = await supabase
      .from('quedadas')
      .select(`*, profiles!quedadas_user_id_fkey(display_name, avatar_url), bares(name), quedada_asistentes(user_id, profiles!quedada_asistentes_user_id_fkey(display_name, avatar_url))`)
      .eq('grupo_id', grupoId)
      .gte('scheduled_at', new Date(Date.now() - EN_MARCHA).toISOString())
      .order('scheduled_at', { ascending: true })
    if (data && actual.current === grupoId) setQuedadas(data)
  }, [grupoId])

  useEffect(() => {
    if (!userId || !grupoId) return // los datos solo se ven con sesión
    setQuedadas([])
    fetch()
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetch, 300) }
    const ch = supabase.channel(`quedadas-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quedadas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quedada_asistentes' }, programar)
      .subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [fetch, userId, grupoId])

  // Alguien ha entrado o salido del grupo
  const gente = grupo?.ids.join()
  useEffect(() => { fetch() }, [fetch, gente])

  async function createQuedada({ title, description, bar_id, scheduled_at }) {
    const { data, error } = await supabase.from('quedadas').insert({ user_id: userId, grupo_id: grupoId, title, description, bar_id, scheduled_at }).select().single()
    if (error) throw error
    if (data) {
      await supabase.from('quedada_asistentes').insert({ quedada_id: data.id, user_id: userId })
      // Avisar al resto del grupo
      try {
        const otros = grupo.ids.filter(id => id !== userId)
        if (otros.length) await supabase.from('notificaciones').insert(otros.map(id => ({ user_id: id, from_user_id: userId, type: 'quedada', bar_id: bar_id || null, quedada_id: data.id })))
      } catch (e) { console.error('notif error', e) }
    }
    fetch()
  }

  // La base de datos avisa a quienes se habían apuntado si cambia el día, la hora o el bar
  async function editQuedada(quedadaId, { title, description, bar_id, scheduled_at }) {
    const { data, error } = await supabase.from('quedadas').update({ title, description, bar_id, scheduled_at }).eq('id', quedadaId).select('id')
    if (error) throw error
    if (!data.length) throw new Error('La quedada ya no existe')
    fetch()
  }

  async function toggleAsistencia(quedadaId, attending) {
    const { error } = attending
      ? await supabase.from('quedada_asistentes').delete().eq('quedada_id', quedadaId).eq('user_id', userId)
      : await supabase.from('quedada_asistentes').insert({ quedada_id: quedadaId, user_id: userId })
    if (error) toast('No se pudo guardar', 'error')
    fetch()
    return !error
  }

  async function deleteQuedada(quedadaId) {
    // La base de datos avisa a quienes se habían apuntado
    const { error } = await supabase.from('quedadas').delete().eq('id', quedadaId)
    if (error) toast('No se pudo cancelar la quedada', 'error')
    else toast('Quedada cancelada')
    fetch()
  }

  return { quedadas, createQuedada, editQuedada, toggleAsistencia, deleteQuedada, refetch: fetch }
}
