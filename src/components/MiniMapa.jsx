import { useEffect, useRef, useState } from 'react'
import { crearMapa, pinSuelto, ZOOM_CIUDAD } from '../lib/mapa'

// Mapa pequeño del formulario: toca o arrastra el pin para situar el bar.
export default function MiniMapa({ onLocationPick, initialCoords, centro }) {
  const caja = useRef(null)
  const mapa = useRef(null)
  const pin = useRef(null)
  const elegir = useRef(onLocationPick)
  const [fallo, setFallo] = useState(false)
  useEffect(() => { elegir.current = onLocationPick })

  useEffect(() => {
    let m
    try { m = crearMapa(caja.current, initialCoords ? { center: [initialCoords.lng, initialCoords.lat], zoom: 16.5 } : centro ? { center: [centro.lng, centro.lat], zoom: ZOOM_CIUDAD } : {}) }
    catch (e) { console.error(e); setFallo(true); return }
    m.on('click', e => elegir.current({ lat: e.lngLat.lat, lng: e.lngLat.lng }))
    mapa.current = m
    return () => { m.remove(); mapa.current = null; pin.current = null }
  }, [])

  const { lat, lng } = initialCoords || {}
  // La ciudad puede llegar con el mapa ya abierto; si ya hay un pin o se ha movido, no se toca
  useEffect(() => {
    const m = mapa.current
    if (m && centro && lat == null && m.getZoom() < 6) m.jumpTo({ center: [centro.lng, centro.lat], zoom: ZOOM_CIUDAD })
  }, [centro?.lat, centro?.lng])

  useEffect(() => {
    const m = mapa.current
    if (!m || lat == null) return
    if (pin.current) pin.current.setLngLat([lng, lat])
    else pin.current = pinSuelto(m, { lat, lng }, p => elegir.current(p))
    // Solo se mueve si el punto viene de fuera (búsqueda o GPS) y no se ve bien
    if (!m.getBounds().contains([lng, lat]) || m.getZoom() < 15) m.easeTo({ center: [lng, lat], zoom: Math.max(m.getZoom(), 16.5) })
  }, [lat, lng])

  if (fallo) return <div style={{ padding: 16, fontSize: 13, color: 'var(--gray-600)', textAlign: 'center' }}>Este navegador no puede mostrar el mapa. Usa el buscador de arriba.</div>
  return <div ref={caja} style={{ height: 220, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border-strong)' }} />
}
