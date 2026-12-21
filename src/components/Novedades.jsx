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
        <Punto emoji="🏆" titulo="El ranking, antes">La pantalla de inicio va más despejada. Para ordenar por precio o por visitas, toca «Mejor nota».</Punto>
        <Punto emoji="🔔" titulo="Avisos a tu gusto">Si te apuntas a una quedada y se cancela, te avisamos. Elige qué te llega al móvil en Perfil → Ajustes, que ahora está arriba.</Punto>
        <Punto emoji="🌙" titulo="Modo oscuro">Si tu móvil está en modo oscuro, Barrio también. Se cambia solo, según los ajustes de tu móvil.</Punto>
        <Punto emoji="📶" titulo="Sin cobertura, también">Si te quedas sin red, Barrio se abre igual y te enseña lo último que viste, con un aviso arriba. Para añadir o puntuar sí hace falta conexión.</Punto>
        <Punto emoji="↩️" titulo="Cerrar fichas, más fácil">Las fichas y los paneles se cierran arrastrando hacia abajo desde la parte de arriba (no hace falta acertar en la barrita). Y en Android, el botón atrás también los cierra.</Punto>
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
