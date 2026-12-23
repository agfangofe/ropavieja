import Foto from './Foto'
import { cuandoFue } from '../lib/fecha'

// Las fotos de una persona: las que ha subido y en las que la han etiquetado. Al tocar una se va a la publicación
export default function AlbumPersona({ titulo, posts, personaId, onAbrir }) {
  const suyos = posts.filter(p => p.user_id === personaId || p.post_etiquetas?.some(e => e.user_id === personaId))
    .map(p => ({ id: p.id, sitio: p.bares?.name?.trim(), cuando: cuandoFue(p.created_at), foto: p.image_url || [...(p.bar_fotos || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))[0]?.image_url }))
    .filter(p => p.foto)
  if (!suyos.length) return null
  return (
    <div className="profile-section">
      <div className="section-label">{titulo}</div>
      <div className="album" role="group" aria-label={titulo}>
        {suyos.map(p => (
          <button key={p.id} type="button" onClick={() => onAbrir(p.id)}>
            <Foto mini src={p.foto} alt="" loading="lazy" />
            <b>{p.sitio || 'Sin bar'}</b>
            <span>{p.cuando}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
