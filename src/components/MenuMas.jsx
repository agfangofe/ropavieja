import { useEffect, useRef } from 'react'
import Icono from './Icono'

// Lo que ofrece el + de abajo, justo encima de él
export default function MenuMas({ onFoto, onBar, onClose }) {
  const primero = useRef(null)
  useEffect(() => {
    primero.current?.focus({ preventScroll: true })
    const tecla = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onClose])
  return (
    <div className="mas-fondo" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="mas-opciones" role="group" aria-label="Qué quieres añadir">
        <button type="button" ref={primero} onClick={onFoto}><Icono n="camara" size={26} solo /><b>Subir foto</b><small>Solo la ve el grupo</small></button>
        <button type="button" onClick={onBar}><Icono n="cerveza" size={26} solo /><b>Añadir un bar</b><small>¿Falta alguno?</small></button>
      </div>
    </div>
  )
}
