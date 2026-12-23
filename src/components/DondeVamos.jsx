import { useState } from 'react'
import Icono from './Icono'
import Marcador from './Marcador'
import { quienQuiere } from '../lib/quiero'
import { distancia, grupoPrincipal, textoDistancia } from '../lib/geo'

// «¿Dónde vamos hoy?»: un bar al azar, pero cerca y que no esté mal puntuado.
// Los mejor puntuados salen más a menudo, y más aún los que alguien del grupo ha marcado con «Quiero ir».
// Los que aún no tienen nota también pueden salir.
const CERCA = 1500 // metros: unos 20 min a pie
const NOTA_MINIMA = 3

function ubicacion() {
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve(null)
    navigator.geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => resolve(null),
      { timeout: 6000, maximumAge: 600000 },
    )
  })
}

const gusta = b => b.avgScore == null ? 1 : Math.max(0.5, (b.avgScore - 2) ** 2) // 3 → 1, 4 → 4, 5 → 9
const peso = b => Math.max(gusta(b), b.favoritos?.length ? 4 : 0) * (1 + 3 * (b.favoritos?.length || 0)) // un pendiente sin nota cuenta como un 4

function sortear(lista, evitar) {
  const opciones = lista.length > 1 ? lista.filter(b => b.id !== evitar) : lista
  let r = Math.random() * opciones.reduce((s, b) => s + peso(b), 0)
  for (const b of opciones) { r -= peso(b); if (r <= 0) return b }
  return opciones[opciones.length - 1]
}

export default function DondeVamos({ bares, userId, onVerBar }) {
  const [res, setRes] = useState(null) // { bar, metros, aviso } | { vacio }
  const [buscando, setBuscando] = useState(false)

  async function tirar() {
    if (!bares.length) { setRes({ vacio: '¡Añade bares primero!' }); return }
    setBuscando(true)
    const yo = await ubicacion()
    setBuscando(false)
    const conSitio = bares.filter(b => b.lat != null && b.lng != null)
    let zona, aviso = null
    if (yo) {
      const cerca = r => conSitio.filter(b => distancia(yo, b) <= r)
      zona = cerca(CERCA)
      if (!zona.length) { zona = cerca(CERCA * 2); aviso = 'No hay nada a menos de 20 min: amplío un poco' }
      if (!zona.length) { zona = conSitio.length ? grupoPrincipal(conSitio, 3000) : bares; aviso = 'Estás lejos de vuestros bares: elijo entre los de la zona del grupo' }
    } else {
      zona = conSitio.length ? grupoPrincipal(conSitio, 3000) : bares
      aviso = 'Sin tu ubicación: elijo entre los bares de la zona'
    }
    const buenos = zona.filter(b => b.avgScore == null || b.avgScore >= NOTA_MINIMA)
    if (!buenos.length) { setRes({ vacio: 'Cerca solo hay bares con mala nota 😬' }); return }
    const bar = sortear(buenos, res?.bar?.id)
    setRes({ bar, metros: yo && bar.lat != null ? distancia(yo, bar) : null, aviso })
  }

  const enlace = { background: 'none', border: 'none', color: 'var(--red-dark)', fontSize: 13, fontWeight: 700, textDecoration: 'underline', cursor: 'pointer', padding: '8px 6px', fontFamily: 'var(--font-body)' }
  const nota = res?.bar?.avgScore != null ? `★ ${res.bar.avgScore.toFixed(1).replace('.', ',')}` : res?.bar ? 'Aún sin nota' : null
  return (
    <div style={{ padding: '12px 12px 0' }}>
      <button onClick={tirar} disabled={buscando} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, width: '100%', minHeight: 48, padding: '0 16px', borderRadius: 'var(--radius-lg)', background: 'var(--chrome)', border: '1px solid var(--border-strong)', color: 'var(--on-chrome)', fontFamily: 'var(--font-display)', cursor: 'pointer' }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}><Icono n="dados"/>¿Dónde vamos?</span>
        <span style={{ fontSize: 13, color: '#A9A59D' }}>{buscando ? 'Mirando cerca…' : 'Que decida el azar'}</span>
      </button>
      {res && (
        <div className="donde-result" style={{ marginTop: 8 }} aria-live="polite">
          {res.vacio ? <div className="donde-bar" style={{ fontSize: 14 }}>{res.vacio}</div> : <>
            <div style={{ fontSize: 12, color: 'var(--red)', marginBottom: 4, fontFamily: 'var(--font-display)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1 }}>El azar ha hablado</div>
            <div className="donde-bar" style={{ overflowWrap: 'break-word' }}>{res.bar.name?.trim()}</div>
            <div className="donde-sub">{[res.metros != null && res.metros < 20000 && textoDistancia(res.metros), nota].filter(Boolean).join(' · ')}</div>
            {quienQuiere(res.bar, userId) && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 13, fontWeight: 600, color: 'var(--red-dark)', marginTop: 4 }}><Marcador activo size={12} />{quienQuiere(res.bar, userId)}</div>}
            {res.aviso && <div style={{ fontSize: 12, color: 'var(--gray-600)', marginTop: 4 }}>{res.aviso}</div>}
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
              <button style={enlace} onClick={() => onVerBar(res.bar)}>Ver bar</button>
              <button style={enlace} onClick={tirar}><Icono n="dados"/>Otro</button>
            </div>
          </>}
        </div>
      )}
    </div>
  )
}
