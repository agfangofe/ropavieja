import { useState } from 'react'
import { MAX_CIUDAD, sugerirCiudades } from '../lib/ciudad'

// Campo de ciudad: propone al escribir, pero vale cualquier pueblo aunque no esté en la lista
export default function ElegirCiudad({ valor, onCambiar, id, etiqueta = 'Tu ciudad', placeholder = 'Escribe tu ciudad o pueblo', autoFocus }) {
  const [abierta, setAbierta] = useState(false)
  const opciones = abierta ? sugerirCiudades(valor).filter(c => c !== valor) : []
  return (
    <div onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setAbierta(false) }}>
      <input id={id} className="form-input" aria-label={etiqueta} placeholder={placeholder} maxLength={MAX_CIUDAD} autoComplete="off" autoCorrect="off" autoFocus={autoFocus}
        value={valor} onFocus={() => setAbierta(true)} onChange={e => { setAbierta(true); onCambiar(e.target.value) }} />
      {opciones.length > 0 && (
        <div role="group" aria-label="Ciudades" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {/* Sin quitar el foco al campo: si se cierra el teclado, los botones se mueven bajo el dedo */}
          {opciones.map(c => (
            <button key={c} type="button" onMouseDown={e => e.preventDefault()} onClick={() => { onCambiar(c); setAbierta(false) }}
              style={{ minHeight: 40, padding: '0 14px', borderRadius: 20, border: '1px solid var(--border-strong)', background: 'var(--gray-50)', color: 'var(--ink)', fontSize: 14, fontFamily: 'var(--font-body)', cursor: 'pointer' }}>{c}</button>
          ))}
        </div>
      )}
    </div>
  )
}
