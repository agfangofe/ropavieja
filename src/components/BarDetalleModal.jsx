import Foto from './Foto'
import { useState, useRef, useEffect, lazy, Suspense } from 'react'
import { cargar } from '../lib/carga'
import Icono from './Icono'
import { toast, confirmar, chk } from '../lib/ui'
import { supabase } from '../lib/supabase'
import { limpiarFotos } from '../lib/fotos'
import { guardarOpinion } from '../lib/opinion'
import GaleriaBar from './GaleriaBar'
import Estrellas from './Estrellas'
import { useGrupo } from '../hooks/useGrupos'
import IconoFavorito from './IconoFavorito'
import { favoritoDe } from '../lib/favoritos'
import CamposPrecio from './CamposPrecio'
import { preciosDe } from '../lib/precio'
import { comentarResena, comoMencion } from '../lib/comentarios'
import { salirDe, soltarBorrador, useBorrador } from '../lib/borrador'

const MiniMapa = lazy(() => cargar(() => import('./MiniMapa')))

// onRefresh: recarga los datos y deja la ficha abierta con lo nuevo; onBorrado: el bar ya no existe
// soloOpinion: se ha abierto para editar la opinión desde el feed; al guardar, borrar o cancelar se cierra
export default function BarDetalleModal({ bar, userId, onClose, onRefresh, onBorrado, onOpenProfile, vivo, onToggleFav, onSubirFotos, onVerFotos, tabInicial = 'info', soloOpinion = false }) {
  const grupo = useGrupo()
  const [tab, setTab] = useState(tabInicial)
  const [editing, setEditing] = useState(false)
  const [sitio, setSitio] = useState(bar.lat != null ? { lat: bar.lat, lng: bar.lng } : null)
  const fichaGuardada = { name: bar.name||'', precio_cana: bar.precio_cana||'', precio_doble: bar.precio_doble||'', precio_tercio: bar.precio_tercio||'', precio_vermut: bar.precio_vermut||'' }
  const [editForm, setEditForm] = useState(fichaGuardada)
  const myResena = bar.resenas?.find(r => r.user_id === userId)
  const [opinionForm, setOpinionForm] = useState({ review_text: myResena?.review_text||'', nota_personal: bar.miNota||'' })
  const [stars, setStars] = useState(myResena?.score ? Math.round(myResena.score) : 0)
  const [tapaStars, setTapaStars] = useState(myResena?.tapa_score ? Math.round(myResena.tapa_score) : 0)
  const [saving, setSaving] = useState(false)
  const [savingOpinion, setSavingOpinion] = useState(false)
  const esFav = !!vivo.isFav
  const favDe = favoritoDe(vivo, userId)
  const [comentario, setComentario] = useState('')
  const [showMentions, setShowMentions] = useState(false)
  const [fotos, setFotos] = useState([])
  const [resenaElegida, setResenaElegida] = useState(null) // la que se está comentando; si no se elige, la primera que no es mía
  const [enviando, setEnviando] = useState(false)
  const comentarioRef = useRef()

  // La opinión tal y como está guardada, para saber si se ha cambiado algo
  const opinion = { texto: opinionForm.review_text, nota: opinionForm.nota_personal, stars, tapaStars }
  const [opinionGuardada, setOpinionGuardada] = useState(opinion)
  const cambiaron = (a, b) => Object.keys(a).some(k => a[k] !== b[k])
  const sitioCambiado = sitio?.lat !== (bar.lat ?? undefined) || sitio?.lng !== (bar.lng ?? undefined)
  useBorrador('ficha', cambiaron(opinion, opinionGuardada) || (editing && (cambiaron(editForm, fichaGuardada) || sitioCambiado)) || !!comentario.trim())

  const salirDeOpinion = () => { if (soloOpinion) { soltarBorrador('ficha'); onClose() } else setTab('info') }
  function cancelarOpinion() {
    if (soloOpinion) { onClose(); return } // ya pregunta al cerrar
    const deshacer = () => {
      const { texto, nota, stars, tapaStars } = opinionGuardada
      setOpinionForm({ review_text: texto, nota_personal: nota }); setStars(stars); setTapaStars(tapaStars); setTab('info')
    }
    if (cambiaron(opinion, opinionGuardada)) salirDe('ficha', deshacer); else setTab('info')
  }

  useEffect(() => { fetchFotos() }, [])

  async function fetchFotos() {
    const { data } = await supabase.from('bar_fotos').select('*, profiles!bar_fotos_user_id_fkey(display_name), posts!bar_fotos_post_id_fkey(grupo_id)').eq('bar_id', bar.id).eq('es_portada', false).order('created_at', { ascending: false })
    // Las fotos de un post son de su grupo; las sueltas, de quien las subió
    if (data) setFotos(data.filter(f => f.post_id ? f.posts?.grupo_id === grupo.id : grupo.ids.includes(f.user_id)))
  }

  async function saveBarEdit() {
    if (!editForm.name.trim()) { toast('Pon un nombre', 'error'); return }
    setSaving(true)
    try {
      const { data: hechos } = await chk(supabase.from('bares').update({ name: editForm.name.trim(), precio_cana: editForm.precio_cana||null, precio_doble: editForm.precio_doble||null, precio_tercio: editForm.precio_tercio||null, precio_vermut: editForm.precio_vermut||null, lat: sitio?.lat ?? null, lng: sitio?.lng ?? null }).eq('id', bar.id).select('id'))
      if (!hechos?.length) { toast('No se puede cambiar: es de otro grupo', 'error'); return }
      toast('Bar actualizado ✓')
      onRefresh(); setEditing(false)
    } catch(e) { console.error(e); toast('No se pudo guardar el bar', 'error') }
    finally { setSaving(false) }
  }

  // Un bar que ya ha usado alguien más no se borra: se llevaría sus opiniones y sus fotos. La base de datos lo comprueba también
  const deOtros = [...(vivo.resenas||[]), ...(vivo.resenas||[]).flatMap(r => r.comentarios||[]), ...(vivo.favoritos||[]), ...(vivo.checkins||[]), ...(vivo.bar_fotos||[])].some(x => x.user_id !== userId)
  const NO_SE_BORRA = 'No se puede borrar: ya lo ha usado más gente'

  async function deleteBar() {
    if (deOtros) { toast(NO_SE_BORRA, 'error'); return }
    if (!(await confirmar(`¿Eliminar "${bar.name}"?`, { detalle: 'Se borrarán también tu opinión y tus fotos de este bar. No se puede deshacer.' }))) return
    try {
      const { data: borrados } = await chk(supabase.from('bares').delete().eq('id', bar.id).select('id'))
      if (!borrados?.length) { toast(NO_SE_BORRA, 'error'); return }
      limpiarFotos([bar.image_url, ...fotos.map(f => f.image_url)])
      toast('Bar eliminado')
      onBorrado()
    } catch(e) { console.error(e); toast('No se pudo eliminar el bar', 'error') }
  }

  async function saveOpinion() {
    const texto = opinionForm.review_text.trim(), nota = opinionForm.nota_personal.trim()
    const hayOpinion = !!(stars || tapaStars || texto)
    if (!hayOpinion && !nota && !bar.miNota) { toast('Pon una nota o escribe algo', 'error'); return }
    setSavingOpinion(true)
    try {
      if (hayOpinion) {
        await guardarOpinion({ bar, userId, id: myResena?.id, datos: { score: stars||null, tapa_score: tapaStars||null, review_text: texto||null } })
      }
      // Nota personal: tabla aparte, solo legible por su autor. Se puede guardar sin opinar
      if (nota) await chk(supabase.from('notas_personales').upsert({ bar_id: bar.id, user_id: userId, nota, updated_at: new Date().toISOString() }, { onConflict: 'bar_id,user_id' }))
      else if (bar.miNota) await chk(supabase.from('notas_personales').delete().eq('bar_id', bar.id).eq('user_id', userId))
      toast(!hayOpinion ? (nota ? 'Nota personal guardada ✓' : 'Nota personal borrada') : myResena ? 'Opinión actualizada ✓' : 'Opinión publicada ✓')
      setOpinionGuardada(opinion)
      onRefresh(); salirDeOpinion()
    } catch(e) { console.error(e); toast('No se pudo guardar tu opinión', 'error') }
    finally { setSavingOpinion(false) }
  }

  async function deleteOpinion() {
    if (!myResena) return
    if (!(await confirmar('¿Eliminar tu opinión?', bar.miNota ? { detalle: 'Tu nota personal se queda. Solo la ves tú.' } : undefined))) return
    try {
      await chk(supabase.from('resenas').delete().eq('id', myResena.id))
      toast('Opinión eliminada')
      setStars(0); setTapaStars(0); setOpinionForm({ review_text:'', nota_personal:opinionGuardada.nota }); setOpinionGuardada({ texto:'', nota:opinionGuardada.nota, stars:0, tapaStars:0 }); salirDeOpinion()
      onRefresh()
    } catch(e) { console.error(e); toast('No se pudo eliminar', 'error') }
  }

  const resenas = bar.resenas || []
  const comentada = resenas.find(r => r.id === resenaElegida) || resenas.find(r => r.user_id !== userId) || resenas[0]
  const deQuien = r => r.user_id === userId ? 'tu opinión' : `la opinión de ${r.profiles?.display_name?.split(' ')[0] || 'alguien'}`

  async function sendComentario() {
    if (!comentario.trim() || !comentada || enviando) return
    setEnviando(true)
    try {
      await comentarResena({ resena: { ...comentada, bar_id: bar.id }, texto: comentario, userId, miembros: grupo.miembros })
      setComentario(''); setShowMentions(false)
      onRefresh()
    } catch(e) { console.error(e); toast('No se pudo enviar el comentario', 'error') }
    finally { setEnviando(false) }
  }

  async function deleteComentario(comentarioId) {
    if (!(await confirmar('¿Eliminar este comentario?'))) return
    const { error } = await supabase.from('comentarios').delete().eq('id', comentarioId)
    if (error) toast('No se pudo eliminar', 'error')
    onRefresh()
  }

  function handleComentarioChange(e) {
    const val = e.target.value
    setComentario(val)
    const lastWord = val.split(' ').pop()
    setShowMentions(lastWord.startsWith('@') && lastWord.length > 1)
  }

  function insertMention(p) {
    const words = comentario.split(' ')
    words[words.length-1] = `@${p.display_name.replace(/\s/g,'')} `
    setComentario(words.join(' '))
    setShowMentions(false)
    comentarioRef.current?.focus()
  }

  const filteredMentions = showMentions
    ? grupo.miembros.filter(p => p.id !== userId && p.display_name && comoMencion(p.display_name).includes(comoMencion(comentario.split(' ').pop()))).slice(0,4)
    : []

  const conNota = (bar.resenas || []).filter(r => r.score != null)
  const avgScore = conNota.length ? conNota.reduce((s,r)=>s+Number(r.score),0)/conNota.length : null

  return (
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="sheet" style={{ maxHeight:'90vh' }}>
        <div className="sheet-handle" />

        {/* Foto principal: la portada del bar o, si no tiene, la última de la galería */}
        {(bar.image_url || fotos[0]?.image_url) && (
          <button type="button" data-asa onClick={()=>setTab('galeria')} aria-label="Ver fotos del bar" style={{ display:'block', width:'100%', padding:0, border:'none', background:'var(--gray-100)', borderRadius:14, overflow:'hidden', marginBottom:12, cursor:'pointer' }}>
            <Foto src={bar.image_url || fotos[0].image_url} alt={bar.name} style={{ width:'100%', height:170, objectFit:'cover', display:'block', pointerEvents:'none' }} />
          </button>
        )}

        {/* Header */}
        <div data-asa style={{ display:'flex', alignItems:'flex-start', gap:10, marginBottom:14 }}>
          <div style={{ flex:1 }}>
            {editing
              ? <input className="form-input" value={editForm.name} onChange={e=>setEditForm(p=>({...p,name:e.target.value}))} style={{ fontSize:20,fontWeight:800,fontFamily:'var(--font-display)',marginBottom:6 }} />
              : <div style={{ fontFamily:'var(--font-display)',fontSize:20,fontWeight:800,color:'var(--ink)' }}>{bar.name} {bar.isCrown?'👑':''}</div>
            }
            {avgScore!=null && <div style={{ display:'flex',alignItems:'center',gap:6,fontSize:13,color:'var(--gray-600)',fontWeight:600,marginTop:4 }}><Estrellas valor={avgScore} size={17}/> <span>{avgScore.toFixed(1).replace('.', ',')} · {conNota.length} {conNota.length===1?'opinión':'opiniones'}</span></div>}
          </div>
          <div style={{ display:'flex', gap:6 }}>
            <button onClick={()=>setEditing(p=>!p)} style={{ background:'var(--gray-100)',border:'none',borderRadius:8,padding:'5px 10px',fontSize:12,cursor:'pointer',color:'var(--gray-600)',fontWeight:600 }}>
              {editing?'Cancelar':<><Icono n="lapiz"/>Editar</>}
            </button>
            {bar.added_by===userId && !editing && (
              <button aria-label="Eliminar bar" onClick={deleteBar} style={{ background:'var(--red-light)',border:'none',borderRadius:8,padding:'5px 10px',fontSize:12,cursor:'pointer',color:'var(--red)',fontWeight:600 }}>
                <Icono n="papelera" solo/>
              </button>
            )}
          </div>
        </div>

        {!editing && (
          <div style={{ display:'flex', gap:8, marginBottom:14 }}>
            <button onClick={onSubirFotos} style={{ flex:1,height:42,border:'none',borderRadius:12,background:'var(--ink)',color:'var(--paper)',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'var(--font-display)' }}><Icono n="camara"/>Subir foto</button>
            <button aria-pressed={esFav} onClick={()=>onToggleFav(bar.id,esFav)} style={{ flex:1,height:42,border:'none',borderRadius:12,background:esFav?'var(--red-light)':'var(--gray-100)',color:esFav?'var(--red-dark)':'var(--ink)',fontSize:13,fontWeight:700,cursor:'pointer',fontFamily:'var(--font-display)',display:'flex',alignItems:'center',justifyContent:'center',gap:6 }}><IconoFavorito activo={esFav} size={16}/> Favorito</button>
          </div>
        )}
        {!editing && favDe && (
          <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:6,margin:'-4px 0 12px',fontSize:13,fontWeight:600,color:'var(--red-dark)' }}><IconoFavorito activo size={13}/>{favDe}</div>
        )}

        {editing && (
          <div style={{ marginBottom:14 }}>
            <CamposPrecio valores={editForm} onChange={(campo,v)=>setEditForm(p=>({...p,[campo]:v}))} />
            <div className="form-label" style={{ marginTop:12 }}>Dónde está</div>
            <p style={{ fontSize:12, color:'var(--gray-600)', marginBottom:6 }}>{sitio ? 'Toca el mapa o arrastra el pin para corregirlo.' : 'Toca el mapa para ponerlo.'}</p>
            <Suspense fallback={<div style={{ height:220 }} />}><MiniMapa onLocationPick={setSitio} initialCoords={sitio} /></Suspense>
            <button className="primary-btn" style={{ marginTop:12 }} onClick={saveBarEdit} disabled={saving}>{saving?'Guardando...':'Guardar cambios'}</button>
          </div>
        )}

        {/* Tabs */}
        <div style={{ display:'flex', gap:4, background:'var(--gray-100)', borderRadius:10, padding:3, marginBottom:14 }}>
          {[['info','Info'],['galeria','Fotos'],['opinion','Mi opinión'],['debate','Comentarios']].map(([id,label])=>(
            <button key={id} onClick={()=>setTab(id)} style={{ flex:1,padding:'7px 2px',border:'none',borderRadius:8,fontSize:12,fontWeight:600,cursor:'pointer',background:tab===id?'var(--paper)':'none',color:tab===id?'var(--ink)':'var(--gray-600)',boxShadow:tab===id?'0 1px 3px rgba(0,0,0,0.1)':'none',fontFamily:'var(--font-display)' }}>
              {label}
            </button>
          ))}
        </div>

        {/* INFO */}
        {tab==='info' && (
          <div>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:14 }}>
              {preciosDe(bar).map(p=><span key={p.campo} className="pill pill-beer"><Icono n={p.icono}/>{p.nombre} {p.texto}</span>)}
              {bar.lat==null && <button type="button" onClick={()=>setEditing(true)} style={{ fontSize:12,fontWeight:600,color:'var(--red-dark)',padding:'3px 10px',background:'var(--red-light)',border:'none',borderRadius:20,cursor:'pointer',fontFamily:'var(--font-body)' }}><Icono n="pin"/>Ponerlo en el mapa</button>}
              {bar.barrio && <span style={{ fontSize:12,color:'var(--gray-600)',padding:'3px 8px',background:'var(--gray-100)',borderRadius:20 }}><Icono n="pin"/>{bar.barrio}</span>}
            </div>
            <div style={{ fontFamily:'var(--font-display)',fontSize:12,fontWeight:700,color:'var(--gray-400)',textTransform:'uppercase',letterSpacing:1,marginBottom:8 }}>Opiniones del grupo</div>
            {bar.miNota && !myResena && <div style={{ fontSize:13,background:'var(--amber-light)',color:'var(--ink)',padding:'8px 12px',borderRadius:10,marginBottom:10,overflowWrap:'break-word' }}><Icono n="candado"/>{bar.miNota}</div>}
            {(!bar.resenas||bar.resenas.length===0) && <div style={{ fontSize:13,color:'var(--gray-400)',padding:'12px 0' }}>Sé el primero en dejar tu opinión</div>}
            {bar.resenas?.map(r=>(
              <div key={r.id} style={{ padding:'10px 0', borderBottom:'1px solid var(--border)' }}>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:5 }}>
                  <div role="button" tabIndex={0} aria-label={`Ver perfil de ${r.profiles?.display_name||'alguien'}`} onClick={()=>onOpenProfile?.(r.user_id)} style={{ cursor:'pointer',width:26,height:26,borderRadius:'50%',background:'var(--red)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:800,color:'white',fontFamily:'var(--font-display)',overflow:'hidden' }}>
                    {r.profiles?.avatar_url?<Foto mini src={r.profiles.avatar_url} alt="" style={{ width:'100%',height:'100%',objectFit:'cover' }}/>:r.profiles?.display_name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase()}
                  </div>
                  <span onClick={()=>onOpenProfile?.(r.user_id)} style={{ cursor:'pointer',fontFamily:'var(--font-display)',fontSize:12,fontWeight:700,color:'var(--ink)' }}>{r.profiles?.display_name||'Alguien'}</span>
                  {r.score!=null && <span style={{ marginLeft:'auto' }}><Estrellas valor={r.score} size={14}/></span>}
                </div>
                {r.tapa_score!=null && <div style={{ display:'flex',alignItems:'center',gap:6,fontSize:12,color:'var(--gray-400)',marginBottom:4 }}>Tapa <Estrellas valor={r.tapa_score} size={12}/></div>}
                {r.review_text && <div style={{ fontSize:13,color:'var(--ink)',lineHeight:1.5,marginBottom:4 }}>{r.review_text}</div>}
                {bar.miNota && r.user_id===userId && (
                  <div style={{ fontSize:12,background:'var(--amber-light)',color:'var(--amber)',padding:'3px 8px',borderRadius:8,display:'inline-block',marginTop:3 }}><Icono n="candado"/>{bar.miNota}</div>
                )}
              </div>
            ))}
            <button onClick={()=>setTab('opinion')} style={{ width:'100%',marginTop:12,background:'var(--red)',color:'white',border:'none',borderRadius:'var(--radius)',padding:12,fontFamily:'var(--font-display)',fontSize:14,fontWeight:700,cursor:'pointer' }}>
              {myResena?<><Icono n="lapiz"/>Editar mi opinión</>:<><Icono n="estrella"/>Añadir mi opinión</>}
            </button>
          </div>
        )}

        {/* GALERIA */}
        {tab==='galeria' && (
          <GaleriaBar portada={bar.image_url} fotos={fotos} userId={userId} onSubir={onSubirFotos} onVer={onVerFotos} onRefresh={fetchFotos} />
        )}

        {/* OPINION */}
        {tab==='opinion' && (
          <div>
            <div className="form-group">
              <label className="form-label">Tu nota</label>
              <div className="star-row">
                {[1,2,3,4,5].map(n=>(
                  <button key={n} type="button" aria-label={`${n} estrellas`} className={`star-b${stars>=n?' on':''}`} onClick={()=>setStars(stars===n?0:n)}>★</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Calidad de la tapa</label>
              <div className="star-row">
                {[1,2,3,4,5].map(n=>(
                  <button key={n} type="button" aria-label={`Tapa: ${n} estrellas`} className={`star-b${tapaStars>=n?' on':''}`} onClick={()=>setTapaStars(tapaStars===n?0:n)}>★</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Opinión (la ve tu grupo)</label>
              <textarea className="form-input" rows={3} placeholder="Las gildas son increíbles, la tortilla un poco seca..." value={opinionForm.review_text} onChange={e=>setOpinionForm(p=>({...p,review_text:e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Nota personal <Icono n="candado"/>(solo tú la ves)</label>
              <input className="form-input" placeholder="Las gildas son increíbles" value={opinionForm.nota_personal} onChange={e=>setOpinionForm(p=>({...p,nota_personal:e.target.value}))} />
            </div>
            <button className="primary-btn" onClick={saveOpinion} disabled={savingOpinion} style={{ marginBottom:8 }}>
              {savingOpinion?'Guardando...':!(stars||tapaStars||opinionForm.review_text.trim())&&opinionForm.nota_personal.trim()?'Guardar solo para mí':myResena?'Actualizar opinión':'Publicar opinión'}
            </button>
            {myResena && (
              <button onClick={deleteOpinion} style={{ width:'100%',background:'none',border:'1px solid var(--red)',color:'var(--red)',borderRadius:'var(--radius)',padding:10,fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'var(--font-body)' }}>
                <Icono n="papelera"/>Eliminar mi opinión
              </button>
            )}
            <button className="cancel-lnk" onClick={cancelarOpinion}>Cancelar</button>
          </div>
        )}

        {/* DEBATE */}
        {tab==='debate' && (
          <div>
            {resenas.length===0 && <div style={{ fontSize:13,color:'var(--gray-600)',padding:'4px 0 12px' }}>Cuando alguien opine de este bar, podréis comentarlo aquí.</div>}
            {resenas.map(r=>(
              <div key={r.id} style={{ marginBottom:14 }}>
                <div style={{ display:'flex',alignItems:'baseline',gap:8,marginBottom:6 }}>
                  <div style={{ flex:1,minWidth:0,fontSize:13,color:'var(--ink)',overflowWrap:'break-word' }}>
                    <b style={{ fontFamily:'var(--font-display)' }}>{r.profiles?.display_name?.split(' ')[0] || 'Alguien'}</b>{r.score?` · ★ ${String(r.score).replace('.',',')}`:''}{r.review_text?` · ${r.review_text}`:''}
                  </div>
                  {resenas.length>1 && <button type="button" aria-pressed={comentada?.id===r.id} onClick={()=>{setResenaElegida(r.id);comentarioRef.current?.focus()}} style={{ flexShrink:0,background:'none',border:'none',padding:'2px 0',fontFamily:'var(--font-body)',fontSize:12,fontWeight:700,cursor:'pointer',color:comentada?.id===r.id?'var(--gray-400)':'var(--red-dark)' }}>{comentada?.id===r.id?'Comentando':'Comentar'}</button>}
                </div>
                {r.comentarios?.map(c=>(
                  <div key={c.id} style={{ background:'var(--gray-50)',borderRadius:10,padding:'8px 10px',marginBottom:5,display:'flex',alignItems:'flex-start',gap:8 }}>
                    <div style={{ flex:1,fontSize:13,color:'var(--ink)' }}>
                      <span style={{ fontWeight:600,fontSize:12 }}>{c.profiles?.display_name}: </span>
                      {c.text}
                    </div>
                    {c.user_id===userId && (
                      <button aria-label="Eliminar comentario" onClick={()=>deleteComentario(c.id)} style={{ background:'none',border:'none',color:'var(--gray-400)',cursor:'pointer',fontSize:12,flexShrink:0,padding:0 }}><Icono n="cerrar" size={16} solo/></button>
                    )}
                  </div>
                ))}
              </div>
            ))}

            {comentada && <div style={{ position:'relative', marginTop:10 }}>
              <label htmlFor="comentario-bar" style={{ display:'block',fontSize:12,fontWeight:600,color:'var(--gray-600)',marginBottom:6 }}>Comentas {deQuien(comentada)}</label>
              {showMentions && filteredMentions.length>0 && (
                <div style={{ position:'absolute',bottom:'100%',left:0,right:0,background:'var(--paper)',border:'1px solid var(--border)',borderRadius:10,marginBottom:4,overflow:'hidden',zIndex:10 }}>
                  {filteredMentions.map(p=>(
                    <div key={p.id} role="button" onClick={()=>insertMention(p)} style={{ padding:'8px 12px',cursor:'pointer',fontSize:13,fontWeight:500,color:'var(--ink)',borderBottom:'1px solid var(--border)' }}>
                      @{p.display_name}
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display:'flex', gap:8 }}>
                <input ref={comentarioRef} className="form-input" id="comentario-bar" autoComplete="off" placeholder="Usa @ para nombrar a alguien" value={comentario} onChange={handleComentarioChange} onKeyDown={e=>e.key==='Enter'&&sendComentario()} style={{ flex:1 }} />
                <button aria-label="Enviar comentario" disabled={enviando} onClick={sendComentario} className="send-btn" style={{ width:36,height:36,flexShrink:0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
                </button>
              </div>
            </div>}
          </div>
        )}
      </div>
    </div>
  )
}
