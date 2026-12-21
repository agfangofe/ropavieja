import CerrarHoja from './CerrarHoja'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const hora = d => new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// Respuestas privadas a una historia tuya. Se pueden leer aunque la historia ya haya caducado.
export default function RespuestasHistoria({ historiaId, onOpenProfile, onClose }) {
  const [datos, setDatos] = useState(null) // null = cargando, false = error o ya no existe

  useEffect(() => {
    let vivo = true
    supabase.from('historias')
      .select('image_url, caption, created_at, historia_respuestas(id, user_id, text, emoji, created_at, profiles!historia_respuestas_user_id_fkey(display_name, avatar_url))')
      .eq('id', historiaId).maybeSingle()
      .then(({ data, error }) => { if (vivo) setDatos(error || !data ? false : data) })
    return () => { vivo = false }
  }, [historiaId])

  // Los emojis de una misma persona van juntos; cada texto, aparte
  const filas = []
  for (const r of [...(datos?.historia_respuestas || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))) {
    const ultima = filas.at(-1)
    if (!r.text && ultima && !ultima.text && ultima.user_id === r.user_id) ultima.emoji += r.emoji
    else filas.push({ ...r })
  }
  const nota = { fontSize: 14, color: 'var(--gray-600)', lineHeight: 1.45 }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Respuestas a tu historia">
        <div className="sheet-handle" />
        <CerrarHoja onClose={onClose} />
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 10 }}>
          {datos && <img src={datos.image_url} alt="Tu historia" style={{ width: 48, height: 68, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }} />}
          <div style={{ minWidth: 0 }}>
            <div className="sheet-title" style={{ marginBottom: 2 }}>Respuestas a tu historia</div>
            <div style={{ ...nota, fontSize: 13 }}>{datos ? `${hora(datos.created_at)} · ` : ''}Solo las ves tú</div>
          </div>
        </div>
        {datos === null && <p style={nota}>Cargando…</p>}
        {datos === false && <p style={nota}>No se ha podido abrir. Puede que la historia ya no exista.</p>}
        {datos && !filas.length && <p style={nota}>Todavía no ha respondido nadie.</p>}
        {filas.map(r => (
          <div key={r.id} style={{ display: 'flex', gap: 10, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <button aria-label={`Ver perfil de ${r.profiles?.display_name || 'alguien'}`} onClick={() => onOpenProfile(r.user_id)} style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', padding: 0, background: 'var(--red)', color: 'white', fontSize: 13, fontWeight: 700, overflow: 'hidden', flexShrink: 0, cursor: 'pointer' }}>
              {r.profiles?.avatar_url ? <img src={r.profiles.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (r.profiles?.display_name || '?')[0].toUpperCase()}
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                <b style={{ color: 'var(--ink)' }}>{r.profiles?.display_name || 'Alguien'}</b>
                <span style={{ color: 'var(--gray-600)', flexShrink: 0 }}>{hora(r.created_at)}</span>
              </div>
              <div style={{ fontSize: r.text ? 14 : 22, color: 'var(--ink)', lineHeight: 1.45, marginTop: 2, overflowWrap: 'break-word' }}>{r.text || r.emoji}</div>
            </div>
          </div>
        ))}
        <button className="cancel-lnk" style={{ color: 'var(--gray-600)', marginTop: 6 }} onClick={onClose}>Cerrar</button>
      </div>
    </div>
  )
}
