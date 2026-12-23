import { tecla } from '../lib/tecla'
import { loQuiere, quienQuiere } from '../lib/quiero'
import Marcador from './Marcador'

// En un perfil, los bares a los que esa persona quiere ir. Sin ninguno, no ocupa sitio
export default function BaresQueQuiere({ titulo, bares, personaId, onAbrir }) {
  const lista = bares.filter(b => loQuiere(b, personaId))
  if (!lista.length) return null
  return (
    <div className="profile-section">
      <div className="section-label">{titulo}</div>
      {lista.map(bar => (
        <div key={bar.id} className="visit-item" style={{ cursor: 'pointer' }} role="button" tabIndex={0} onClick={() => onAbrir(bar)} onKeyDown={tecla(() => onAbrir(bar))}>
          <div className="visit-icon" style={{ color: 'var(--red)' }}><Marcador activo size={18} /></div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="visit-name">{bar.name}</div>
            {quienQuiere(bar, personaId) && <div className="visit-meta">{quienQuiere(bar, personaId)}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}
