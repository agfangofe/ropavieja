import Foto from './Foto'
import { useEffect, useState } from 'react'
import Icono from './Icono'
import { toast, confirmar, chk } from '../lib/ui'
import { supabase } from '../lib/supabase'
import { hace } from '../lib/fecha'
import { anotarVista, leerVistas } from '../lib/vistas'

function Avatar({ profile, size = 52 }) {
  const initials = profile?.display_name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase() || '?'
  return (
    <div style={{ width:size, height:size, borderRadius:'50%', background:'var(--red)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'var(--font-display)', fontSize:size*0.3, fontWeight:800, color:'white', overflow:'hidden', flexShrink:0 }}>
      {profile?.avatar_url ? <Foto src={profile.avatar_url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : initials}
    </div>
  )
}

const ANILLO = { nuevo: 'linear-gradient(135deg, var(--red), var(--amber))', visto: 'var(--gray-200)', ninguno: 'transparent' }

// Una cara de la fila de arriba. anillo: 'nuevo' | 'visto' | 'ninguno'
function Cara({ perfil, nombre, etiqueta, anillo, onClick, children }) {
  return (
    <div style={{ position:'relative', flexShrink:0, width:66 }}>
      <button type="button" aria-label={etiqueta} onClick={onClick} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:5, width:'100%', padding:0, background:'none', border:'none', cursor:'pointer', fontFamily:'var(--font-body)' }}>
        <span style={{ padding:2.5, borderRadius:'50%', background:ANILLO[anillo] }}>
          <span style={{ display:'block', padding:2.5, borderRadius:'50%', background:'var(--paper)' }}><Avatar profile={perfil} size={52} /></span>
        </span>
        <span style={{ fontSize:12, color: anillo === 'nuevo' ? 'var(--ink)' : 'var(--gray-600)', fontWeight: anillo === 'nuevo' ? 600 : 400, maxWidth:'100%', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{nombre}</span>
      </button>
      {children}
    </div>
  )
}

// El grupo entero en una fila: primero quien tiene historias y detrás los demás.
// vista: qué historia se está viendo, { uid, i, cola }, o null. Vive en App.jsx para que el botón «atrás» la cierre
export default function HistoriasCarrusel({ grupo, grupos, perfil, historias, userId, vista, onVista, onNueva, onInvitar, onPerfil, onVerRespuestas, onDelete }) {
  const [replyText, setReplyText] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const [vistas, setVistas] = useState(leerVistas)

  // Las de cada persona, de la más antigua a la más nueva
  const porPersona = new Map()
  ;[...historias].sort((a, b) => a.created_at.localeCompare(b.created_at)).forEach(h => {
    if (!porPersona.has(h.user_id)) porPersona.set(h.user_id, { uid: h.user_id, profile: h.profiles, items: [] })
    porPersona.get(h.user_id).items.push(h)
  })
  const mias = porPersona.get(userId)
  const nuevas = p => p.items.some(h => !vistas.has(h.id))
  const amigos = [...porPersona.values()].filter(p => p.uid !== userId)
    .sort((a, b) => nuevas(b) - nuevas(a) || b.items.at(-1).created_at.localeCompare(a.items.at(-1).created_at))
  const sinHistorias = grupo.miembros.filter(m => m.id !== userId && !porPersona.has(m.id))

  const viewing = vista && porPersona.get(vista.uid)
  const viewIdx = vista?.i ?? 0
  const currentHistoria = viewing?.items[viewIdx]

  // Por la primera sin ver. «cola»: a quién se pasa después; se fija al abrir, porque la fila se reordena según se ven
  const abrir = p => onVista({ uid: p.uid, i: Math.max(0, p.items.findIndex(h => !vistas.has(h.id))), cola: amigos.map(a => a.uid) })
  function pasar(paso) {
    if (viewing.items[viewIdx + paso]) { onVista({ ...vista, i: viewIdx + paso }); return }
    const n = vista.cola.indexOf(vista.uid)
    const otra = n >= 0 ? porPersona.get(vista.cola[n + paso]) : null // al acabar las de alguien se pasa a la siguiente persona
    if (otra) onVista({ ...vista, uid: otra.uid, i: paso > 0 ? 0 : otra.items.length - 1 })
    else if (paso > 0) onVista(null)
  }

  const verId = currentHistoria?.id
  useEffect(() => {
    if (!verId) return
    anotarVista(verId)
    setVistas(leerVistas())
  }, [verId])
  // Si la que se veía se ha borrado o ha caducado, se cierra
  useEffect(() => { if (vista && !verId) onVista(null) }, [vista, verId, onVista])

  async function deleteHistoria(historia) {
    if (!(await confirmar('¿Eliminar esta historia?'))) return
    try { await chk(supabase.from('historias').delete().eq('id', historia.id)) } catch { toast('No se pudo eliminar', 'error'); return }
    onVista(null)
    onDelete()
  }

  async function sendReply(emoji) {
    const historia = viewing?.items?.[viewIdx]
    if (!historia || sendingReply) return
    setSendingReply(true)
    try {
      // El aviso a quien la subió lo crea la base de datos
      await chk(supabase.from('historia_respuestas').insert({
        historia_id: historia.id,
        user_id: userId,
        text: emoji ? null : replyText.trim(),
        emoji: emoji || null,
      }))
      if (!emoji) setReplyText('')
      toast(`Enviado ✓ Solo lo verá ${viewing.profile?.display_name?.split(' ')[0] || 'quien la subió'}`)
    } catch(e) { console.error(e); toast('No se pudo enviar', 'error') }
    finally { setSendingReply(false) }
  }

  return (
    <>
      <div className="caras" aria-label={`Gente de ${grupo.nombre}`} role="group">
        <Cara perfil={perfil} nombre="Tú" etiqueta={mias ? 'Ver tu historia' : 'Subir una historia'} anillo={mias ? (nuevas(mias) ? 'nuevo' : 'visto') : 'ninguno'} onClick={() => mias ? abrir(mias) : onNueva()}>
          <button type="button" aria-label="Subir una historia" onClick={onNueva} style={{ position:'absolute', top:38, right:3, width:24, height:24, borderRadius:'50%', background:'var(--red)', border:'2.5px solid var(--paper)', color:'white', fontSize:15, fontWeight:700, lineHeight:1, padding:0, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>+</button>
        </Cara>
        {amigos.map(p => <Cara key={p.uid} perfil={p.profile} nombre={p.profile?.display_name?.split(' ')[0]} etiqueta={`Ver la historia de ${p.profile?.display_name}`} anillo={nuevas(p) ? 'nuevo' : 'visto'} onClick={() => abrir(p)} />)}
        {sinHistorias.map(m => <Cara key={m.id} perfil={m} nombre={m.display_name?.split(' ')[0]} etiqueta={`Perfil de ${m.display_name}`} anillo="ninguno" onClick={() => onPerfil(m.id)} />)}
        <button type="button" onClick={onInvitar} style={{ flexShrink:0, width:66, display:'flex', flexDirection:'column', alignItems:'center', gap:5, padding:0, background:'none', border:'none', cursor:'pointer', fontFamily:'var(--font-body)' }}>
          <span style={{ width:52, height:52, margin:5, borderRadius:'50%', border:'1.5px dashed var(--border-strong)', color:'var(--gray-600)', display:'flex', alignItems:'center', justifyContent:'center' }}><Icono n="amigos" size={20} solo /></span>
          <span style={{ fontSize:12, color:'var(--gray-600)' }}>Invitar</span>
        </button>
      </div>

      {viewing && currentHistoria && (
        <div style={{ position:'fixed', inset:0, background:'black', zIndex:400, display:'flex', flexDirection:'column' }}>
          <div style={{ display:'flex', gap:3, padding:'max(12px, env(safe-area-inset-top)) 12px 0' }}>
            {viewing.items.map((_, i) => (
              <div key={i} style={{ flex:1, height:3, borderRadius:2, background: i <= viewIdx ? 'white' : 'rgba(255,255,255,0.35)' }} />
            ))}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px' }}>
            <Avatar profile={viewing.profile} size={32} />
            <div>
              <div style={{ color:'white', fontSize:13, fontWeight:700 }}>{viewing.profile?.display_name}</div>
              <div style={{ color:'rgba(255,255,255,0.7)', fontSize:12 }}>{[hace(currentHistoria.created_at), currentHistoria.bares?.name?.trim()].filter(Boolean).join(' · ')}</div>
            </div>
            <div style={{ marginLeft:'auto', display:'flex', gap:10, alignItems:'center' }}>
              {currentHistoria.user_id === userId && (
                <button onClick={() => deleteHistoria(currentHistoria)} style={{ background:'rgba(255,255,255,0.2)', border:'none', color:'white', borderRadius:8, padding:'4px 10px', fontSize:12, cursor:'pointer', fontWeight:600 }}><Icono n="papelera" solo/></button>
              )}
              <button aria-label="Cerrar" onClick={() => onVista(null)} style={{ background:'none', border:'none', color:'white', fontSize:24, cursor:'pointer', padding:0 }}><Icono n="cerrar" size={16} solo/></button>
            </div>
          </div>

          <div style={{ flex:1, minHeight:0, position:'relative', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Foto src={currentHistoria.image_url} alt="" style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain' }} />
            <div style={{ position:'absolute', left:0, top:0, width:'40%', height:'100%' }} onClick={() => pasar(-1)} />
            <div style={{ position:'absolute', right:0, top:0, width:'40%', height:'100%' }} onClick={() => pasar(1)} />
          </div>

          {currentHistoria.caption && (
            <div style={{ padding:'8px 16px', color:'white', fontSize:14, background:'rgba(0,0,0,0.5)', textAlign:'center' }}>
              {currentHistoria.caption}
            </div>
          )}

          {currentHistoria.user_id === userId ? (
            <div style={{ padding:'10px 14px 24px', textAlign:'center' }}>
              <button onClick={() => { onVista(null); onVerRespuestas(currentHistoria.id) }} style={{ width:'100%', background:'rgba(255,255,255,0.15)', border:'1px solid rgba(255,255,255,0.3)', borderRadius:20, padding:'11px 14px', color:'white', fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'var(--font-body)' }}>Ver respuestas</button>
              {grupos.length > 1 && <div style={{ color:'rgba(255,255,255,0.75)', fontSize:12, marginTop:8 }}>Sale en {grupos.filter(g => currentHistoria.grupos.includes(g.id)).map(g => g.nombre).join(', ')}</div>}
            </div>
          ) : <>
          <div style={{ display:'flex', gap:8, padding:'8px 16px', justifyContent:'center' }}>
            {['❤️','🔥','😂','👏','🍺'].map(e => (
              <button key={e} aria-label={`Responder ${e}`} disabled={sendingReply} onClick={() => sendReply(e)} style={{ background:'rgba(255,255,255,0.15)', border:'none', borderRadius:20, padding:'6px 10px', fontSize:20, cursor:'pointer' }}>{e}</button>
            ))}
          </div>

          <div style={{ display:'flex', gap:8, padding:'8px 14px 20px', background:'rgba(0,0,0,0.4)' }}>
            <input
              value={replyText}
              maxLength={500}
              onChange={e => setReplyText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && replyText.trim() && sendReply(null)}
              placeholder="Responder en privado…"
              aria-label={`Responder en privado a ${viewing.profile?.display_name?.split(' ')[0]}`}
              style={{ flex:1, background:'rgba(255,255,255,0.15)', border:'1px solid rgba(255,255,255,0.3)', borderRadius:20, padding:'8px 14px', color:'white', fontSize:16, outline:'none', minWidth:0 }}
            />
            {replyText.trim() && (
              <button onClick={() => sendReply(null)} disabled={sendingReply} style={{ background:'var(--red)', border:'none', borderRadius:20, padding:'8px 14px', color:'white', fontSize:12, fontWeight:700, cursor:'pointer' }}>
                Enviar
              </button>
            )}
          </div>
          </>}
        </div>
      )}
    </>
  )
}
