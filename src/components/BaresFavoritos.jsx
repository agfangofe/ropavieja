import Foto from './Foto'

// En un perfil, los bares favoritos de esa persona, con su foto. Sin ninguno sale «vacio», o nada si no se pasa
export default function BaresFavoritos({ titulo, bares, personaId, onAbrir, vacio }) {
  const lista = bares.filter(b => b.favoritos?.some(f => f.user_id === personaId))
  if (!lista.length && !vacio) return null
  return (
    <div className="profile-section">
      <div className="section-label">{titulo}</div>
      {!lista.length && <div style={{ fontSize: 13, color: 'var(--gray-600)', padding: '8px 0', lineHeight: 1.4 }}>{vacio}</div>}
      {lista.length > 0 && (
        <div className="bares-fav" role="group" aria-label={titulo}>
          {lista.map(bar => (
            <button key={bar.id} type="button" onClick={() => onAbrir(bar)}>
              <span className="bares-fav-foto">{bar.image_url ? <Foto mini src={bar.image_url} alt="" loading="lazy" /> : '🍺'}</span>
              <b>{bar.name?.trim()}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
