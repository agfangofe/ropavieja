import { Fragment } from 'react'

// Línea "con Marta y Luis" de un post; cada uno puede quitarse
export default function ConQuien({ etiquetas, userId, onOpenProfile, onQuitarme }) {
  if (!etiquetas?.length) return null
  const n = etiquetas.length
  return (
    <div style={{ padding:'0 14px 8px', fontSize:12, color:'var(--gray-600)' }}>
      👥 con {etiquetas.map((e, i) => (
        <Fragment key={e.user_id}>
          {i > 0 && (i === n - 1 ? ' y ' : ', ')}
          <span role="button" tabIndex={0} onClick={() => onOpenProfile(e.user_id)} style={{ fontWeight:700, color:'var(--ink)', cursor:'pointer' }}>{e.profiles?.display_name?.trim() || 'alguien'}</span>
        </Fragment>
      ))}
      {etiquetas.some(e => e.user_id === userId) && (
        <button type="button" onClick={onQuitarme} style={{ background:'none', border:'none', color:'var(--gray-400)', fontSize:12, textDecoration:'underline', cursor:'pointer', padding:'0 0 0 8px' }}>Quitarme</button>
      )}
    </div>
  )
}
