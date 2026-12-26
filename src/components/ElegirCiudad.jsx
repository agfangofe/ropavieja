import { useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MAX_CIUDAD, sugerirCiudades } from '../lib/ciudad'

const FILA = 46, MAXIMO = 4, HUECO = 4

// Campo de ciudad con un desplegable de las que encajan con lo escrito. Vale cualquier pueblo aunque no esté en la lista.
// El desplegable va por encima de todo (fuera de la ficha, que lo cortaría): ni empuja ni mueve lo que hay debajo.
export default function ElegirCiudad({ valor, onCambiar, id, etiqueta = 'Tu ciudad', placeholder = 'Escribe tu ciudad o pueblo', autoFocus }) {
  const [abierto, setAbierto] = useState(false)
  const [marcada, setMarcada] = useState(-1) // con las flechas del teclado
  const [sitio, setSitio] = useState(null)
  const campo = useRef(null)
  const lista = useId()
  const opciones = abierto ? sugerirCiudades(valor, MAXIMO).filter(c => c !== valor) : []
  const hay = opciones.length > 0

  // Debajo del campo o, si el teclado del móvil no deja sitio, encima. No depende de cuántas salgan, para que no cambie de lado al escribir
  useLayoutEffect(() => {
    if (!hay) return
    const vv = window.visualViewport
    const colocar = () => {
      const r = campo.current?.getBoundingClientRect()
      if (!r) return
      const arriba = vv?.offsetTop ?? 0, abajo = arriba + (vv?.height ?? window.innerHeight)
      const alto = FILA * MAXIMO + HUECO * 2
      const encima = abajo - r.bottom < alto && r.top - arriba > abajo - r.bottom
      setSitio({ left: r.left, width: r.width, top: encima ? r.top - HUECO : r.bottom + HUECO, transform: encima ? 'translateY(-100%)' : undefined })
    }
    colocar()
    window.addEventListener('scroll', colocar, true)
    window.addEventListener('resize', colocar)
    vv?.addEventListener('resize', colocar)
    vv?.addEventListener('scroll', colocar)
    // La ficha entra deslizándose: hasta que acaba, el campo no está en su sitio
    document.addEventListener('animationend', colocar)
    return () => {
      window.removeEventListener('scroll', colocar, true)
      window.removeEventListener('resize', colocar)
      vv?.removeEventListener('resize', colocar)
      vv?.removeEventListener('scroll', colocar)
      document.removeEventListener('animationend', colocar)
    }
  }, [hay])

  function elegir(c) {
    onCambiar(c)
    setAbierto(false)
    campo.current?.blur() // guarda el teclado del móvil y deja a la vista el botón
  }
  function alPulsar(e) {
    if (!hay) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = opciones.length
      setMarcada(m => e.key === 'ArrowDown' ? (m + 1) % n : (m <= 0 ? n : m) - 1)
    } else if (e.key === 'Enter' && opciones[marcada]) { e.preventDefault(); elegir(opciones[marcada]) }
    else if (e.key === 'Escape') { e.stopPropagation(); setAbierto(false) }
  }
  return (
    <>
      <input ref={campo} id={id} className="form-input" aria-label={etiqueta} placeholder={placeholder} maxLength={MAX_CIUDAD}
        role="combobox" aria-autocomplete="list" aria-expanded={hay} aria-controls={hay ? lista : undefined} aria-activedescendant={hay && marcada >= 0 ? `${lista}-${marcada}` : undefined}
        autoComplete="off" autoCorrect="off" spellCheck={false} autoFocus={autoFocus} value={valor}
        onChange={e => { setAbierto(true); setMarcada(-1); onCambiar(e.target.value) }} onKeyDown={alPulsar} onBlur={() => setAbierto(false)} />
      {hay && sitio && createPortal(
        <div id={lista} role="listbox" aria-label="Ciudades" style={{ position: 'fixed', zIndex: 400, ...sitio, background: 'var(--paper)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius)', boxShadow: '0 6px 24px rgba(26,25,22,.25)', overflow: 'hidden' }}>
          {opciones.map((c, i) => (
            // Sin quitar el foco al campo al tocar: si no, el desplegable se cerraría antes de elegir
            <div key={c} id={`${lista}-${i}`} role="option" aria-selected={i === marcada} onMouseDown={e => e.preventDefault()} onClick={() => elegir(c)}
              style={{ minHeight: FILA, display: 'flex', alignItems: 'center', padding: '0 14px', borderTop: i ? '1px solid var(--border)' : 'none', background: i === marcada ? 'var(--gray-100)' : 'none', color: 'var(--ink)', fontSize: 16, fontFamily: 'var(--font-body)', cursor: 'pointer' }}>{c}</div>
          ))}
        </div>, document.body)}
    </>
  )
}
