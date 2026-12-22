import Icono from './Icono'

const nota = n => String(n).replace('.', ',')
const nombres = l => l.map(r => r.profiles?.display_name?.split(' ')[0] || 'Alguien').join(' y ')

// Las dos notas más alejadas de un bar, con nombre, y un atajo para discutirlo. resenas: las del grupo sobre ese bar
export default function DebateModal({ bar, resenas, onComentar, onClose }) {
  const conNota = resenas.filter(r => r.score != null)
  const alta = Math.max(...conNota.map(r => r.score)), baja = Math.min(...conNota.map(r => r.score))
  const lados = [alta, baja].map(n => ({ n, gente: conNota.filter(r => r.score === n) }))
  const puntos = Math.round((alta - baja) * 10) / 10

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Debate sobre ${bar}`}>
        <div className="sheet-handle" />
        <div className="sheet-title" style={{ color: 'var(--red-dark)', marginBottom: 6, overflowWrap: 'break-word' }}><Icono n="debate" />{bar}</div>
        <p style={{ fontSize: 14, color: 'var(--gray-600)', marginBottom: 16 }}>Os {puntos === 1 ? 'separa 1 punto' : `separan ${nota(puntos)} puntos`}. ¿Quién tiene razón?</p>
        <div className="debate-scores">
          {lados.map((l, i) => (
            <div key={i} style={{ display: 'contents' }}>
              {i > 0 && <div className="d-vs">VS</div>}
              <div className="d-score-card">
                <div className="d-score-who" style={{ overflowWrap: 'break-word' }}>{nombres(l.gente)}</div>
                <div className="d-score-num">{nota(l.n)}</div>
                {l.gente.length === 1 && l.gente[0].review_text && <div style={{ fontSize: 12, color: 'var(--red-dark)', overflowWrap: 'break-word' }}>«{l.gente[0].review_text.slice(0, 90)}{l.gente[0].review_text.length > 90 ? '…' : ''}»</div>}
              </div>
            </div>
          ))}
        </div>
        <button className="primary-btn" style={{ marginTop: 8 }} onClick={onComentar}>Discutirlo en los comentarios</button>
        <button className="cancel-lnk" style={{ color: 'var(--gray-600)' }} onClick={onClose}>Dejarlo estar</button>
      </div>
    </div>
  )
}
