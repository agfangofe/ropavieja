import { useState, useRef } from 'react'
import Icono from './Icono'
import { toast, confirmar, chk } from '../lib/ui'
import { supabase } from '../lib/supabase'

function Avatar({ profile, size = 52 }) {
  const initials = profile?.display_name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase() || '?'
  return (
    <div style={{ width:size, height:size, borderRadius:'50%', background:'var(--red)', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'var(--font-display)', fontSize:size*0.3, fontWeight:800, color:'white', overflow:'hidden', flexShrink:0 }}>
      {profile?.avatar_url ? <img src={profile.avatar_url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : initials}
    </div>
  )
}

export default function HistoriasCarrusel({ grupo, grupos, onVerRespuestas, historias, userId, onAdd, uploadImage, onDelete }) {
  const [viewing, setViewing] = useState(null)
  const [viewIdx, setViewIdx] = useState(0)
  const [adding, setAdding] = useState(false)
  const [caption, setCaption] = useState('')
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)
  const [destinos, setDestinos] = useState([grupo.id]) // grupos donde saldrá
  const [saving, setSaving] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [sendingReply, setSendingReply] = useState(false)
  const fileRef = useRef()

  const byUser = {}
  historias.forEach(h => {
    if (!byUser[h.user_id]) byUser[h.user_id] = { profile: h.profiles, items: [] }
    byUser[h.user_id].items.push(h)
  })
  const groups = Object.values(byUser)

  async function submitHistoria() {
    if (!file || !destinos.length) return
    setSaving(true)
    try {
      const url = await uploadImage(file)
      await onAdd({ image_url: url, caption: caption.trim() || null, grupos: destinos })
      setAdding(false); setDestinos([grupo.id]); setCaption(''); setPreview(null); setFile(null)
      toast('Historia publicada ✓')
    } catch(e) { console.error(e); toast('No se pudo subir la historia', 'error') }
    finally { setSaving(false) }
  }

  async function deleteHistoria(historia) {
    if (!(await confirmar('¿Eliminar esta historia?'))) return
    try { await chk(supabase.from('historias').delete().eq('id', historia.id)) } catch { toast('No se pudo eliminar', 'error'); return }
    setViewing(null)
    if (onDelete) onDelete()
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

  const currentHistoria = viewing?.items?.[viewIdx]

  return (
    <>
      <div style={{ display:'flex', gap:10, padding:'12px 14px', overflowX:'auto', borderBottom:'1px solid var(--border)', background:'var(--paper)' }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4, flexShrink:0, cursor:'pointer' }} onClick={() => setAdding(true)}>
          <div style={{ width:52, height:52, borderRadius:'50%', border:'2px dashed var(--gray-200)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:24, color:'var(--gray-400)' }}>+</div>
          <span style={{ fontSize:12, color:'var(--gray-400)', whiteSpace:'nowrap' }}>Tu historia</span>
        </div>
        {groups.map((g, i) => (
          <div key={i} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4, flexShrink:0, cursor:'pointer' }} onClick={() => { setViewing(g); setViewIdx(0) }}>
            <div style={{ padding:2, borderRadius:'50%', background:'linear-gradient(135deg, var(--red), var(--amber))' }}>
              <div style={{ padding:2, borderRadius:'50%', background:'var(--paper)' }}>
                <Avatar profile={g.profile} size={48} />
              </div>
            </div>
            <span style={{ fontSize:12, color:'var(--ink)', whiteSpace:'nowrap', maxWidth:60, overflow:'hidden', textOverflow:'ellipsis' }}>
              {g.profile?.display_name?.split(' ')[0]}
            </span>
          </div>
        ))}
      </div>

      {viewing && currentHistoria && (
        <div style={{ position:'fixed', inset:0, background:'black', zIndex:400, display:'flex', flexDirection:'column' }}>
          <div style={{ display:'flex', gap:3, padding:'12px 12px 0' }}>
            {viewing.items.map((_, i) => (
              <div key={i} style={{ flex:1, height:3, borderRadius:2, background: i <= viewIdx ? 'white' : 'rgba(255,255,255,0.35)' }} />
            ))}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px' }}>
            <Avatar profile={viewing.profile} size={32} />
            <div>
              <div style={{ color:'white', fontSize:13, fontWeight:700 }}>{viewing.profile?.display_name}</div>
              <div style={{ color:'rgba(255,255,255,0.6)', fontSize:12 }}>{currentHistoria.bares?.name || ''}</div>
            </div>
            <div style={{ marginLeft:'auto', display:'flex', gap:10, alignItems:'center' }}>
              {currentHistoria.user_id === userId && (
                <button onClick={() => deleteHistoria(currentHistoria)} style={{ background:'rgba(255,255,255,0.2)', border:'none', color:'white', borderRadius:8, padding:'4px 10px', fontSize:12, cursor:'pointer', fontWeight:600 }}><Icono n="papelera" solo/></button>
              )}
              <button aria-label="Cerrar" onClick={() => setViewing(null)} style={{ background:'none', border:'none', color:'white', fontSize:24, cursor:'pointer', padding:0 }}><Icono n="cerrar" size={16} solo/></button>
            </div>
          </div>

          <div style={{ flex:1, position:'relative', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <img src={currentHistoria.image_url} alt="" style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain' }} />
            <div style={{ position:'absolute', left:0, top:0, width:'40%', height:'100%' }} onClick={() => setViewIdx(i => Math.max(0, i-1))} />
            <div style={{ position:'absolute', right:0, top:0, width:'40%', height:'100%' }} onClick={() => setViewIdx(i => Math.min(viewing.items.length-1, i+1))} />
          </div>

          {currentHistoria.caption && (
            <div style={{ padding:'8px 16px', color:'white', fontSize:14, background:'rgba(0,0,0,0.5)', textAlign:'center' }}>
              {currentHistoria.caption}
            </div>
          )}

          {currentHistoria.user_id === userId ? (
            <div style={{ padding:'10px 14px 24px', textAlign:'center' }}>
              <button onClick={() => { setViewing(null); onVerRespuestas(currentHistoria.id) }} style={{ width:'100%', background:'rgba(255,255,255,0.15)', border:'1px solid rgba(255,255,255,0.3)', borderRadius:20, padding:'11px 14px', color:'white', fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'var(--font-body)' }}>Ver respuestas</button>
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

      {adding && (
        <div className="overlay" onClick={e => e.target===e.currentTarget && setAdding(false)}>
          <div className="sheet">
            <div className="sheet-handle" />
            <div className="sheet-title">Nueva historia</div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={e => { const f=e.target.files[0]; if(!f) return; setFile(f); setPreview(URL.createObjectURL(f)) }} />
            <div onClick={() => fileRef.current.click()} style={{ width:'100%', height:200, border:'1.5px dashed var(--gray-200)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', overflow:'hidden', marginBottom:12 }}>
              {preview ? <img src={preview} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <div style={{ textAlign:'center', color:'var(--gray-400)' }}><div style={{ fontSize:36 }}><Icono n="camara" size={36} solo/></div><div style={{ fontSize:13, marginTop:6 }}>Toca para añadir foto</div></div>}
            </div>
            <input className="form-input" placeholder="¿Qué está pasando? (opcional)" value={caption} onChange={e => setCaption(e.target.value)} style={{ marginBottom:12 }} />
            {grupos.length > 1 && (
              <div role="group" aria-label="Grupos donde sale" style={{ marginBottom:14 }}>
                <div style={{ fontSize:13, fontWeight:600, color:'var(--ink)', marginBottom:8 }}>¿En qué grupos sale?</div>
                <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {grupos.map(g => {
                    const on = destinos.includes(g.id)
                    return <button key={g.id} aria-pressed={on} disabled={saving} onClick={() => setDestinos(d => on ? d.filter(x => x !== g.id) : [...d, g.id])} style={{ maxWidth:'100%', overflowWrap:'break-word', minHeight:40, padding:'8px 14px', borderRadius:20, border:`1.5px solid ${on ? 'var(--ink)' : 'var(--border-strong)'}`, background: on ? 'var(--ink)' : 'var(--paper)', color: on ? 'var(--paper)' : 'var(--ink)', fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'var(--font-body)' }}>{on ? '✓ ' : ''}{g.nombre}</button>
                  })}
                </div>
                {!destinos.length && <div style={{ fontSize:13, color:'var(--red-dark)', marginTop:8 }}>Elige al menos un grupo</div>}
              </div>
            )}
            <button className="primary-btn" onClick={submitHistoria} disabled={!file||saving||!destinos.length}>{saving?'Publicando...':'Publicar historia'}</button>
            <button className="cancel-lnk" onClick={() => setAdding(false)}>Cancelar</button>
          </div>
        </div>
      )}
    </>
  )
}
