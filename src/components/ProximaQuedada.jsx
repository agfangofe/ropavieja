import { cuando } from '../lib/fecha'
import Icono from './Icono'

// Tarjeta de la pantalla principal: la próxima quedada o, si no hay, invitar a proponer una.
export default function ProximaQuedada({ quedadas, userId, onAbrir, onProponer, onToggleAsistencia }) {
  const q = quedadas[0]
  const caja = { margin: '12px 12px 0', padding: '12px 14px', background: 'var(--paper)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: 12 }
  const boton = { flexShrink: 0, border: 'none', borderRadius: 20, padding: '9px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-display)' }

  if (!q) return (
    <div style={{ ...caja, borderColor: 'var(--red)', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 160px', minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}><Icono n="cerveza"/>¿Quién se apunta hoy?</div>
        <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 2 }}>Propón algo y avisamos al grupo</div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <button style={{ ...boton, background: 'var(--red)', color: 'white' }} onClick={() => onProponer(true)}>Hoy</button>
        <button style={{ ...boton, background: 'var(--gray-100)', color: 'var(--ink)' }} onClick={() => onProponer(false)}>Otro día</button>
      </div>
    </div>
  )

  const voy = q.quedada_asistentes?.some(a => a.user_id === userId)
  const nombres = (q.quedada_asistentes || []).map(a => a.user_id === userId ? 'tú' : a.profiles?.display_name?.split(' ')[0]).filter(Boolean)
  const van = nombres.length > 3 ? `${nombres.slice(0, 3).join(', ')} y ${nombres.length - 3} más` : nombres.join(', ')
  return (
    <div style={{ ...caja, borderColor: 'var(--red)' }}>
      <button onClick={onAbrir} style={{ flex: 1, minWidth: 0, background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--red-dark)' }}><Icono n="calendario"/>{new Date(q.scheduled_at) < new Date() ? 'Quedada en marcha' : 'Próxima quedada'}: {cuando(q.scheduled_at)}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--ink)', marginTop: 3, overflowWrap: 'break-word' }}>{q.title}</div>
        <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 2 }}>
          {[q.bares?.name?.trim() && q.bares.name.trim(), van ? `Van: ${van}` : 'Nadie apuntado aún'].filter(Boolean).join(' · ')}
        </div>
        {quedadas.length > 1 && <div style={{ fontSize: 12, color: 'var(--red-dark)', marginTop: 4, textDecoration: 'underline' }}>Ver las {quedadas.length} quedadas</div>}
      </button>
      <button aria-pressed={!!voy} onClick={() => onToggleAsistencia(q.id, voy)} style={{ ...boton, background: voy ? 'var(--green-light)' : 'var(--red)', color: voy ? 'var(--green)' : 'white' }}>{voy ? '✓ Voy' : 'Me apunto'}</button>
    </div>
  )
}
