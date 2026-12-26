import { useState } from 'react'
import { MAX_CIUDAD, completarCiudad } from '../lib/ciudad'

// Campo de ciudad que se completa en la misma línea: lo que falta sale en gris detrás de lo escrito, sin mover nada.
// Vale lo que se ve, aunque se pulse el botón sin aceptarlo. Al borrar no se completa, así que se puede dejar otro pueblo.
export default function ElegirCiudad({ valor, onCambiar, id, etiqueta = 'Tu ciudad', placeholder = 'Escribe tu ciudad o pueblo', autoFocus }) {
  const [escrito, setEscrito] = useState(null) // lo tecleado; null = se enseña el valor tal cual
  const texto = escrito ?? valor
  const falta = escrito === null ? '' : valor.slice(escrito.length)
  const aceptar = () => setEscrito(null)

  function escribir(nuevo) {
    nuevo = nuevo.normalize('NFC')
    setEscrito(nuevo)
    onCambiar((nuevo.length > texto.length && completarCiudad(nuevo)) || nuevo)
  }
  function alPulsar(e) {
    if (!falta) return
    if (e.key === 'Enter' || (e.key === 'ArrowRight' && e.target.selectionStart === texto.length)) { e.preventDefault(); aceptar() }
  }
  return (
    <div style={{ position: 'relative' }}>
      <input id={id} className="form-input" aria-label={etiqueta} aria-autocomplete="inline" placeholder={placeholder} maxLength={MAX_CIUDAD}
        autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" autoFocus={autoFocus}
        value={texto} onChange={e => escribir(e.target.value)} onKeyDown={alPulsar} onClick={aceptar} onBlur={aceptar} />
      {falta && (
        <div className="form-input" aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'none', borderColor: 'transparent', pointerEvents: 'none', whiteSpace: 'pre', overflow: 'hidden', fontSize: 16, display: 'flex', alignItems: 'center' }}>
          <span style={{ visibility: 'hidden' }}>{texto}</span><span style={{ color: 'var(--gray-600)', opacity: .75 }}>{falta}</span>
        </div>
      )}
    </div>
  )
}
