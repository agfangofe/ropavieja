import { cuando } from '../lib/fecha'
import Icono from './Icono'

const ICONS = { new_user:'saludo', historia_reply:'chat', problema:'ayuda', quedada_join:'amigos', quedada_cancel:'calendario', new_bar:'cerveza', new_opinion:'estrella', mention:'chat', like:'corazon', quedada:'calendario', new_photo:'camara', post_comment:'chat', post_like:'corazon', post_tag:'amigos', post_reply:'chat' }
const TEXTS = {
  new_user: (n) => `${n.texto || 'Alguien'} se ha registrado en Barrio`,
  problema: (n) => `${n.problemas?.nombre || 'Alguien'} avisa de un problema: ${(n.problemas?.texto || '').slice(0, 90)}`,
  new_bar: (n) => `${n.from_user?.display_name} añadió ${n.bares?.name}`,
  new_opinion: (n) => `${n.from_user?.display_name} opinó sobre ${n.bares?.name}`,
  mention: (n) => n.bares?.name ? `${n.from_user?.display_name} te mencionó en ${n.bares.name}` : `${n.from_user?.display_name} respondió a tu historia`,
  historia_reply: (n) => `${n.from_user?.display_name} respondió a tu historia: ${(n.historia_respuestas?.text || n.historia_respuestas?.emoji || '').slice(0, 90)}`,
  like: (n) => `${n.from_user?.display_name} le dio like a tu reseña`,
  new_photo: (n) => `${n.from_user?.display_name} añadió fotos a ${n.bares?.name}`,
  post_comment: (n) => `${n.from_user?.display_name} comentó tu post${n.bares?.name ? ' de ' + n.bares.name : ''}`,
  post_tag: (n) => `${n.from_user?.display_name} te etiquetó en un post${n.bares?.name ? ' de ' + n.bares.name : ''}`,
  post_reply: (n) => `${n.from_user?.display_name} también comentó en un post${n.bares?.name ? ' de ' + n.bares.name : ''}`,
  post_like: (n) => `A ${n.from_user?.display_name} le gusta tu post${n.bares?.name ? ' de ' + n.bares.name : ''}`,
  quedada: (n) => `${n.from_user?.display_name} propone quedar${n.bares?.name ? ' en ' + n.bares.name : ''}${n.quedadas ? ', ' + cuando(n.quedadas.scheduled_at) : ''}`,
  quedada_cancel: (n) => `${n.from_user_id ? `${n.from_user?.display_name} ha cancelado` : 'Se ha cancelado'} ${n.texto || 'una quedada'}`,
  quedada_join: (n) => `${n.from_user?.display_name} se apunta a ${n.quedadas?.title || 'tu quedada'}`,
}

function timeAgo(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'ahora'
  if (s < 3600) return `hace ${Math.floor(s/60)}min`
  if (s < 86400) return `hace ${Math.floor(s/3600)}h`
  return `hace ${Math.floor(s/86400)}d`
}

export default function NotifPanel({ notifs, onClose, onMarkRead, onBarClick, onPostClick, onQuedadaClick, onProblemaClick, onRespuestaClick, onAjustes, bares }) {
  function handleClick(n) {
    if (n.type === 'problema') { onMarkRead(); onProblemaClick(); return }
    if (n.historia_respuestas) { onMarkRead(); onRespuestaClick(n.historia_respuestas.historia_id); return }
    if (n.quedada_id || n.type === 'quedada' || n.type === 'quedada_cancel') {
      onMarkRead()
      onQuedadaClick(n.quedada_id)
      return
    }
    if (n.post_id && onPostClick) {
      onMarkRead()
      onPostClick(n.post_id)
      return
    }
    if (n.bar_id && onBarClick && bares) {
      const bar = bares.find(b => b.id === n.bar_id)
      if (bar) {
        onMarkRead()
        onBarClick(bar, n.type === 'new_photo' ? 'galeria' : 'info')
        return
      }
    }
    onClose()
  }

  return (
    <div style={{ position:'fixed', inset:0, zIndex:300, display:'flex', flexDirection:'column', justifyContent:'flex-start' }}>
      <div style={{ position:'absolute', inset:0, background:'rgba(26,25,22,0.4)' }} onClick={onClose} />
      <div style={{ position:'relative', background:'var(--paper)', maxWidth:480, width:'100%', margin:'56px auto 0', borderRadius:'0 0 16px 16px', maxHeight:'70vh', overflow:'hidden', display:'flex', flexDirection:'column', boxShadow:'0 8px 24px rgba(0,0,0,0.2)' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 16px', borderBottom:'1px solid var(--border)' }}>
          <span style={{ fontFamily:'var(--font-display)', fontWeight:700, fontSize:16, color:'var(--ink)' }}>Notificaciones</span>
          <button onClick={onMarkRead} style={{ fontSize:12, color:'var(--gray-400)', background:'none', border:'none', cursor:'pointer' }}>Marcar todas leídas</button>
        </div>
        <div style={{ overflowY:'auto', flex:1 }}>
          {notifs.length === 0 && (
            <div style={{ padding:32, textAlign:'center', color:'var(--gray-400)', fontSize:13 }}>Sin notificaciones</div>
          )}
          {notifs.map(n => (
            <div key={n.id} onClick={() => handleClick(n)} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 16px', borderBottom:'1px solid var(--border)', background: n.read ? 'transparent' : 'var(--amber-light)', cursor: n.bar_id || n.post_id || n.quedada_id || n.problema_id || n.respuesta_id ? 'pointer' : 'default' }}>
              <div style={{ width:36, height:36, borderRadius:'50%', background:'var(--red)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0 }}>
                <Icono n={ICONS[n.type] || 'campana'} size={18} solo style={{ color: 'white' }} />
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, color:'var(--ink)', lineHeight:1.4 }}>{TEXTS[n.type]?.(n) || 'Nueva actividad'}</div>
                <div style={{ fontSize:12, color:'var(--gray-400)', marginTop:2 }}>{timeAgo(n.created_at)}</div>
              </div>
              {!n.read && <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--red)', flexShrink:0 }} />}
            </div>
          ))}
        </div>
        <button onClick={onAjustes} style={{ display:'block', width:'100%', minHeight:46, flexShrink:0, background:'var(--gray-50)', border:'none', borderTop:'1px solid var(--border)', color:'var(--gray-600)', fontFamily:'var(--font-body)', fontSize:13, fontWeight:600, cursor:'pointer' }}><Icono n="ajustes" />Elegir qué avisos llegan al móvil</button>
      </div>
    </div>
  )
}
