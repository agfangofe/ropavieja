import Foto from './Foto'
import { cuandoFue } from '../lib/fecha'

const DIAS = 14 // más vieja ya no es noticia

// Encima del ranking, la última foto del grupo. Al tocarla se va a su publicación
export default function UltimaFoto({ posts, userId, onAbrir }) {
  const p = posts.find(p => p.image_url || p.bar_fotos?.length)
  if (!p || Date.now() - new Date(p.created_at) > DIAS * 864e5) return null
  const fotos = [...(p.image_url ? [p.image_url] : []), ...[...(p.bar_fotos || [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).map(f => f.image_url)]
  const cuando = cuandoFue(p.created_at)
  const cuantas = fotos.length > 1 ? `${fotos.length} fotos` : 'una foto'
  return (
    <button type="button" className="ultima" onClick={() => onAbrir(p.id)}>
      <Foto mini src={fotos[0]} alt="" />
      <span>
        <b>{p.user_id === userId ? `Has subido ${cuantas}` : `${p.profiles?.display_name?.trim().split(' ')[0] || 'Alguien'} ha subido ${cuantas}`}</b>
        <small>{p.bares?.name ? `En ${p.bares.name.trim()}, ${cuando}` : cuando[0].toUpperCase() + cuando.slice(1)}</small>
        {p.text && <em>{p.text}</em>}
      </span>
    </button>
  )
}
