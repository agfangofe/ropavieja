// Marcador de "favoritos": el mismo en el ranking, la ficha, el perfil y el mapa.
// El corazón queda reservado para los me gusta.
export default function IconoFavorito({ activo = false, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={activo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  )
}
