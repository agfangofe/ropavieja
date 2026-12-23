import { useCallback, useEffect, useRef, useState } from 'react'
import Icono from './Icono'
import { MAX_TIROS, compartirTiros, crearJuego, diaDeHoy, formatoMm, guardarTiro, leerTiros, mejorTiro, retoDe, tablaDeHoy, textoParaCompartir } from '../lib/doble'
import { reportarError } from '../lib/errores'
import { toast } from '../lib/ui'
import { useAlVolver } from '../hooks/useAlVolver'

const CSS = `
.td{position:fixed;inset:0;z-index:150;max-width:480px;margin:0 auto;display:flex;flex-direction:column;background:var(--pared);color:#FDFCFA;font-family:var(--font-body);overflow:hidden;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.td button{font-family:inherit;color:inherit;border:none;background:none;cursor:pointer}
.td{outline:none}
.td :focus-visible{outline-color:#FDFCFA}
.td-top{display:flex;align-items:center;justify-content:space-between;padding:12px 16px 0;position:relative;z-index:1}
.td h1{font-family:var(--font-brand);font-weight:800;font-size:clamp(18px,6vw,28px);line-height:1.05;white-space:nowrap;letter-spacing:-.8px}
.td .td-x{width:44px;height:44px;border-radius:50%;background:var(--canto);display:grid;place-items:center}
.td-quedan{position:absolute;left:16px;top:64px;z-index:1;display:flex;gap:6px;pointer-events:none}
.td-quedan svg{width:24px;height:32px}
.td-escena{flex:1;min-height:0;touch-action:none;cursor:pointer}
.td-escena svg{width:100%;height:100%;display:block;overflow:visible}
.td-pie{background:#1A1916;padding:14px 16px 18px;position:relative;z-index:1}
.td-res{min-height:66px;text-align:center}
.td-res b{display:block;font-size:22px;line-height:1.2}
.td-res span{font-size:15px;color:#D8D4CC}
.td .td-tirar{width:100%;min-height:64px;border-radius:18px;background:#F4B63F;color:#1A1916;font-weight:700;font-size:18px;touch-action:none;margin-top:10px}
.td.tira .td-tirar{background:#FDFCFA;transform:scale(.98)}
.td .td-tirar[aria-disabled=true]{background:#3A3833;color:#D8D4CC;cursor:default}
.td .td-ver{width:100%;min-height:44px;margin-top:8px;font-weight:600;font-size:15px;text-decoration:underline;text-underline-offset:4px}
.td-maneta{transform-box:fill-box;transform-origin:50% 100%;transition:transform .12s}
.td.tira .td-maneta{transform:rotate(-24deg)}
.td-botella{transform:translate(192px,148px) rotate(9deg);transition:transform .15s}
.td.tira .td-botella{transform:translate(192px,148px) rotate(-32deg)}
.td-chorro{opacity:0}.td.tira .td-chorro{opacity:1}
.td-burbujas circle{animation:tdSube 1.6s linear infinite}
@keyframes tdSube{to{transform:translateY(-70px);opacity:0}}
.td-derrame{opacity:0}.td.fuera .td-derrame{opacity:1}
.td-gota{stroke-dasharray:260;stroke-dashoffset:260}.td.fuera .td-gota{stroke-dashoffset:0;transition:stroke-dashoffset .7s ease-in}
.td-charco{transform:scaleX(0);transform-box:fill-box;transform-origin:center}.td.fuera .td-charco{transform:scaleX(1);transition:transform .6s .4s ease-out}
.td-nota{font-size:14px;color:var(--gray-600);margin:-10px 0 12px}
.td-fin{margin:-6px 0 14px;font-size:16px;color:var(--ink)}
.td-fin b{display:block;font-family:var(--font-display);font-size:30px;line-height:1.15;font-variant-numeric:tabular-nums}
.td-volver{width:100%;min-height:44px;margin-top:8px;border:none;background:none;color:var(--gray-600);font-family:var(--font-body);font-size:15px;font-weight:600;cursor:pointer}
.td-tabla{list-style:none;margin-bottom:16px}
.td-tabla li{display:flex;align-items:center;gap:12px;padding:11px 10px;border-top:1px solid var(--border);font-weight:600;color:var(--ink)}
.td-tabla li.yo{background:var(--red-light);border-radius:var(--radius);border-color:transparent}
.td-tabla i{font-style:normal;width:22px;color:var(--gray-600)}
.td-tabla span{flex:1;min-width:0;overflow-wrap:anywhere}
.td-tabla b{font-size:18px;font-variant-numeric:tabular-nums}
@media(max-height:560px){.td-res{min-height:48px}.td-res b{font-size:18px}.td .td-tirar{min-height:52px;margin-top:6px}.td .td-ver{margin-top:0}.td-pie{padding:8px 16px}}
`

const elogio = mm => mm === 0 ? 'Clavado' : mm <= 1 ? 'Ni el camarero' : mm <= 3 ? 'Bien tirado' : mm <= 8 ? 'Se deja beber' : mm <= 25 ? 'Te han puesto poco' : 'Eso es un corto'

function Dibujo({ vermut }) {
  return (
    <svg viewBox="0 0 360 450" aria-hidden="true">
      <defs>
        <linearGradient id="td-cerveza" x1="0" x2="1"><stop stopColor="#F9C750" /><stop offset=".6" stopColor="#EFA52B" /><stop offset="1" stopColor="#D98A1C" /></linearGradient>
        <linearGradient id="td-vermut" x1="0" x2="1"><stop stopColor="#B5431D" /><stop offset="1" stopColor="#7A2410" /></linearGradient>
        <linearGradient id="td-metal" x1="0" x2="1"><stop stopColor="#fff" /><stop offset=".45" stopColor="#D3D0CA" /><stop offset="1" stopColor="#8F8A82" /></linearGradient>
        <clipPath id="td-vaso"><path data-n="recorte" /></clipPath>
      </defs>
      <path d="M-900 408H1300V1400H-900z" style={{ fill: 'var(--barra)' }} /><path d="M-900 408H1300V420H-900z" style={{ fill: 'var(--canto)' }} />
      <ellipse className="td-charco" data-n="charco" cy="415" ry="9" />
      {vermut ? (
        <g className="td-botella">
          <path d="M0-9H62q16 0 26-14t26-14H226q10 0 10 10V27q0 10-10 10H114q-16 0-26-14T62 9H0z" fill="#1A1916" /><path d="M0-11h16v22H0z" fill="#D94F3D" />
          <path d="M128-37h74v74h-74z" fill="#FDFCFA" /><circle cx="165" r="19" fill="#D94F3D" />
          <path d="M72-7q16-2 28-18" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <path d="M262 408V96q0-14 14-14h16q14 0 14 14v312z" fill="url(#td-metal)" /><path d="M252 396h64v12h-64z" fill="#8F8A82" />
          <path d="M266 88H196q-24 0-24 22v18h17v-12q0-8 9-8h68z" fill="url(#td-metal)" /><path d="M169 126h23v9h-23z" fill="#8F8A82" />
          <g className="td-maneta"><path d="M279 84l-7-62q0-14 12-14t12 14l-7 62z" fill="#1A1916" /><circle cx="284" cy="24" r="5" fill="#D94F3D" /></g>
        </g>
      )}
      <path data-n="cristal" fill="#fff" fillOpacity=".2" />
      <g clipPath="url(#td-vaso)">
        <rect data-n="cerveza" x="60" width="260" fill={`url(#${vermut ? 'td-vermut' : 'td-cerveza'})`} />
        <g className="td-burbujas" data-n="burbujas" fill="#fff" fillOpacity=".6">
          {[[158, 0], [172, .5], [190, .9], [203, .3], [181, 1.2]].map(([x, d]) => <circle key={x} cx={x} cy="396" r="2.5" style={{ animationDelay: `-${d}s` }} />)}
        </g>
        <path data-n="espuma" fill="#FFF7E6" />
      </g>
      <path className="td-chorro" data-n="chorro" fill={vermut ? '#A83B1A' : '#F4B63F'} />
      <g data-n="hielos">
        {[0, 1, 2].map(i => (
          <g key={i} style={{ display: 'none' }}>
            <rect width="46" height="46" rx="9" fill="#fff" fillOpacity=".5" stroke="#fff" strokeOpacity=".9" strokeWidth="2.5" />
            <path d="M10 30V13q0-3 3-3h12" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <path data-n="brillo" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" />
      <path data-n="borde" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <g className="td-derrame">
        <path data-n="copete" />
        <path className="td-gota" data-n="gota1" fill="none" strokeWidth="13" strokeLinecap="round" /><path className="td-gota" data-n="gota2" fill="none" strokeWidth="9" strokeLinecap="round" />
      </g>
      {vermut && <g data-n="naranja"><circle r="25" fill="#F08A24" /><circle r="20" fill="#FFD9A0" /><circle r="17" fill="#F7A53C" /><path d="M0-17V17M-15-8L15 8M-15 8L15-8" stroke="#FFD9A0" strokeWidth="2.5" /></g>}
      <path data-n="raya" stroke="#1A1916" strokeWidth="3" strokeDasharray="7 5" />
      <text data-n="rotulo" textAnchor="end" fontSize="17" fontWeight="700" fill="#fff">Hasta aquí</text>
    </svg>
  )
}

function Vasito({ tiro, vermut }) {
  const derramado = tiro && tiro.mm == null
  return (
    <svg viewBox="0 0 24 32" aria-hidden="true">
      {tiro && !derramado && <><path d="M4 9h16l-3 20H7z" fill={vermut ? '#A83B1A' : '#F4B63F'} />{!vermut && <path d="M4 5h16v6H4z" fill="#FFF7E6" />}</>}
      <path d="M3 3l4 26h10l4-26" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" opacity={derramado ? .5 : 1} />
      {derramado && <path d="M7 10l10 11M17 10L7 21" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />}
    </svg>
  )
}

// El minijuego escondido. No se anuncia en Novedades ni en ningún sitio: se descubre tocando el logo.
export default function TirarDoble({ grupo, userId, onClose }) {
  const [dia, setDia] = useState(diaDeHoy)
  const [tiros, setTiros] = useState(null) // los de hoy de todo el grupo; null = cargando
  const [estado, setEstado] = useState('listo') // listo, tira, cae, visto, fuera
  const [mensaje, setMensaje] = useState(null)
  const [verTabla, setVerTabla] = useState(false)
  const [error, setError] = useState(false)
  const reto = retoDe(dia)
  const pantalla = useRef(null), escena = useRef(null), boton = useRef(null), juego = useRef(null), guardando = useRef(false), falloAlGuardar = useRef(false)

  const cargar = useCallback(async () => {
    if (guardando.current) return // al acabar de guardar se vuelve a pedir
    try { setTiros(await leerTiros(dia, grupo.ids)); setError(false) }
    catch (e) { console.error(e); setError(true) }
  }, [dia, grupo.ids])
  useEffect(() => { cargar() }, [cargar])
  // Si se quedó abierto y ya es otro día, tocan tiros nuevos
  const mirarDia = () => {
    const hoy = diaDeHoy()
    if (hoy === dia) return false
    setDia(hoy); setTiros(null); setMensaje(null); setEstado('listo')
    return true
  }
  useAlVolver(() => { if (!mirarDia()) cargar() })

  const mios = (tiros || []).filter(t => t.user_id === userId)
  const mejor = mejorTiro(mios)
  const acabado = mios.length >= MAX_TIROS
  const tabla = tablaDeHoy(grupo.miembros, tiros || [])
  const puesto = tabla.findIndex(f => f.id === userId) + 1

  // Gastados los tres, se pasa solo a la tabla: tras ver el resultado del último, o nada más abrir si ya no quedaban
  const reposo = estado === 'listo' || estado === 'visto' || estado === 'fuera'
  const recienAcabado = estado !== 'listo'
  useEffect(() => {
    if (!acabado || !reposo) return
    const t = setTimeout(() => setVerTabla(true), recienAcabado ? 1800 : 0)
    return () => clearTimeout(t)
  }, [acabado, reposo, recienAcabado])

  const compartir = async () => {
    const r = await compartirTiros(textoParaCompartir(mios, reto, puesto))
    if (r === 'copiado') toast('Copiado: pégalo donde quieras')
    else if (r === 'fallo') toast('No se pudo compartir', 'error')
  }

  const alSoltar = async mm => {
    if (mm === undefined) { setEstado('listo'); setMensaje(['No vale un toque', 'Deja el dedo puesto hasta que se llene.']); return }
    const nuevo = { user_id: userId, n: mios.length + 1, mm }
    setEstado('cae')
    setTiros(ts => [...(ts || []), nuevo])
    guardando.current = true
    falloAlGuardar.current = false
    try { await guardarTiro(mm) }
    catch (e) {
      reportarError(e, 'guardar tiro')
      setTiros(ts => (ts || []).filter(t => t !== nuevo))
      setEstado('visto'); setMensaje(['No se ha guardado', 'Ese tiro no cuenta. Mira si tienes conexión.'])
      falloAlGuardar.current = true
    }
    guardando.current = false
    cargar()
  }
  // Lo que había justo antes de este tiro, para saber si mejora y a quién adelanta
  const previo = useRef({ mejor: null, puesto: 0 })
  const alVer = (mm, pasado) => {
    if (falloAlGuardar.current) return // ya se ha dicho que no cuenta
    if (mm == null) { setEstado('fuera'); setMensaje(['Se ha derramado', `${pasado == null ? 'Hasta arriba y al suelo.' : `Te has pasado ${formatoMm(pasado)}.`} Tiro perdido.`]); return }
    const { mejor: antes, puesto: puestoAntes, tiros: otros } = previo.current
    let extra = ''
    if (antes == null || mm < antes) {
      const t = tablaDeHoy(grupo.miembros, [...otros, { user_id: userId, mm }])
      const p = t.findIndex(f => f.id === userId), debajo = t[p + 1]
      extra = p + 1 < puestoAntes && debajo?.mm != null ? ` Adelantas a ${debajo.nombre?.split(' ')[0] || 'alguien'}.` : antes != null ? ` Mejoras tus ${formatoMm(antes)}.` : ' Ya estás en la tabla.'
    }
    setEstado('visto')
    setMensaje([elogio(mm), (mm === 0 ? 'Justo en la línea.' : `Te han faltado ${formatoMm(mm)}.`) + extra])
  }

  const empezar = () => {
    if (verTabla || mirarDia()) return
    if (!tiros) { if (error) cargar(); return }
    if (acabado || guardando.current || !juego.current?.empezar()) return
    previo.current = { mejor, puesto, tiros }
    setEstado('tira'); setMensaje(null)
  }
  const anular = () => { if (juego.current?.anular()) setEstado('listo') }

  // El dibujo y los dedos van fuera de React; aquí se les da siempre la última versión de cada función
  const actual = useRef({})
  actual.current = { alSoltar, alVer, empezar, anular }
  useEffect(() => {
    const j = juego.current = crearJuego(escena.current.querySelector('svg'), reto, { alSoltar: mm => actual.current.alSoltar(mm), alVer: (...a) => actual.current.alVer(...a) })
    return () => j.destruir()
  }, [reto])
  useEffect(() => {
    const quieto = e => e.preventDefault() // sin lupa ni menú al dejar el dedo puesto
    const abajo = e => {
      if (e.button || !e.isPrimary) return
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* el dedo ya no está */ }
      actual.current.empezar()
    }
    const arriba = e => { if (e.isPrimary) juego.current?.soltar() }
    const nada = () => actual.current.anular()
    const zonas = [escena.current, boton.current]
    zonas.forEach(z => {
      z.addEventListener('touchstart', quieto, { passive: false }); z.addEventListener('contextmenu', quieto)
      z.addEventListener('pointerdown', abajo); z.addEventListener('pointerup', arriba); z.addEventListener('pointercancel', nada)
    })
    window.addEventListener('blur', nada); document.addEventListener('visibilitychange', nada)
    pantalla.current.focus({ preventScroll: true })
    return () => {
      zonas.forEach(z => {
        z.removeEventListener('touchstart', quieto); z.removeEventListener('contextmenu', quieto)
        z.removeEventListener('pointerdown', abajo); z.removeEventListener('pointerup', arriba); z.removeEventListener('pointercancel', nada)
      })
      window.removeEventListener('blur', nada); document.removeEventListener('visibilitychange', nada)
    }
  }, [])
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { if (verTabla) setVerTabla(false); else onClose() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [verTabla, onClose])
  const esTecla = e => e.key === ' ' || e.key === 'Enter'

  const [titulo, detalle] = mensaje
    || (!tiros ? (error ? ['Sin conexión', 'Toca el botón para reintentar.'] : ['Abriendo el grifo…', ''])
      : acabado && estado === 'listo' ? ['Por hoy ya está', mejor == null ? 'Los tres al suelo. Mañana, revancha.' : 'Ya has gastado tus tres tiros.']
      : [reto.pista, reto.detalle])
  const rotulo = estado === 'tira' ? 'Suelta en el momento justo' : !tiros ? (error ? 'Reintentar' : 'Un momento…')
    : acabado ? 'Mañana tienes otros tres' : estado === 'listo' ? 'Mantén pulsado para tirar' : 'Mantén pulsado para tirar otro'

  return (
    <>
      <style>{CSS}</style>
      <div className={`td${estado === 'tira' ? ' tira' : ''}${estado === 'fuera' ? ' fuera' : ''}`} role="dialog" aria-modal="true" aria-label={reto.titulo} ref={pantalla} tabIndex={-1}
        style={{ '--pared': reto.pared, '--barra': reto.barra, '--canto': reto.canto }}>
        <div className="td-top"><h1>{reto.titulo}</h1><button className="td-x" aria-label="Cerrar" onClick={onClose}><Icono n="cerrar" size={22} solo /></button></div>
        <div className="td-quedan" role="img" aria-label={`Te quedan ${Math.max(0, MAX_TIROS - mios.length)} de ${MAX_TIROS} tiros hoy`}>
          {Array.from({ length: MAX_TIROS }, (_, i) => <Vasito key={i} tiro={mios[i]} vermut={reto.vermut} />)}
        </div>
        <div className="td-escena" ref={escena}><Dibujo key={reto.titulo} vermut={reto.vermut} /></div>
        <div className="td-pie">
          <div className="td-res" role="status"><b>{titulo}</b><span>{detalle}</span></div>
          <button className="td-tirar" ref={boton} aria-disabled={acabado || (!tiros && !error)}
            onKeyDown={e => { if (esTecla(e)) { e.preventDefault(); if (!e.repeat) empezar() } }} onKeyUp={e => { if (esTecla(e)) { e.preventDefault(); juego.current?.soltar() } }}>{rotulo}</button>
          <button className="td-ver" onClick={() => { if (estado !== 'tira' && estado !== 'cae') { cargar(); setVerTabla(true) } }}>
            {mejor == null ? 'Ver la tabla de hoy' : `Tu mejor tiro de hoy: ${formatoMm(mejor)}, vas ${puesto}.º`}
          </button>
        </div>
      </div>
      {verTabla && (
        <div className="overlay" onClick={e => e.target === e.currentTarget && setVerTabla(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="La tabla de hoy">
            <div className="sheet-handle" />
            <div className="sheet-title">La tabla de hoy</div>
            {acabado && <p className="td-fin">{mejor == null ? <><b>Los tres al suelo</b>Mañana, revancha.</> : <><b>{mejor === 0 ? 'Justo en la línea' : `A ${formatoMm(mejor)}`}</b>{mejor === 0 ? '' : 'de la línea, tu mejor tiro. '}Vas {puesto}.º de {tabla.length}.</>}</p>}
            <p className="td-nota" style={acabado ? { marginTop: 0 } : undefined}>Tres tiros al día y cuenta el mejor. Mañana empieza de cero y cada lunes cambia el reto.</p>
            <ol className="td-tabla">
              {tabla.map((f, i) => (
                <li key={f.id} className={f.id === userId ? 'yo' : undefined}>
                  <i>{f.mm == null ? '' : i + 1}</i><span>{f.id === userId ? 'Tú' : f.nombre || 'Sin nombre'}</span>{f.mm == null ? 'Sin marca' : <b>{formatoMm(f.mm)}</b>}
                </li>
              ))}
            </ol>
            {acabado ? <>
              <button className="primary-btn" onClick={compartir}>Compartir mi tiro</button>
              <button className="td-volver" onClick={onClose}>Volver a Barrio</button>
            </> : <button className="primary-btn" onClick={() => setVerTabla(false)}>Volver</button>}
          </div>
        </div>
      )}
    </>
  )
}
