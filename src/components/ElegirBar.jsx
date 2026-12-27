import { useState } from 'react'
import Icono from './Icono'
import { mismoNombre } from '../lib/repetido'

const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// ¿En qué bar? Se escribe y se elige; si no está en la lista, se añade con ese nombre al publicar.
// valor: null | { id, name } | { nuevo: true, name, coords }
export default function ElegirBar({ bares, valor, onChange, disabled }) {
  const [texto, setTexto] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [sinPermiso, setSinPermiso] = useState(false)

  const q = limpio(texto)
  const lista = [...bares].sort((a, b) => a.name.localeCompare(b.name, 'es')).filter(b => limpio(b.name).includes(q) || mismoNombre(b.name, texto))
  const existe = bares.some(b => limpio(b.name) === q)
  const elegir = v => { onChange(v); setTexto(''); setAbierto(false); setSinPermiso(false) }

  function estoyAqui() {
    if (!navigator.geolocation) { setSinPermiso(true); return }
    setBuscando(true)
    navigator.geolocation.getCurrentPosition(
      p => { setBuscando(false); setSinPermiso(false); onChange({ ...valor, coords: { lat: p.coords.latitude, lng: p.coords.longitude } }) },
      () => { setBuscando(false); setSinPermiso(true) },
      { enableHighAccuracy: true, timeout: 8000 },
    )
  }

  if (valor) return (
    <div className="bar-elegido">
      <Icono n="pin" size={18} solo />
      <div style={{ flex: 1, minWidth: 0 }}>
        <b>{valor.name.trim()}</b>{valor.nuevo && <span className="bar-nuevo">Bar nuevo</span>}
        {valor.nuevo && (valor.coords
          ? <small style={{ color: 'var(--green)' }}>✓ Saldrá en el mapa donde estás ahora</small>
          : sinPermiso ? <small>Sin tu ubicación. Ponla luego en la ficha del bar.</small>
            : <button type="button" className="bar-aqui" disabled={disabled || buscando} onClick={estoyAqui}>{buscando ? 'Buscando…' : 'Estoy aquí: ponlo en el mapa'}</button>)}
      </div>
      <button type="button" className="bar-quitar" aria-label="Quitar el bar" disabled={disabled} onClick={() => elegir(null)}><Icono n="cerrar" size={16} solo /></button>
    </div>
  )

  return (
    <div style={{ marginBottom: 14 }}>
      <label className="subir-bar" style={{ marginBottom: 0 }}>
        <Icono n="pin" size={18} solo />
        <input aria-label="Bar" placeholder="¿En qué bar? (opcional)" value={texto} maxLength={80} autoComplete="off" disabled={disabled}
          onFocus={e => { setAbierto(true); const campo = e.currentTarget; setTimeout(() => campo.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300) }} // cuando ya ha salido el teclado
          onChange={e => { setTexto(e.target.value); setAbierto(true) }}
          onKeyDown={e => { if (e.key !== 'Enter' || !q) return; e.preventDefault(); const igual = bares.find(b => limpio(b.name) === q); elegir(igual || { nuevo: true, name: texto.trim() }) }} />
      </label>
      {abierto && (
        <div className="bar-lista">
          {lista.map(b => <button key={b.id} type="button" onClick={() => elegir({ id: b.id, name: b.name })}>{b.name.trim()}{b.barrio?.trim() && <small>{b.barrio}</small>}</button>)}
          {q && !existe && <button type="button" onClick={() => elegir({ nuevo: true, name: texto.trim() })}><b style={{ color: 'var(--red)' }}>+ Añadir «{texto.trim()}»</b><small>No está todavía</small></button>}
          {!q && <p>¿No está? Escribe su nombre y se añade.</p>}
        </div>
      )}
    </div>
  )
}
