import Foto from './Foto'
import IconoFavorito from './IconoFavorito'
import { porValoracion } from '../lib/ranking'
import Icono from './Icono'
import { useEffect, useMemo, useRef, useState } from 'react'
import { crearMapa, pinSuelto, Marker, ZOOM_CIUDAD } from '../lib/mapa'
import { buscarSitio, distancia, grupoPrincipal, textoDistancia } from '../lib/geo'
import { preciosDe } from '../lib/precio'
import { toast } from '../lib/ui'

const CSS = `
.mp{position:relative;flex:1;min-height:0;overflow:hidden;background:#F4F2EE}
.mp-lienzo{position:absolute!important;inset:0}
.mp .maplibregl-ctrl-bottom-left{bottom:var(--mp-abajo);transition:bottom .2s}
.mp button{font-family:var(--font-body)}
.mp-arriba{position:absolute;top:10px;left:0;right:0;z-index:5;pointer-events:none}
.mp-arriba>*{pointer-events:auto}
.mp-busca{margin:0 12px;display:flex;align-items:center;gap:8px;height:46px;padding:0 6px 0 16px;background:var(--paper);border-radius:23px;box-shadow:0 2px 10px rgba(26,25,22,.2)}
.mp-busca input{flex:1;min-width:0;border:none;background:none;outline:none;font-size:16px;color:var(--ink);font-family:var(--font-body)}
.mp-busca input::placeholder{color:var(--gray-600)}
.mp-busca button{width:36px;height:36px;border:none;background:none;font-size:16px;color:var(--gray-600);cursor:pointer}
.mp-result{margin:6px 12px 0;background:var(--paper);border-radius:16px;box-shadow:0 4px 16px rgba(26,25,22,.2);overflow:hidden auto;max-height:280px}
.mp-result button{display:block;width:100%;text-align:left;padding:11px 16px;border:none;border-bottom:1px solid var(--border);background:none;cursor:pointer;font-size:14px;color:var(--ink)}
.mp-result button:last-child{border-bottom:none}
.mp-result small{display:block;font-size:12px;color:var(--gray-600);margin-top:1px}
.mp-chips{display:flex;gap:6px;padding:8px 12px 10px;overflow-x:auto;scrollbar-width:none}
.mp-chips::-webkit-scrollbar,.mp-tarjetas::-webkit-scrollbar{display:none}
.mp-chips button{flex-shrink:0;height:34px;padding:0 13px;border:none;border-radius:17px;background:var(--paper);color:var(--ink);font-size:13px;font-weight:500;cursor:pointer;box-shadow:0 1px 5px rgba(26,25,22,.2)}
.mp-chips button.on{background:var(--ink);color:var(--paper)}
.mp-lado{position:absolute;right:12px;bottom:calc(var(--mp-abajo) + 12px);z-index:4;display:flex;flex-direction:column;gap:10px;transition:bottom .2s}
.mp-lado button{width:46px;height:46px;border-radius:50%;border:none;background:var(--paper);color:var(--ink);display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 2px 8px rgba(26,25,22,.25)}
.mp-lado button.on{color:#2F6FB5}
.mp-lado svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.mp-tarjetas{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;gap:10px;padding:6px 16px 28px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.mp-tarjeta{scroll-snap-align:center;flex:0 0 min(86%,360px);background:var(--paper);border-radius:18px;box-shadow:0 3px 14px rgba(26,25,22,.2);padding:10px;cursor:pointer}
.mp-tarjeta.sola{flex-basis:100%}
.mp-fila{display:flex;gap:12px;align-items:center}
.mp-foto{width:68px;height:68px;border-radius:12px;flex-shrink:0;object-fit:cover;background:var(--gray-100);display:flex;align-items:center;justify-content:center;font-size:28px}
.mp-info{flex:1;min-width:0}
.mp-nombre{display:flex;align-items:baseline;gap:8px;font-family:var(--font-display);font-weight:700;font-size:16px;color:var(--ink)}
.mp-nombre span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-nombre b{font-size:16px;white-space:nowrap}
.mp-dato{font-size:13px;color:var(--gray-600);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-acc{display:flex;gap:8px;margin-top:10px}
.mp-acc a,.mp-acc button{flex:1;height:38px;border-radius:12px;border:none;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;text-decoration:none;cursor:pointer;background:var(--gray-100);color:var(--ink);font-family:var(--font-body)}
.mp-acc .mp-fav{flex:0 0 46px;color:var(--gray-600)}.mp-acc .mp-fav.on{background:var(--red-light);color:var(--red)}
.mp-acc .pri{background:var(--red);color:#fff}
.mp-acc .hecho{background:var(--green-light);color:var(--green);cursor:default}
.mp-panel{position:absolute;left:12px;right:12px;bottom:28px;z-index:5;background:var(--paper);border-radius:18px;padding:14px;box-shadow:0 3px 14px rgba(26,25,22,.2);font-size:14px;color:var(--ink)}
.mp-panel p{font-size:13px;color:var(--gray-600);margin-top:2px}
/* El mapa es claro también con el tema oscuro: los pines llevan siempre los colores del claro */
.mp-pin{--ink:#1A1916;--green:#3A7D5B;cursor:pointer;display:flex;flex-direction:column;align-items:center}
.mp-pin .globo{min-width:38px;height:30px;padding:0 9px;border-radius:15px;background:var(--red);color:#fff;border:2px solid #fff;display:flex;align-items:center;justify-content:center;gap:4px;font-family:var(--font-body);font-weight:700;font-size:14px;box-shadow:0 2px 6px rgba(26,25,22,.35);transition:transform .15s;transform-origin:50% 130%}
.mp-pin .pico{width:0;height:0;border:6px solid transparent;border-top-color:var(--red);border-bottom:none;margin-top:-2px}
.mp-pin .rotulo{position:absolute;top:100%;margin-top:1px;font-family:var(--font-body);font-size:12px;font-weight:600;color:var(--ink);white-space:nowrap;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 3px #fff,0 0 3px #fff;pointer-events:none}
.mp-pin.visto .globo{background:var(--green)}.mp-pin.visto .pico{border-top-color:var(--green)}
.mp-pin.sel{z-index:3}
.mp-pin.sel .globo{background:var(--ink);transform:scale(1.2)}.mp-pin.sel .pico{border-top-color:var(--ink)}
.mp-lejos .mp-pin:not(.sel) .rotulo{display:none}
.mp-yo{width:18px;height:18px;border-radius:50%;background:#2F7DE1;border:3px solid #fff;box-shadow:0 0 0 8px rgba(47,125,225,.18),0 1px 4px rgba(0,0,0,.35)}
@media (prefers-reduced-motion:reduce){.mp *{transition:none!important}}
`

const FILTROS = [
  ['todos', 'Todos', () => true],
  ['probar', 'Por probar', b => !b.visto],
  ['fav', <><IconoFavorito activo size={12} /> Favoritos</>, b => b.isFav],
  ['top', '★ 4 o más', b => b.avgScore >= 4],
  ['vermut', <><Icono n="vermut"/>Con vermut</>, b => !!b.precio_vermut],
]
const CERCA = 25000 // metros: los bares de una ciudad y sus alrededores
const nota = bar => bar.avgScore ? bar.avgScore.toFixed(1).replace('.', ',') : null
const limpio = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const comoLlegar = bar => `https://www.google.com/maps/dir/?api=1&destination=${bar.lat},${bar.lng}`

// Mismo dibujo que IconoFavorito, para los pines (que no son de React)
const MARCADOR = '<svg width="11" height="13" viewBox="4 2 16 20" fill="currentColor" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/></svg>'

function elementoPin(bar) {
  const el = document.createElement('div')
  const poner = (clase, texto) => { const d = document.createElement('div'); d.className = clase; d.textContent = texto; el.append(d) }
  poner('globo', nota(bar) || '🍺')
  if (bar.isFav) el.firstChild.insertAdjacentHTML('afterbegin', MARCADOR)
  poner('pico', '')
  poner('rotulo', bar.name.trim())
  return el
}

export default function MapaReal({ bares, onAddBar, onCheckin, onToggleFav, localCheckins, onBarClick, centro }) {
  const caja = useRef(null)
  const mapa = useRef(null)
  const pines = useRef({})
  const pinNuevo = useRef(null)
  const pinYo = useRef(null)
  const carril = useRef(null)
  const encuadrado = useRef(null) // desde dónde se abrió: null | 'ciudad' | 'yo'
  const tocado = useRef(false) // en cuanto se toca el mapa o los filtros, ya no se mueve solo
  const gps = useRef(null)
  const irAMi = useRef(false)
  const [listo, setListo] = useState(false)
  const [fallo, setFallo] = useState(false)
  const [sel, setSel] = useState(null)
  const [filtro, setFiltro] = useState('todos')
  const [texto, setTexto] = useState('')
  const [sitios, setSitios] = useState(null) // null | 'buscando' | [...]
  const [yo, setYo] = useState(null)
  const [nuevo, setNuevo] = useState(null) // null | {} (esperando toque) | { lat, lng }

  const conSitio = useMemo(() => bares
    .filter(b => b.lat != null && b.lng != null)
    .map(b => ({ ...b, visto: b.userVisited || !!localCheckins?.[b.id], metros: yo ? distancia(yo, b) : null })), [bares, localCheckins, yo])
  const enCiudad = b => !!centro && distancia(centro, b) < CERCA // los de tu ciudad, primero
  const visibles = useMemo(() => conSitio
    .filter(FILTROS.find(f => f[0] === filtro)[2])
    .sort((a, b) => yo ? a.metros - b.metros : enCiudad(b) - enCiudad(a) || porValoracion(a, b)), [conSitio, filtro, yo, centro?.lat, centro?.lng])
  const sinSitio = bares.length - conSitio.length

  // Los manejadores del mapa se registran una vez; aquí leen siempre lo último
  const ahora = useRef({})
  useEffect(() => { ahora.current = { nuevo, sel, visibles } })

  // ── Mapa ──
  useEffect(() => {
    let m
    try { m = crearMapa(caja.current, centro ? { center: [centro.lng, centro.lat], zoom: ZOOM_CIUDAD } : {}) } catch (e) { console.error(e); setFallo(true); return }
    mapa.current = m
    const alZoom = () => caja.current?.classList.toggle('mp-lejos', m.getZoom() < 14)
    alZoom()
    m.on('zoom', alZoom)
    m.on('click', e => {
      setSitios(null)
      document.activeElement?.blur?.()
      if (ahora.current.nuevo) setNuevo({ lat: e.lngLat.lat, lng: e.lngLat.lng })
      else setSel(null)
    })
    // Mantener pulsado suelta un pin, como en Google Maps
    let pulsacion
    const soltar = () => clearTimeout(pulsacion)
    m.on('touchstart', e => {
      soltar()
      if (e.points.length === 1 && !e.originalEvent.target.closest?.('.maplibregl-marker')) {
        pulsacion = setTimeout(() => { navigator.vibrate?.(15); setNuevo({ lat: e.lngLat.lat, lng: e.lngLat.lng }) }, 550)
      }
    })
    ;['touchend', 'touchcancel', 'move', 'zoomstart'].forEach(ev => m.on(ev, soltar))
    m.on('contextmenu', e => setNuevo({ lat: e.lngLat.lat, lng: e.lngLat.lng }))
    setListo(true)

    // Si ya dio permiso otras veces, se le sitúa sin preguntar
    navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && mapa.current === m) seguirme() }).catch(() => {})

    return () => {
      soltar()
      if (gps.current != null) navigator.geolocation.clearWatch(gps.current)
      gps.current = null
      m.remove()
      mapa.current = null; pines.current = {}; pinNuevo.current = null; pinYo.current = null; encuadrado.current = null; tocado.current = false
    }
  }, [])

  const abajo = nuevo ? 144 : visibles.length ? 170 : 110
  const margen = { top: 160, bottom: abajo + 20, left: 50, right: 50 }

  function encuadrar(lista, duration = 600, radio) {
    const g = grupoPrincipal(lista, radio)
    if (!g.length) return
    const lats = g.map(b => b.lat), lngs = g.map(b => b.lng)
    mapa.current.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: margen, maxZoom: 16, duration })
  }

  useEffect(() => {
    // Se abre donde estás, si hay permiso; si no, en tu ciudad; y si no la has puesto, en los bares del grupo
    if (!listo || tocado.current || encuadrado.current === 'yo') return
    if (!yo && (centro === undefined || encuadrado.current)) return
    const p = yo || centro
    const cerca = p ? conSitio.filter(b => distancia(p, b) < CERCA) : conSitio
    if (cerca.length) encuadrar(cerca, 0, 3000) // en el barrio, con las notas legibles
    else if (p) mapa.current.jumpTo({ center: [p.lng, p.lat], zoom: ZOOM_CIUDAD })
    if (conSitio.length) encuadrado.current = yo ? 'yo' : 'ciudad' // sin bares aún, se repite cuando lleguen
  }, [listo, conSitio, yo, centro?.lat, centro?.lng, centro === undefined])

  // ── Pines ──
  useEffect(() => {
    const m = mapa.current
    if (!listo || !m) return
    Object.values(pines.current).forEach(p => p.remove())
    pines.current = {}
    visibles.forEach(bar => {
      const el = elementoPin(bar)
      el.className = `mp-pin${bar.visto ? ' visto' : ''}${bar.id === ahora.current.sel ? ' sel' : ''}`
      el.setAttribute('role', 'button')
      el.setAttribute('aria-label', bar.isFav ? `${bar.name}, en tus favoritos` : bar.name)
      el.addEventListener('click', e => { e.stopPropagation(); if (!ahora.current.nuevo) elegir(bar.id) })
      pines.current[bar.id] = new Marker({ element: el, anchor: 'bottom' }).setLngLat([bar.lng, bar.lat]).addTo(m)
    })
  }, [listo, visibles])

  useEffect(() => {
    Object.entries(pines.current).forEach(([id, p]) => p.getElement().classList.toggle('sel', id === String(sel)))
  }, [sel])

  // ── Tarjetas sincronizadas con el mapa ──
  function centrarTarjeta(id, behavior = 'smooth') {
    const c = carril.current, t = c?.querySelector(`[data-bar="${id}"]`)
    if (t) c.scrollTo({ left: t.offsetLeft - (c.clientWidth - t.offsetWidth) / 2, behavior })
  }
  function volar(bar) {
    const m = mapa.current
    m?.easeTo({ center: [bar.lng, bar.lat], zoom: Math.max(m.getZoom(), 15.5), offset: [0, (120 - abajo) / 2], duration: 500 })
  }
  function elegir(id) {
    const bar = ahora.current.visibles.find(b => b.id === id)
    if (!bar) return
    setSel(id)
    volar(bar)
    centrarTarjeta(id)
  }
  const pausa = useRef()
  const callar = useRef(false) // ignora el deslizamiento que provocan los filtros
  function alDeslizar() {
    clearTimeout(pausa.current)
    pausa.current = setTimeout(() => {
      const c = carril.current
      if (callar.current) { callar.current = false; return }
      if (!c) return
      // Al reordenarse por cercanía el carril se mueve solo: no es que hayan elegido una tarjeta
      if (!tocado.current) { c.scrollTo({ left: 0 }); return }
      const medio = c.scrollLeft + c.clientWidth / 2
      const t = [...c.children].reduce((a, b) => Math.abs(b.offsetLeft + b.offsetWidth / 2 - medio) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - medio) ? b : a)
      const bar = ahora.current.visibles.find(b => String(b.id) === t.dataset.bar)
      if (bar && bar.id !== ahora.current.sel) { setSel(bar.id); volar(bar) }
    }, 140)
  }
  useEffect(() => () => clearTimeout(pausa.current), [])
  // Si cambia el orden (al saber dónde estás), la tarjeta elegida sigue a la vista
  const orden = visibles.map(b => b.id).join()
  useEffect(() => { if (sel) centrarTarjeta(sel, 'auto') }, [orden])

  function filtrar(id) {
    setFiltro(id)
    setSel(null)
    if (carril.current?.scrollLeft) { callar.current = true; carril.current.scrollTo({ left: 0 }) }
    const lista = conSitio.filter(FILTROS.find(f => f[0] === id)[2])
    if (lista.length) encuadrar(lista)
  }

  // ── Mi ubicación ──
  function seguirme() {
    if (gps.current != null) return
    gps.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const p = { lat: coords.latitude, lng: coords.longitude }
        const m = mapa.current
        if (!m) return
        if (!pinYo.current) {
          const el = document.createElement('div')
          el.className = 'mp-yo'
          pinYo.current = new Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(m)
        } else pinYo.current.setLngLat([p.lng, p.lat])
        // Las distancias solo se recalculan al moverse de verdad
        setYo(antes => antes && distancia(antes, p) < 25 ? antes : p)
        if (irAMi.current) { irAMi.current = false; m.flyTo({ center: [p.lng, p.lat], zoom: 15.5, duration: 900 }) }
      },
      err => {
        if (err.code === 1) { navigator.geolocation.clearWatch(gps.current); gps.current = null }
        if (irAMi.current) toast(err.code === 1 ? 'Activa el permiso de ubicación para verte en el mapa' : 'No encuentro tu ubicación', 'error')
        irAMi.current = false
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 12000 },
    )
  }
  function dondeEstoy() {
    if (!navigator.geolocation) return toast('Tu navegador no da la ubicación', 'error')
    if (pinYo.current) { mapa.current.flyTo({ center: pinYo.current.getLngLat(), zoom: 15.5, duration: 900 }); return }
    irAMi.current = true
    seguirme()
  }

  // ── Buscador ──
  const q = limpio(texto)
  const encontrados = q ? conSitio.filter(b => limpio(b.name).includes(q)).slice(0, 5) : []
  async function buscar() {
    if (!q) return
    setSitios('buscando')
    try {
      const c = mapa.current.getCenter()
      setSitios(await buscarSitio(texto.trim(), { lat: c.lat, lng: c.lng }))
    } catch (e) { console.error(e); setSitios(null); toast('No se pudo buscar. Prueba otra vez', 'error') }
  }
  function cerrarBusqueda() { setTexto(''); setSitios(null); document.activeElement?.blur?.() }
  function verBar(bar) {
    cerrarBusqueda()
    setNuevo(null)
    setFiltro('todos')
    setTimeout(() => elegir(bar.id), 60)
  }

  // ── Añadir un bar ──
  useEffect(() => {
    const m = mapa.current
    if (nuevo?.lat == null || !m) { pinNuevo.current?.remove(); pinNuevo.current = null; return }
    if (pinNuevo.current) pinNuevo.current.setLngLat([nuevo.lng, nuevo.lat])
    else pinNuevo.current = pinSuelto(m, nuevo, setNuevo)
  }, [nuevo])

  return (
    <div className="mp" style={{ '--mp-abajo': `${abajo}px` }} onPointerDownCapture={() => { tocado.current = true }} onWheelCapture={() => { tocado.current = true }} onKeyDownCapture={() => { tocado.current = true }}>
      <style>{CSS}</style>
      <div ref={caja} className="mp-lienzo" />
      {fallo && <div className="empty-state" style={{ paddingTop: 140, position: 'relative' }}><div className="title">Este navegador no puede mostrar el mapa</div><div>Desliza las tarjetas de abajo para ver los bares</div></div>}

      <div className="mp-arriba">
        <form className="mp-busca" onSubmit={e => { e.preventDefault(); encontrados.length === 1 && !sitios ? verBar(encontrados[0]) : buscar() }}>
          <input type="text" enterKeyHint="search" aria-label="Buscar un bar o una calle" placeholder="Busca un bar o una calle" value={texto} onChange={e => { setTexto(e.target.value); setSitios(null) }} />
          {texto && <button type="button" aria-label="Borrar" onClick={cerrarBusqueda}><Icono n="cerrar" size={16} solo/></button>}
        </form>
        {q ? (
          <div className="mp-result">
            {encontrados.map(b => <button key={b.id} onClick={() => verBar(b)}>🍺 {b.name}<small>{[nota(b) && `★ ${nota(b)}`, b.metros != null && textoDistancia(b.metros)].filter(Boolean).join(' · ')}</small></button>)}
            {sitios === null && <button onClick={buscar}>Buscar «{texto.trim()}» en el mapa<small>Calles, plazas y otros sitios</small></button>}
            {sitios === 'buscando' && <button disabled>Buscando…</button>}
            {Array.isArray(sitios) && (sitios.length
              ? sitios.map((s, i) => <button key={i} onClick={() => { cerrarBusqueda(); setSel(null); mapa.current?.flyTo({ center: [s.lng, s.lat], zoom: 16, duration: 900 }) }}><Icono n="pin"/>{s.titulo}<small>{s.detalle}</small></button>)
              : <button disabled>No encontré nada con ese nombre</button>)}
          </div>
        ) : (
          <div className="mp-chips">
            {FILTROS.map(([id, rotulo]) => <button key={id} className={filtro === id ? 'on' : ''} aria-pressed={filtro === id} onClick={() => filtrar(id)}>{rotulo}</button>)}
          </div>
        )}
      </div>

      <div className="mp-lado">
        {!nuevo && <button aria-label="Añadir un bar en el mapa" onClick={() => { setSel(null); setNuevo({}) }}><svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0112 2.5a7 7 0 017 7C19 14.8 12 21 12 21zM12 6.5v6M9 9.5h6" /></svg></button>}
        <button aria-label="Ver dónde estoy" className={yo ? 'on' : ''} onClick={dondeEstoy}><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6.5" /><circle cx="12" cy="12" r="2" fill="currentColor" /><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" /></svg></button>
      </div>

      {nuevo ? (
        <div className="mp-panel">
          <b>{nuevo.lat == null ? 'Toca dónde está el bar' : '¿Está aquí el bar?'}</b>
          <p>{nuevo.lat == null ? 'Acércate todo lo que puedas para afinar' : 'Arrastra el pin si hace falta'}</p>
          <div className="mp-acc">
            <button onClick={() => setNuevo(null)}>Cancelar</button>
            {nuevo.lat != null && <button className="pri" onClick={() => { onAddBar(nuevo); setNuevo(null) }}>Añadir bar aquí</button>}
          </div>
        </div>
      ) : visibles.length ? (
        <div className="mp-tarjetas" ref={carril} onScroll={alDeslizar}>
          {visibles.map(bar => (
            <div key={bar.id} data-bar={bar.id} className={`mp-tarjeta${visibles.length === 1 ? ' sola' : ''}`} onClick={() => onBarClick(bar)}>
              <div className="mp-fila">
                {bar.image_url ? <Foto mini className="mp-foto" src={bar.image_url} alt="" loading="lazy" /> : <div className="mp-foto">🍺</div>}
                <div className="mp-info">
                  <div className="mp-nombre"><span>{bar.name}</span><b>{nota(bar) ? `★ ${nota(bar)}` : 'Sin nota'}</b></div>
                  <div className="mp-dato">{preciosDe(bar).map(p => `${p.nombre} ${p.texto}`).join(' · ') || 'Sin precios'}</div>
                  <div className="mp-dato">{bar.metros != null ? textoDistancia(bar.metros) : `${bar.reviewCount} ${bar.reviewCount === 1 ? 'opinión' : 'opiniones'}`}</div>
                </div>
              </div>
              <div className="mp-acc" onClick={e => e.stopPropagation()}>
                <a className="pri" href={comoLlegar(bar)} target="_blank" rel="noreferrer">Cómo llegar</a>
                {bar.visto ? <button className="hecho" disabled>✓ Estuviste</button> : <button onClick={() => onCheckin(bar.id)}>Estuve aquí</button>}
                <button className={`mp-fav${bar.isFav ? ' on' : ''}`} aria-pressed={bar.isFav} aria-label={`${bar.isFav ? 'Quitar de' : 'Añadir a'} favoritos: ${bar.name}`} onClick={() => onToggleFav(bar.id, bar.isFav)}><IconoFavorito activo={bar.isFav} /></button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mp-panel">
          <b>{bares.length ? 'Ningún bar con este filtro' : 'Aún no hay bares'}</b>
          <p>{sinSitio ? `${sinSitio} sin ubicación en el mapa` : bares.length ? 'Prueba con otro filtro' : 'Añade el primero con el botón del pin'}</p>
        </div>
      )}
    </div>
  )
}
