import { useState, useEffect, useCallback, useRef } from 'react'
import { useAlVolver } from './useAlVolver'
import { supabase } from '../lib/supabase'
import { chk } from '../lib/ui'

export function useHistorias(userId, grupo) {
  const [historias, setHistorias] = useState([])

  const actual = useRef(null)
  actual.current = grupo?.id // si se cambia de grupo a medias, se descarta lo que llegue tarde

  const fetch = useCallback(async () => {
    if (!grupo) return
    const { data } = await supabase
      .from('historias')
      .select(`*, profiles!historias_user_id_fkey(display_name, avatar_url), bares(name)`)
      .in('user_id', grupo.ids)
      .contains('grupos', [grupo.id])
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
    if (data && actual.current === grupo.id) setHistorias(data)
  }, [grupo])

  useEffect(() => {
    if (!userId || !grupo) return // los datos solo se ven con sesión
    fetch()
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetch, 300) }
    const channel = supabase
      .channel(`historias-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'historias' }, programar)
      .subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(channel) }
  }, [fetch, userId, grupo])

  useAlVolver(fetch)

  // Una historia por foto; el texto va en la primera
  async function addHistorias({ urls, texto, bar_id, grupos }) {
    const t = Date.now()
    await chk(supabase.from('historias').insert(urls.map((image_url, i) => ({ user_id: userId, bar_id, image_url, caption: i ? null : texto, grupos, created_at: new Date(t + i).toISOString() }))))
    fetch()
  }

  return { historias, addHistorias, refetch: fetch }
}
