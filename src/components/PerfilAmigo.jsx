import Foto from './Foto'
import { useEffect, useState } from 'react'
import Icono from './Icono'
import { supabase } from '../lib/supabase'
import { computeBadges } from '../lib/badges'
import Estrellas from './Estrellas'
import FotoAmpliada from './FotoAmpliada'
import PerfilExtras from './PerfilExtras'
import AlbumPersona from './AlbumPersona'
import BaresQueQuiere from './BaresQueQuiere'

// Ficha de otra persona del grupo: sus datos, logros, estadísticas, opiniones y bares añadidos.
export default function PerfilAmigo({ personaId, bares, posts, onClose, onOpenBar, onVerPost }) {
  const [perfil, setPerfil] = useState(null)
  const [resenas, setResenas] = useState(null)
  const [ampliada, setAmpliada] = useState(false)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [{ data: p }, { data: r }] = await Promise.all([
        supabase.from('profiles').select('id, display_name, avatar_url, bio, ciudad, created_at, bebida, color, bar_favorito').eq('id', personaId).maybeSingle(),
        supabase.from('resenas').select('id, bar_id, score, tapa_score, review_text, created_at, user_id, bares(name)').eq('user_id', personaId).order('created_at', { ascending: false }),
      ])
      if (!vivo) return
      setPerfil(p || { id: personaId })
      setResenas(r || [])
    })()
    return () => { vivo = false }
  }, [personaId])

  const anadidos = bares.filter(b => b.added_by === personaId)
  const conNota = (resenas || []).filter(r => r.score != null)
  const media = conNota.length ? conNota.reduce((s, r) => s + Number(r.score), 0) / conNota.length : null
  const logros = resenas ? computeBadges(personaId, bares, resenas, posts) : []
  const nombre = perfil?.display_name || 'Alguien'
  const iniciales = nombre.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
  const abrirBar = id => { const bar = bares.find(b => b.id === id); if (bar) onOpenBar(bar) }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" style={{ maxHeight: '90vh', padding: 0, overflow: 'auto' }} role="dialog" aria-label={`Perfil de ${nombre}`}>
        <div className="profile-hero" style={{ borderRadius: '24px 24px 0 0', position: 'relative', background: perfil?.color || undefined }}>
          <button onClick={onClose} aria-label="Cerrar" style={{ position: 'absolute', top: 12, right: 14, background: 'none', border: 'none', color: 'var(--gray-400)', fontSize: 20, cursor: 'pointer' }}><Icono n="cerrar" size={16} solo/></button>
          <div className="profile-big-avatar" style={{ width: 76, height: 76, cursor: perfil?.avatar_url ? 'zoom-in' : undefined }} onClick={() => perfil?.avatar_url && setAmpliada(true)}>
            {perfil?.avatar_url ? <Foto mini src={perfil.avatar_url} alt={`Foto de ${nombre}`} /> : iniciales}
          </div>
          <div className="profile-name-big">{perfil ? nombre : '…'}</div>
          {perfil && <div className="profile-city">{perfil.ciudad || 'Madrid'}{perfil.created_at ? ` · desde ${new Date(perfil.created_at).getFullYear()}` : ''}</div>}
          {perfil?.bio && <div style={{ fontSize: 13, color: 'rgba(253,252,250,0.75)', marginTop: 8, padding: '0 16px', lineHeight: 1.45 }}>{perfil.bio}</div>}
          <PerfilExtras perfil={perfil} bares={bares} onOpenBar={onOpenBar} />
          {logros.length > 0 && (
            <div className="badge-strip">
              {logros.map(b => <span key={b.id} className="badge" style={{ background: 'var(--gray-600)', color: 'var(--paper)' }}>{b.emoji} {b.label}</span>)}
            </div>
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-cell"><div className="stat-num">{resenas ? resenas.length : '–'}</div><div className="stat-label">Opiniones</div></div>
          <div className="stat-cell"><div className="stat-num">{anadidos.length}</div><div className="stat-label">Bares añadidos</div></div>
          <div className="stat-cell"><div className="stat-num">{media != null ? media.toFixed(1).replace('.', ',') : '—'}</div><div className="stat-label">Nota media</div></div>
        </div>

        <AlbumPersona titulo="Sus fotos" posts={posts} personaId={personaId} onAbrir={onVerPost} />

        <BaresQueQuiere titulo="Quiere ir" bares={bares} personaId={personaId} onAbrir={onOpenBar} />

        <div className="profile-section">
          <div className="section-label">Sus opiniones</div>
          {resenas === null && <div style={{ fontSize: 13, color: 'var(--gray-400)', padding: '12px 0' }}>Cargando…</div>}
          {resenas?.length === 0 && <div style={{ fontSize: 13, color: 'var(--gray-400)', padding: '12px 0' }}>Todavía no ha opinado de ningún bar</div>}
          {resenas?.map(r => (
            <div key={r.id} className="visit-item" style={{ cursor: 'pointer', alignItems: 'flex-start' }} onClick={() => abrirBar(r.bar_id)}>
              <div className="visit-icon">🍺</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="visit-name">{r.bares?.name || 'Bar'}</div>
                {r.review_text && <div className="visit-meta" style={{ whiteSpace: 'normal' }}>“{r.review_text}”</div>}
              </div>
              {r.score != null && <Estrellas valor={r.score} size={13} />}
            </div>
          ))}
        </div>

        {anadidos.length > 0 && (
          <div className="profile-section" style={{ paddingBottom: 20 }}>
            <div className="section-label">Bares que añadió</div>
            {anadidos.map(bar => (
              <div key={bar.id} className="visit-item" style={{ cursor: 'pointer' }} onClick={() => onOpenBar(bar)}>
                <div className="visit-icon">🍺</div>
                <div style={{ flex: 1 }}>
                  <div className="visit-name">{bar.name}</div>
                  <div className="visit-meta">{bar.reviewCount} {bar.reviewCount === 1 ? 'opinión' : 'opiniones'}</div>
                </div>
                <div className="with-chip">{bar.avgScore ? `★ ${bar.avgScore.toFixed(1).replace('.', ',')}` : 'sin votos'}</div>
              </div>
            ))}
          </div>
        )}
      </div>
      {ampliada && <FotoAmpliada src={perfil.avatar_url} alt={`Foto de ${nombre}`} onClose={() => setAmpliada(false)} />}
    </div>
  )
}
