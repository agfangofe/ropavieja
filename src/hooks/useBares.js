import { useState, useEffect, useCallback, useRef } from 'react'
import { useAlVolver } from './useAlVolver'
import { supabase } from '../lib/supabase'
import { comprimirImagen } from '../lib/imagen'
import { subirFoto } from '../lib/fotos'
import { toast } from '../lib/ui'
import { leerCopia, guardarCopia } from '../lib/copia'
import { conRanking } from '../lib/ranking'

export function useBares(userId, grupo) {
  const [bares, setBares] = useState([])
  const [loading, setLoading] = useState(true)
  const [fallo, setFallo] = useState(false)

  const actual = useRef(null)
  actual.current = grupo?.id // si se cambia de grupo a medias, se descarta lo que llegue tarde

  const fetchBares = useCallback(async () => {
    if (!grupo) return
    const clave = `bares.${userId}.${grupo.id}`
    // A la vez que los bares, las notas personales: tabla aparte que solo devuelve las del propio usuario
    const pideNotas = supabase.from('notas_personales').select('bar_id, nota').eq('user_id', userId).then(r => r.data || [])
    const { data, error } = await supabase
      .from('bares')
      .select(`
        *,
        resenas(
          id, score, tapa_score, review_text, user_id, created_at,
          profiles!resenas_user_id_fkey(id, display_name, avatar_url),
          comentarios(
            id, text, created_at, user_id,
            profiles!comentarios_user_id_fkey(display_name, avatar_url)
          )
        ),
        bar_fotos!bar_fotos_bar_id_fkey(image_url, user_id, es_portada),
        favoritos(user_id, profiles!favoritos_user_id_fkey(display_name)),
        checkins(user_id, created_at, profiles!checkins_user_id_fkey(display_name))
      `)
      .order('created_at', { ascending: false })

    if (error) { console.error(error); setLoading(false); setFallo(true); return }

    const misNotas = Object.fromEntries((await pideNotas).map(n => [n.bar_id, n.nota]))

    if (actual.current !== grupo.id) return
    // La ficha del bar es común a todos los grupos; el resto, solo de la gente de este
    const del = x => grupo.ids.includes(x.user_id)
    const enriched = data.map(b => {
      const bar = {
        ...b,
        added_by: grupo.ids.includes(b.added_by) ? b.added_by : null,
        image_url: b.bar_fotos.find(f => f.es_portada && del(f))?.image_url || null,
        resenas: b.resenas.filter(del).map(r => ({ ...r, comentarios: r.comentarios.filter(del) })),
        favoritos: b.favoritos.filter(del),
        checkins: b.checkins.filter(del),
      }
      const scores = bar.resenas.map(r => r.score).filter(Boolean)
      const avgScore = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length) : null
      const isFav = bar.favoritos.some(f => f.user_id === userId)
      const userVisited = bar.checkins.some(c => c.user_id === userId)
      const favCount = bar.favoritos.length
      const checkinCount = bar.checkins?.length || 0

      return { ...bar, miNota: misNotas[bar.id] || null, avgScore, isFav, userVisited, favCount, reviewCount: scores.length, checkinCount }
    })

    // 👑 el favorito de más gente, si lo es de al menos dos personas
    const maxFavs = Math.max(...enriched.map(b => b.favCount), 0)
    const crowned = conRanking(enriched.map(b => ({ ...b, isCrown: b.favCount === maxFavs && maxFavs > 1 })), userId)
    setBares(crowned)
    setLoading(false)
    setFallo(false)
    guardarCopia(clave, crowned)
    return crowned
  }, [userId, grupo])

  useEffect(() => {
    if (!userId || !grupo) return // los datos solo se ven con sesión
    // Se enseña enseguida lo último visto mientras llega lo nuevo (o si no hay red)
    const copia = leerCopia(`bares.${userId}.${grupo.id}`)
    if (copia) { setBares(conRanking(copia, userId)); setLoading(false) }
    fetchBares()

    // Realtime subscription
    let t
    const programar = () => { clearTimeout(t); t = setTimeout(fetchBares, 300) }
    const channel = supabase
      .channel(`bares-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bares' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resenas' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'favoritos' }, programar)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'checkins' }, programar)
      .subscribe()

    return () => { clearTimeout(t); supabase.removeChannel(channel) }
  }, [fetchBares, userId, grupo])

  useAlVolver(fetchBares)

  // avisar: false si el bar llega con una foto, que ya lleva su propio aviso. Devuelve el id del bar
  async function addBar(data, { avisar = true } = {}) {
    const { data: nuevo, error } = await supabase.from('bares').insert({
      name: data.name.trim(),
      barrio: data.barrio,
      precio_cana: data.precio_cana || null,
      precio_doble: data.precio_doble || null,
      precio_tercio: data.precio_tercio || null,
      precio_vermut: data.precio_vermut || null,
      image_url: data.image_url || null,
      lat: data.lat || null,
      lng: data.lng || null,
      added_by: userId,
      last_activity_at: new Date().toISOString(),
    }).select('id').single()
    if (error) throw error

    // El resto de fotos va a la galería del bar
    if (data.masFotos?.length) {
      const { error: errFotos } = await supabase.from('bar_fotos').insert(data.masFotos.map(image_url => ({ bar_id: nuevo.id, user_id: userId, image_url })))
      if (errFotos) { console.error(errFotos); toast('El bar se ha añadido, pero faltan fotos en su galería', 'error') }
    }

    // Quien añade un bar ya ha estado: sale con «Estuve aquí» marcado
    const { error: errVisita } = await supabase.from('checkins').insert({ bar_id: nuevo.id, user_id: userId })
    if (errVisita) console.error(errVisita)

    // Primera opinión, si se puso nota
    if (data.nota || data.tapa_score || data.review?.trim()) {
      const { error: errOpinion } = await supabase.from('resenas').insert({
        bar_id: nuevo.id,
        user_id: userId,
        score: parseFloat(String(data.nota).replace(',', '.')) || null,
        tapa_score: data.tapa_score || null,
        review_text: data.review?.trim() || null,
      })
      if (errOpinion) { console.error(errOpinion); toast('El bar se ha añadido, pero tu opinión no. Ponla desde su ficha', 'error') }
    }
    await fetchBares()

    if (!avisar) return nuevo.id
    // Avisar al resto
    try {
      const otros = grupo.ids.filter(id => id !== userId)
      if (otros.length) {
        await supabase.from('notificaciones').insert(otros.map(id => ({ user_id: id, from_user_id: userId, type: 'new_bar', bar_id: nuevo.id })))
      }
    } catch(e) { console.error('notif error', e) }
    return nuevo.id
  }

  async function toggleFav(barId, currentlyFav) {
    // Se marca al instante; la recarga confirma después
    setBares(prev => prev.map(b => b.id !== barId ? b : { ...b, isFav: !currentlyFav, favCount: b.favCount + (currentlyFav ? -1 : 1), favoritos: currentlyFav ? b.favoritos.filter(f => f.user_id !== userId) : [...b.favoritos, { user_id: userId }] }))
    const { error } = currentlyFav
      ? await supabase.from('favoritos').delete().eq('bar_id', barId).eq('user_id', userId)
      : await supabase.from('favoritos').insert({ bar_id: barId, user_id: userId })
    if (error) toast('No se pudo cambiar el favorito', 'error')
    else toast(currentlyFav ? 'Quitado de favoritos' : 'Añadido a favoritos ✓')
    await fetchBares()
  }

  // Devuelve si se ha guardado
  async function addCheckin(barId) {
    const { error } = await supabase.from('checkins').upsert({ bar_id: barId, user_id: userId, created_at: new Date().toISOString() }, { onConflict: 'bar_id,user_id' })
    if (error) { console.error(error); toast('No se pudo guardar. Prueba otra vez', 'error'); return false }
    await fetchBares()
    return true
  }

  // Devuelve si se ha quitado
  async function quitarCheckin(barId) {
    const { error } = await supabase.from('checkins').delete().eq('bar_id', barId).eq('user_id', userId)
    if (error) { console.error(error); toast('No se pudo quitar. Prueba otra vez', 'error'); return false }
    await fetchBares()
    return true
  }

  async function uploadImage(original) {
    const file = await comprimirImagen(original)
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase()
    const path = `bars/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    return subirFoto(path, file)
  }

  return { bares, loading, fallo, addBar, toggleFav, addCheckin, quitarCheckin, uploadImage, refetch: fetchBares }
}
