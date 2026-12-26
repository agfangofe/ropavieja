import { useEffect } from 'react'

const fila = { display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 16, fontSize: 14, lineHeight: 1.45, color: 'var(--gray-600)' }
const negrita = { display: 'block', fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--ink)' }

function Punto({ emoji, titulo, children }) {
  return (
    <div style={fila}>
      <span style={{ fontSize: 24, lineHeight: 1.2 }} aria-hidden="true">{emoji}</span>
      <div style={{ minWidth: 0, overflowWrap: 'break-word' }}><b style={negrita}>{titulo}</b>{children}</div>
    </div>
  )
}

// Cada novedad lleva la versión en que salió (VERSION en lib/novedades.js). A cada persona solo le salen las que
// no ha visto, y nunca más de tres: las primeras de la lista. Frases cortas: que no tape la pantalla.
const MAXIMO = 3
const PUNTOS = [
  { v: 18, emoji: '📍', titulo: 'El mapa, en tu ciudad', texto: () => 'Pon tu ciudad en tu perfil y el mapa empezará ahí, aunque no des permiso de ubicación.' },
  { v: 1, emoji: '👥', titulo: 'Ahora hay grupos', texto: g => `Tus opiniones y fotos solo las ve la gente de tus grupos. Toca «${g.nombre}», arriba, para crear otro o invitar.` },
  { v: 13, emoji: '🍺', titulo: 'Las fotos, a mano', texto: () => 'La última del grupo sale encima del ranking. Y se reacciona con 🍺 🤌 😂 🤣 💀.' },
  { v: 17, emoji: '🔖', titulo: 'Tus bares, en tu perfil', texto: () => 'Marca tus favoritos y saldrán en tu perfil con su foto. Así se sabe cuál es el bar de cada uno.' },
  { v: 15, emoji: '⭐', titulo: 'Puntuar, de un toque', texto: () => '¿Te faltan bares por votar? Salen encima del ranking: toca las estrellas y listo.' },
  { v: 11, emoji: '📸', titulo: 'Subir fotos, más fácil', texto: () => 'Toca el +, elige y publica. ¿El bar no está? Escribe su nombre y se añade solo.' },
  { v: 14, emoji: '⚡', titulo: 'Va más rápida', texto: () => 'Se abre al momento y gasta muchos menos datos.' },
  { v: 12, emoji: '🔒', titulo: 'Fotos solo vuestras', texto: () => 'Desde fuera de Barrio ya no se pueden abrir con su enlace.' },
  { v: 10, emoji: '🏆', titulo: 'Un ranking más justo', texto: () => 'También cuenta cuánta gente ha votado. Y en «El mío» ves solo tus notas.' },
  { v: 9, emoji: '🔔', titulo: 'Avisos directos', texto: () => 'Al tocar uno en el móvil, se abre lo que anuncia.' },
]

// Pone el foco en el botón sin bajar la ficha hasta él: se empieza a leer por arriba
const sinSaltar = el => el?.focus({ preventScroll: true })

// vistas: la última versión que vio esta persona (abiertas a mano desde Ajustes, las últimas)
export default function Novedades({ grupo, vistas = 0, onClose }) {
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Novedades en Barrio">
        <div className="sheet-handle" />
        <div className="sheet-title">Novedades en Barrio</div>
        {PUNTOS.filter(p => p.v > vistas).slice(0, MAXIMO).map(p => <Punto key={p.titulo} emoji={p.emoji} titulo={p.titulo}>{p.texto(grupo)}</Punto>)}
        <button className="primary-btn" ref={sinSaltar} onClick={onClose}>Entendido</button>
      </div>
    </div>
  )
}
