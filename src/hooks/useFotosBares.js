import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { agruparFotos } from '../lib/fotos'

// Fotos subidas a las fichas de los bares, agrupadas para el feed
export function useFotosBares(userId) {
  const [tandas, setTandas] = useState([])

  const fetch = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase
      .from('bar_fotos')
      .select('id, bar_id, user_id, image_url, created_at, bares!bar_fotos_bar_id_fkey(name), profiles!bar_fotos_user_id_fkey(display_name, avatar_url)')
      .order('created_at', { ascending: false })
      .limit(60)
    if (error) { console.error(error); return }
    setTandas(agruparFotos(data))
  }, [userId])

  useEffect(() => {
    fetch()
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetch, 300) }
    const ch = supabase.channel('fotos-bares-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bar_fotos' }, programar)
      .subscribe()
    return () => { clearTimeout(t); supabase.removeChannel(ch) }
  }, [fetch])

  return { tandas }
}
