// Envía una notificación push por cada fila nueva de `notificaciones`.
// La llama un trigger de la base de datos con { id }. Sin JWT: la función solo
// envía notificaciones recientes y todavía no enviadas, así que repetir la
// llamada no sirve para mandar spam.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const APP_URL = 'https://barrioropavieja.vercel.app'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

let vapidListo = false
async function prepararVapid() {
  if (vapidListo) return
  const { data, error } = await supabase.rpc('get_push_config')
  if (error || !data?.public || !data?.private) throw new Error('Sin claves VAPID')
  webpush.setVapidDetails('mailto:avisos@barrioropavieja.vercel.app', data.public, data.private)
  vapidListo = true
}

// "viernes, 22 ene, 21:00" en hora de Madrid
function cuando(fecha: string) {
  return new Date(fecha).toLocaleString('es-ES', {
    timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

function texto(n: any) {
  const quien = n.from_user?.display_name?.split(' ')[0] || 'Alguien'
  const bar = n.bares?.name?.trim() || 'un bar'
  const dePost = n.bares?.name ? ' de ' + bar : ''
  switch (n.type) {
    case 'new_user': return { title: '👋 Usuario nuevo en Barrio', body: `${n.from_user?.display_name || 'Alguien'} se ha registrado` }
    case 'new_bar': return { title: '🍺 Bar nuevo', body: `${quien} ha añadido ${bar}` }
    case 'new_photo': return { title: '📸 Foto nueva', body: `${quien} ha subido fotos${n.bares?.name ? ' en ' + bar : ''}` }
    case 'new_opinion': return { title: '⭐ Nueva opinión', body: `${quien} ha opinado sobre ${bar}` }
    case 'quiero_ir': return { title: '🔖 ¡Coincidís!', body: `${quien} también quiere ir a ${bar}` }
    case 'mention':
      if (!n.bares?.name) return { title: '💬 Nueva respuesta', body: `${quien} ha respondido a tu historia` }
      // Con comentario enlazado es una mención con @; sin él, un comentario en tu reseña
      return n.comentario_id
        ? { title: '💬 Te han mencionado', body: `${quien} te ha mencionado en ${bar}` }
        : { title: '💬 Nuevo comentario', body: `${quien} ha comentado tu opinión sobre ${bar}` }
    case 'historia_reply': {
      const r = n.historia_respuestas
      return { title: '💬 Respuesta a tu historia', body: `${quien}: ${(r?.text || r?.emoji || 'ha respondido').slice(0, 140)}` }
    }
    case 'quedada': return { title: '📅 Nueva quedada', body: `${quien} propone quedar${n.bares?.name ? ' en ' + bar : ''}${n.quedadas ? ': ' + cuando(n.quedadas.scheduled_at) : ''}` }
    case 'quedada_cancel': return { title: '❌ Quedada cancelada', body: `${n.from_user ? quien + ' ha cancelado' : 'Se ha cancelado'} ${n.texto || 'una quedada'}` }
    case 'quedada_cambio': return { title: '🔁 Cambio de planes', body: `${quien} ha cambiado ${n.quedadas ? `«${n.quedadas.title}»: ${cuando(n.quedadas.scheduled_at)}` : 'una quedada'}${n.bares?.name ? ' en ' + bar : ''}` }
    case 'quedada_join': return { title: '🙌 Se apuntan a tu quedada', body: `${quien} se apunta a ${n.quedadas?.title || 'tu quedada'}` }
    case 'post_comment': return { title: '💬 Nuevo comentario', body: `${quien} ha comentado tu foto${dePost}` }
    case 'post_reply': return { title: '💬 Sigue la conversación', body: `${quien} también ha comentado en una foto${dePost}` }
    case 'post_tag': return { title: '👥 Te han etiquetado', body: `${quien} te ha etiquetado en una foto${dePost}` }
    case 'problema': return { title: '🛠️ Algo no va bien en Barrio', body: `${quien}: ${(n.problemas?.texto || 'ha avisado de un problema').slice(0, 140)}` }
    default: return null
  }
}

const CAMPOS = 'type, user_id, bar_id, post_id, comentario_id, texto, from_user:profiles!notificaciones_from_user_id_fkey(display_name), bares(name)'

async function leer(id: string): Promise<any> {
  const { data, error } = await supabase.from('notificaciones')
    .select(CAMPOS + ', quedada_id, quedadas(title, scheduled_at), problemas(texto), historia_respuestas(text, emoji)').eq('id', id).single()
  if (!error) return data
  console.error('leer', error.message)
  // Base de datos sin las últimas migraciones: se envía el aviso sin esos datos
  const { data: basico } = await supabase.from('notificaciones').select(CAMPOS).eq('id', id).single()
  return basico
}

Deno.serve(async (req) => {
  try {
    const { id } = await req.json()
    if (!id) return new Response('falta id', { status: 400 })

    // Marca como enviada solo si es reciente y no se había enviado (evita repeticiones)
    const hace5min = new Date(Date.now() - 5 * 60 * 1000).toISOString()
    const { data: marcada } = await supabase
      .from('notificaciones')
      .update({ pushed_at: new Date().toISOString() })
      .eq('id', id).is('pushed_at', null).gte('created_at', hace5min)
      .select('id')
      .maybeSingle()
    if (!marcada) return new Response('nada que enviar')

    const n = await leer(id)
    const msg = n && texto(n)
    if (!msg) return new Response('tipo sin aviso')

    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', n.user_id)
    if (!subs?.length) return new Response('sin dispositivos')

    await prepararVapid()
    // Comentarios a tu post, gente que se apunta y cancelaciones: un aviso cada uno. Etiquetas y respuestas:
    // uno por post, el nuevo sustituye al anterior. Quedadas: uno por quedada. El resto, por bar.
    const unoACadaUno = ['post_comment', 'quedada_join', 'quedada_cancel'].includes(n.type)
    const tag = unoACadaUno ? `${n.type}-${id}` : `${n.type}-${n.quedada_id || n.post_id || n.bar_id || id}`
    // La app abre lo que anuncia el aviso (sw.js y useAvisoTocado.js)
    const payload = JSON.stringify({ ...msg, url: `${APP_URL}/?aviso=${id}`, aviso: id, tag })
    let enviados = 0
    for (const s of subs) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 60 * 60 * 24 })
        enviados++
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', s.id)
        } else {
          console.error('push error', e?.statusCode, e?.body)
        }
      }
    }
    return new Response(JSON.stringify({ enviados }), { headers: { 'Content-Type': 'application/json' } })
  } catch (e) {
    console.error(e)
    return new Response('error', { status: 500 })
  }
})
