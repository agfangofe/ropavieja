import Foto from './Foto'
import Icono from './Icono'
import { toast, confirmar, chk } from '../lib/ui'
import { supabase } from '../lib/supabase'
import { limpiarFotos } from '../lib/fotos'

export default function GaleriaBar({ portada, fotos, userId, onSubir, onVer, onRefresh }) {
  // La foto con la que se creó el bar va primero, aunque no esté en la tabla de fotos
  const todas = [...(portada ? [{ id: 'portada', image_url: portada, esPortada: true }] : []), ...(fotos || [])]

  async function deletePhoto(foto) {
    if (foto.user_id !== userId) return
    if (!(await confirmar('¿Eliminar esta foto?', foto.post_id ? { detalle: 'También desaparecerá del feed.' } : undefined))) return
    try {
      await chk(supabase.from('bar_fotos').delete().eq('id', foto.id))
      // Si el post se queda sin fotos y sin texto, se borra también
      if (foto.post_id && !fotos.some(f => f.post_id === foto.post_id && f.id !== foto.id)) {
        await supabase.from('posts').delete().eq('id', foto.post_id).is('text', null)
      }
      limpiarFotos([foto.image_url])
    } catch(err) { console.error(err); toast('No se pudo eliminar', 'error') }
    onRefresh()
  }

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
        <span style={{ fontFamily:'var(--font-display)', fontSize:12, fontWeight:700, color:'var(--gray-400)', textTransform:'uppercase', letterSpacing:1 }}>
          Galería · {todas.length} {todas.length === 1 ? 'foto' : 'fotos'}
        </span>
        <button onClick={onSubir} style={{ fontSize:12, fontWeight:600, background:'var(--red-light)', color:'var(--red-dark)', border:'none', borderRadius:8, padding:'4px 10px', cursor:'pointer' }}>
          + Subir fotos
        </button>
      </div>

      {todas.length === 0 && (
        <div style={{ padding:'16px 0', textAlign:'center', color:'var(--gray-400)', fontSize:12 }}>
          Sé el primero en subir una foto de este bar
        </div>
      )}

      <div style={{ display:'flex', gap:6, overflowX:'auto', paddingBottom:4 }}>
        {todas.map((foto, i) => (
          <div key={foto.id} style={{ position:'relative', flexShrink:0, cursor:'pointer' }} onClick={() => onVer(todas.map(f => f.image_url), i)}>
            <Foto mini src={foto.image_url} alt="" style={{ width:90, height:90, objectFit:'cover', borderRadius:10, display:'block' }} />
            {foto.esPortada && <span style={{ position:'absolute', left:4, bottom:4, fontSize:12, fontWeight:700, background:'rgba(0,0,0,0.6)', color:'white', padding:'2px 6px', borderRadius:6 }}>Portada</span>}
            {!foto.esPortada && foto.user_id === userId && (
              <button aria-label="Eliminar foto" onClick={e => { e.stopPropagation(); deletePhoto(foto) }} style={{ position:'absolute', top:4, right:4, width:20, height:20, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'none', color:'white', fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><Icono n="cerrar" size={16} solo/></button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
