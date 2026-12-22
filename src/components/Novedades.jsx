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

// Pone el foco en el botón sin bajar la ficha hasta él: se empieza a leer por arriba
const sinSaltar = el => el?.focus({ preventScroll: true })

export default function Novedades({ grupo, vistas = 0, onVerMapa, onClose }) {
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
        <Punto emoji="🏆" titulo="Un ranking más justo">Ahora también cuenta cuánta gente ha votado: un 5 de una sola persona ya no gana a un 4,8 de varias. Y en «El mío» ves solo tus notas. Para ordenar por precio o por visitas, toca «Mejor valorados».</Punto>
        <Punto emoji="🔁" titulo="Cambiar una quedada">¿Mejor a las diez, o en otro bar? Toca el lápiz en la quedada que propusiste. Avisamos a los que se habían apuntado.</Punto>
        <Punto emoji="🔔" titulo="Avisos que van al grano">Al tocar un aviso en el móvil se abre lo que anuncia: la quedada, el post o el bar. Elige cuáles te llegan en Perfil → Ajustes.</Punto>
        <Punto emoji="🌙" titulo="Modo oscuro">Si tu móvil está en modo oscuro, Barrio también. Se cambia solo, según los ajustes de tu móvil.</Punto>
        <Punto emoji="📶" titulo="Sin cobertura, también">Si te quedas sin red, Barrio se abre igual y te enseña lo último que viste, con un aviso arriba. Para añadir o puntuar sí hace falta conexión.</Punto>
        <Punto emoji="🔒" titulo="Tus datos, claros">Hemos publicado la política de privacidad y, en los ajustes de tu perfil, puedes borrar tu cuenta cuando quieras.</Punto>
        {vistas < 1 && <>
          <Punto emoji="👥" titulo="Ahora hay grupos">Todo lo que teníais sigue aquí, en «{grupo.nombre}». Tus opiniones, fotos y quedadas solo las ve la gente de tus grupos. El nombre, el sitio y los precios de cada bar son comunes a toda la app.</Punto>
          <Punto emoji="✉️" titulo="Monta otro con quien quieras">Toca el nombre del grupo, arriba, para crear uno nuevo o invitar con un enlace o un QR.</Punto>
          <Punto emoji="🗺️" titulo="Mapa nuevo">Mira qué bares tienes cerca y añade uno directamente en el mapa.</Punto>
        </>}
        <button className="primary-btn" ref={sinSaltar} onClick={onClose}>Entendido</button>
        <button className="cancel-lnk" style={{ color: 'var(--gray-600)' }} onClick={onVerMapa}>Ver el mapa</button>
      </div>
    </div>
  )
}
