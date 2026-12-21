import { cuando } from '../lib/fecha'
import Icono from './Icono'

// Dos botones a la par en la pantalla principal: proponer una quedada y que decida el azar
export const mitad = { flex: '1 1 0', minWidth: 0, minHeight: 58, padding: '10px 14px', borderRadius: 'var(--radius-lg)', textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font-display)' }

export function ProponerHoy({ onProponer }) {
  return (
    <button onClick={onProponer} style={{ ...mitad, background: 'var(--paper)', border: '1px solid var(--red)', color: 'var(--ink)' }}>
      <div style={{ fontSize: 13, fontWeight: 700 }}><Icono n="cerveza"/>¿Quedamos hoy?</div>
      <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 2 }}>Avisamos al grupo</div>
    </button>
  )
}

// La próxima quedada, si la hay
export default function ProximaQuedada({ quedadas, userId, onAbrir, onToggleAsistencia }) {
  const q = quedadas[0]
  const caja = { margin: '12px 12px 0', padding: '12px 14px', background: 'var(--paper)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', gap: 12 }
  const boton = { flexShrink: 0, border: 'none', borderRadius: 20, padding: '9px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-display)' }

  if (!q) return null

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
