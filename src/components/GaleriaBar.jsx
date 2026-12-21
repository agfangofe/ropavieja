import { useState, useRef } from 'react'
import Icono from './Icono'
import { toast, confirmar, chk } from '../lib/ui'
import { supabase } from '../lib/supabase'
import { etiquetar } from '../lib/etiquetas'
import { useGrupo } from '../hooks/useGrupos'
import SelectorAmigos from './SelectorAmigos'

const MAX_FOTOS = 10

export default function GaleriaBar({ barId, portada, fotos, userId, uploadImage, onRefresh }) {
  const grupo = useGrupo()
  // La foto con la que se creó el bar va primero, aunque no esté en la tabla de fotos
  const todas = [...(portada ? [{ id: 'portada', image_url: portada, esPortada: true }] : []), ...(fotos || [])]
  const [uploading, setUploading] = useState(false)
  const [nuevas, setNuevas] = useState([])
  const [texto, setTexto] = useState('')
  const [amigos, setAmigos] = useState([])
  const [viewing, setViewing] = useState(null)
  const fileRef = useRef()

  function elegir(e) {
    const files = [...e.target.files].slice(0, MAX_FOTOS - nuevas.length)
    e.target.value = '' // permite volver a elegir la misma foto
    if (files.length) setNuevas(p => [...p, ...files.map(file => ({ file, preview: URL.createObjectURL(file) }))])
  }

  function descartar() {
    nuevas.forEach(n => URL.revokeObjectURL(n.preview))
    setNuevas([]); setTexto(''); setAmigos([])
  }

  // Las fotos se publican como un post normal del feed, ligado a este bar
  async function publicar() {
    setUploading(true)
    let postId = null
    try {
      const urls = []
      for (const n of nuevas) urls.push(await uploadImage(n.file))
      const { data: post, error } = await supabase.from('posts').insert({ user_id: userId, grupo_id: grupo.id, bar_id: barId, text: texto.trim() || null }).select('id').single()
      if (error) throw error
      postId = post.id
      await chk(supabase.from('bar_fotos').insert(urls.map(image_url => ({ bar_id: barId, user_id: userId, image_url, post_id: postId }))))
      await etiquetar(postId, amigos)
      toast('Publicado ✓')
      descartar()
      onRefresh()
    } catch(err) {
      console.error(err); toast('No se pudo publicar', 'error')
      if (postId) await supabase.from('posts').delete().eq('id', postId)
      return
    } finally { setUploading(false) }
    // Aviso en la campanita, sin push al móvil (los etiquetados ya reciben el suyo)
    try {
      const avisar = grupo.ids.filter(id => id !== userId && !amigos.includes(id))
      if (avisar.length) await chk(supabase.from('notificaciones').insert(avisar.map(id => ({ user_id: id, from_user_id: userId, type: 'new_photo', bar_id: barId }))))
    } catch(err) { console.error('notif error', err) }
  }

  async function deletePhoto(foto) {
    if (foto.user_id !== userId) return
    if (!(await confirmar('¿Eliminar esta foto?', foto.post_id ? { detalle: 'También desaparecerá del feed.' } : undefined))) return
    try {
      await chk(supabase.from('bar_fotos').delete().eq('id', foto.id))
      // Si el post se queda sin fotos y sin texto, se borra también
      if (foto.post_id && !fotos.some(f => f.post_id === foto.post_id && f.id !== foto.id)) {
        await supabase.from('posts').delete().eq('id', foto.post_id).is('text', null)
      }
    } catch(err) { console.error(err); toast('No se pudo eliminar', 'error') }
    onRefresh()
  }

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
        <span style={{ fontFamily:'var(--font-display)', fontSize:12, fontWeight:700, color:'var(--gray-400)', textTransform:'uppercase', letterSpacing:1 }}>
          Galería · {todas.length} {todas.length === 1 ? 'foto' : 'fotos'}
        </span>
        <button onClick={() => fileRef.current.click()} disabled={uploading || nuevas.length >= MAX_FOTOS} style={{ fontSize:12, fontWeight:600, background:'var(--red-light)', color:'var(--red)', border:'none', borderRadius:8, padding:'4px 10px', cursor:'pointer' }}>
          + Añadir fotos
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple style={{ display:'none' }} onChange={elegir} />
      </div>

      {nuevas.length > 0 && (
        <div style={{ border:'1px solid var(--border)', borderRadius:12, padding:10, marginBottom:12 }}>
          <div style={{ display:'flex', gap:6, overflowX:'auto', marginBottom:8 }}>
            {nuevas.map((n, i) => (
              <div key={n.preview} style={{ position:'relative', flexShrink:0 }}>
                <img src={n.preview} alt="" style={{ width:72, height:72, objectFit:'cover', borderRadius:8, display:'block' }} />
                <button type="button" aria-label="Quitar foto" disabled={uploading} onClick={() => setNuevas(p => p.filter((_, k) => k !== i))} style={{ position:'absolute', top:3, right:3, width:22, height:22, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'none', color:'white', fontSize:12, cursor:'pointer' }}><Icono n="cerrar" size={16} solo/></button>
              </div>
            ))}
          </div>
          <textarea className="form-input" rows={2} placeholder="Escribe algo (opcional)..." value={texto} onChange={e => setTexto(e.target.value)} style={{ resize:'none', marginBottom:8 }} />
          <SelectorAmigos userId={userId} elegidos={amigos} onChange={setAmigos} disabled={uploading} />
          <button className="primary-btn" onClick={publicar} disabled={uploading}>{uploading ? 'Publicando...' : 'Publicar en el bar y en el feed'}</button>
          {!uploading && <button className="cancel-lnk" onClick={descartar}>Cancelar</button>}
        </div>
      )}

      {todas.length === 0 && (
        <div style={{ padding:'16px 0', textAlign:'center', color:'var(--gray-400)', fontSize:12 }}>
          Sé el primero en subir una foto de este bar
        </div>
      )}

      <div style={{ display:'flex', gap:6, overflowX:'auto', paddingBottom:4 }}>
        {todas.map(foto => (
          <div key={foto.id} style={{ position:'relative', flexShrink:0, cursor:'pointer' }} onClick={() => setViewing(foto)}>
            <img src={foto.image_url} alt="" style={{ width:90, height:90, objectFit:'cover', borderRadius:10, display:'block' }} />
            {foto.esPortada && <span style={{ position:'absolute', left:4, bottom:4, fontSize:12, fontWeight:700, background:'rgba(0,0,0,0.6)', color:'white', padding:'2px 6px', borderRadius:6 }}>Portada</span>}
            {!foto.esPortada && foto.user_id === userId && (
              <button aria-label="Eliminar foto" onClick={e => { e.stopPropagation(); deletePhoto(foto) }} style={{ position:'absolute', top:4, right:4, width:20, height:20, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'none', color:'white', fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><Icono n="cerrar" size={16} solo/></button>
            )}
          </div>
        ))}
      </div>

      {viewing && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.9)', zIndex:500, display:'flex', alignItems:'center', justifyContent:'center' }} onClick={() => setViewing(null)}>
          <img src={viewing.image_url} alt="" style={{ maxWidth:'95%', maxHeight:'90vh', objectFit:'contain', borderRadius:12 }} />
        </div>
      )}
    </div>
  )
}
