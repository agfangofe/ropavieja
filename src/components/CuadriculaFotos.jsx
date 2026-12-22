import Foto from './Foto'

// Las fotos de una persona: las que ha subido y en las que la han etiquetado. Al tocar una se va a la publicación
export default function CuadriculaFotos({ posts, personaId, onAbrir }) {
  const suyos = posts.filter(p => p.user_id === personaId || p.post_etiquetas?.some(e => e.user_id === personaId))
    .map(p => ({ id: p.id, n: (p.image_url ? 1 : 0) + (p.bar_fotos?.length || 0), foto: p.image_url || [...(p.bar_fotos || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))[0]?.image_url }))
    .filter(p => p.foto)
  if (!suyos.length) return null
  return (
    <div className="cuadricula" role="group" aria-label="Fotos">
      {suyos.map(p => (
        <button key={p.id} type="button" aria-label="Ver la publicación" onClick={() => onAbrir(p.id)}>
          <Foto src={p.foto} alt="" loading="lazy" />
          {p.n > 1 && <span aria-hidden="true">{p.n}</span>}
        </button>
      ))}
    </div>
  )
}
