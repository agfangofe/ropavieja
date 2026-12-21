import Icono from './Icono'

// Para quien acaba de llegar: puntuar unos pocos bares que ya conoce llena el ranking desde el primer día.
// Es opcional: no bloquea nada y desaparece al llevar 3 bares puntuados o al tocar «Ahora no».
const CLAVE = 'barrio.bienvenida.cerrada'
const META = 3

const sinMiNota = userId => b => !(b.resenas || []).some(r => r.user_id === userId && r.score != null)

export function tocaPuntuar(bares, userId) {
  try { if (localStorage.getItem(CLAVE) === '1') return false } catch { /* sin almacenamiento */ }
  const pendientes = bares.filter(sinMiNota(userId)).length
  return pendientes > 0 && bares.length - pendientes < META
}

export default function Bienvenida({ bares, userId, onAbrir, onCerrar }) {
  const sinNota = bares.filter(sinMiNota(userId))
  const puntuados = bares.length - sinNota.length
  const pendientes = sinNota.sort((a, b) => (b.resenas?.length || 0) - (a.resenas?.length || 0)).slice(0, META)

  const cerrar = () => { try { localStorage.setItem(CLAVE, '1') } catch { /* sin almacenamiento */ } onCerrar() }
  return (
    <div style={{ margin: '12px 12px 0', padding: 14, background: 'var(--amber-light)', borderRadius: 'var(--radius-lg)', position: 'relative' }}>
      <button onClick={cerrar} aria-label="Cerrar" style={{ position: 'absolute', top: 6, right: 6, width: 36, height: 36, background: 'none', border: 'none', color: 'var(--gray-600)', fontSize: 16, cursor: 'pointer' }}><Icono n="cerrar" size={16} solo/></button>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--ink)', paddingRight: 28 }}>
        {puntuados === 0 ? 'Empieza por los que ya conoces' : `¡Bien! Llevas ${puntuados} de ${META}`}
      </div>
      <div style={{ fontSize: 13, color: 'var(--gray-600)', margin: '4px 0 10px' }}>Puntúa {META - puntuados === 1 ? 'un bar más' : `${META - puntuados} bares`} en los que hayas estado y el ranking será también tuyo.</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {pendientes.slice(0, META - puntuados).map(b => (
          <button key={b.id} onClick={() => onAbrir(b)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44, padding: '8px 12px', background: 'var(--paper)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', cursor: 'pointer', textAlign: 'left', fontFamily: 'var(--font-body)' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 13, fontWeight: 700, color: 'var(--ink)', minWidth: 0, overflowWrap: 'break-word' }}>{b.name?.trim()}</span>
            <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 700, color: 'var(--amber)' }}><Icono n="estrella"/>Puntuar</span>
          </button>
        ))}
      </div>
      <button onClick={cerrar} style={{ display: 'block', margin: '8px auto 0', minHeight: 36, background: 'none', border: 'none', color: 'var(--gray-600)', fontSize: 13, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>Ahora no, ya lo haré</button>
    </div>
  )
}
