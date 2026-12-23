// Minijuego escondido (tres toques al logo): llenar el vaso y soltar en la línea. Aquí van los retos, el dibujo
// que cambia en cada fotograma y la física; la pantalla es components/TirarDoble.jsx y los tiros se guardan en «tiros».
import { supabase } from './supabase'

export const MAX_TIROS = 3
export const formatoMm = n => `${Number(n).toFixed(1).replace('.', ',')} mm`

// El día cambia a medianoche en España, igual que en la función guardar_tiro
export const diaDeHoy = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date())

// Medidas en milímetros. semi(h): mitad del ancho del vaso a esa altura. tarda: segundos hasta la línea (al azar entre los dos)
const copa = h => 34 + 20 * Math.sin(Math.PI * .8 * h / 150)
export const RETOS = [
  { titulo: 'Tira un doble', alto: 150, linea: 132, cx: 180, semi: copa, tarda: [2.1, 3.4], pared: '#C23E2D', barra: '#6E1E14', canto: '#8E2A1D',
    pista: 'Suelta justo en la línea', detalle: 'Tres tiros al día y cuenta el mejor. Si te pasas, se derrama y lo pierdes.' },
  { titulo: 'Sirve un vermut', vermut: true, hielo: 9, alto: 100, linea: 80, cx: 192, semi: h => 46 + h * .06, tarda: [3.2, 4.6], pared: '#2F6B4D', barra: '#173A29', canto: '#22503A',
    pista: 'Deja sitio para el último hielo', detalle: 'Caen dos mientras sirves y otro al soltar. Cada uno sube el vermut 9 mm.' },
  { titulo: 'Pilla la línea', baila: true, alto: 150, linea: 132, cx: 180, semi: copa, tarda: [2.6, 3.8], pared: '#5A4E96', barra: '#2C2550', canto: '#40366F',
    pista: 'La línea no se está quieta', detalle: 'Cuenta dónde esté cuando sueltes. Si la cerveza queda por encima, se derrama.' },
]
// Cada lunes toca otro, y van rotando
export const retoDe = dia => RETOS[Math.floor((Date.parse(dia) / 864e5 + 3) / 7) % RETOS.length]

export async function leerTiros(dia, ids) {
  const { data, error } = await supabase.from('tiros').select('user_id, n, mm').eq('dia', dia).in('user_id', ids).order('created_at')
  if (error) throw error
  return data
}
export async function guardarTiro(mm) {
  const { error } = await supabase.rpc('guardar_tiro', { p_mm: mm })
  if (error) throw error
}

export const mejorTiro = tiros => tiros.reduce((m, t) => t.mm == null || (m != null && m <= t.mm) ? m : Number(t.mm), null)

// El mejor de cada persona del grupo; a igualdad, va delante quien lo hizo antes, y quien no tiene marca, al final
export function tablaDeHoy(miembros, tiros) {
  const orden = new Map()
  tiros.forEach((t, i) => { if (t.mm != null && mejorTiro(tiros.filter(x => x.user_id === t.user_id)) === Number(t.mm) && !orden.has(t.user_id)) orden.set(t.user_id, i) })
  return miembros.map(m => ({ id: m.id, nombre: m.display_name, mm: mejorTiro(tiros.filter(t => t.user_id === m.id)) }))
    .sort((a, b) => (a.mm ?? 1e9) - (b.mm ?? 1e9) || (orden.get(a.id) ?? 1e9) - (orden.get(b.id) ?? 1e9))
}

// Lo que se comparte al acabar: los tres tiros y el mejor. No dice cómo se abre el juego, para que lo busquen
export function textoParaCompartir(tiros, reto, puesto) {
  const mejor = mejorTiro(tiros), vaso = reto.vermut ? '🥃' : '🍺'
  const dibujo = tiros.map(t => t.mm == null ? '💦' : vaso).join('')
  const cuanto = mejor == null ? 'Hoy se me han derramado los tres.'
    : mejor === 0 ? 'Hoy la he clavado: justo en la línea.'
    : `Hoy me he quedado a ${formatoMm(mejor)} de la línea${puesto === 1 ? ' y voy primero' : ''}.`
  return `${reto.titulo} ${dibujo}\n${cuanto} ¿Lo mejoras? Está escondido en Barrio.`
}
export async function compartirTiros(texto) {
  const url = location.origin
  if (navigator.share) {
    try { await navigator.share({ text: texto, url }); return '' } catch (e) { if (e.name === 'AbortError') return '' }
  }
  try { await navigator.clipboard.writeText(`${texto}\n${url}`); return 'copiado' } catch { return 'fallo' }
}

const PX = 1.6, BASE = 404
const y = h => BASE - h * PX
const pon = (el, atributos) => { for (const k in atributos) el.setAttribute(k, atributos[k]) }
const ahora = () => performance.now()
const lineaEn = (R, t) => R.baila ? 117 + 13 * Math.sin(t / 2300 * 2 * Math.PI) : R.linea

// svg: el dibujo de TirarDoble.jsx. alSoltar(mm) avisa en cuanto se decide el tiro (mm null: derramado; undefined: fue solo un toque).
// alVer(mm, pasado) avisa cuando ya ha caído el último hielo y toca decir el resultado.
export function crearJuego(svg, R, { alSoltar, alVer }) {
  const e = n => svg.querySelector(`[data-n=${n}]`)
  const partes = Object.fromEntries(['cerveza', 'espuma', 'burbujas', 'chorro', 'hielos', 'raya', 'rotulo'].map(n => [n, e(n)]))
  const ancho = h => R.semi(h) * (R.vermut ? PX : 1)
  let volumen = 0
  for (let h = 0; h < R.linea; h++) volumen += R.semi(h + .5) ** 2

  let fase = 'listo' // listo, tira, cae (los hielos que faltan), visto
  let nivel = 0, caudal = 0, pendiente = 0, linea = R.linea, antes = 0, bloqueo = 0, hielos = [], fin = null, cuadro = 0

  // Lo que no se mueve: vaso, derrame y charco
  const lado = (z, a, b, d = 0) => Array.from({ length: 21 }, (_, i) => { const h = a + (b - a) * i / 20; return `${(R.cx + z * (ancho(h) + d)).toFixed(1)} ${y(h).toFixed(1)}` })
  const vaso = 'M' + [...lado(-1, R.alto, 0), ...lado(1, 0, R.alto)].join('L')
  const r = ancho(R.alto), t = y(R.alto), derrame = R.vermut ? '#8E2F14' : '#FFF7E6'
  pon(e('recorte'), { d: vaso + 'z' }); pon(e('cristal'), { d: vaso + 'z' }); pon(e('borde'), { d: vaso })
  pon(e('brillo'), { d: 'M' + lado(-1, R.alto * .78, R.alto * .3, -11).join('L') })
  pon(e('copete'), { fill: derrame, d: R.vermut
    ? `M${R.cx - r - 5} ${t + 8}q-2-20 ${r + 5}-20t${r + 5} 20z`
    : `M${R.cx - r - 7} ${t + 8}q-6-20 14-22q8-16 28-10q14-12 28 0q22-6 26 12q16 4 8 20z` })
  pon(e('gota1'), { stroke: derrame, d: 'M' + lado(-1, R.alto - 2, 6, 3).join('L') })
  pon(e('gota2'), { stroke: derrame, d: 'M' + lado(1, R.alto - 2, R.alto / 3, 3).join('L') })
  pon(e('charco'), { cx: R.cx, rx: R.vermut ? 135 : 118, fill: R.vermut ? '#8E2F14' : '#F4B63F' })
  if (R.vermut) pon(e('naranja'), { transform: `translate(${R.cx + r - 2} ${t - 4})` })

  function pinta() {
    const top = y(nivel), ly = y(linea), izq = R.cx - ancho(R.vermut ? R.alto : 94) - 14
    pon(partes.raya, { d: `M${izq} ${ly}H${R.cx + ancho(R.vermut ? R.linea : 94) + 8}` })
    pon(partes.rotulo, { x: izq - 7, y: ly + 6 })
    pon(partes.cerveza, { y: top, height: Math.max(0, BASE - top) })
    partes.burbujas.style.display = !R.vermut && nivel > 60 ? '' : 'none'
    let d = ''
    if (nivel > 0 && !R.vermut) {
      const grosor = Math.min(nivel * .45, 20) * PX
      d = `M110 ${top}H250V${top + grosor}`
      for (let x = 250; x > 110; x -= 20) d += `q-10 ${Math.min(grosor, 9)} -20 0`
      d += 'z'
    }
    pon(partes.espuma, { d })
    pon(partes.chorro, { d: R.vermut ? `M${R.cx - 5} 150h10l-2 ${top - 150}h-6z` : `M176 134h9l-1.5 ${top - 134}h-6z` })
    const T = ahora()
    hielos.forEach((h, i) => {
      const g = partes.hielos.children[i]
      g.style.display = h.t0 ? '' : 'none'
      if (!h.t0) return
      const k = Math.min(1, (T - h.t0) / 220), flota = Math.min(top - 9, BASE - 48)
      pon(g, { transform: `translate(${h.x} ${150 + (flota - 150) * k * k}) rotate(${h.giro} 23 23)` })
    })
    if (!hielos.length) for (const g of partes.hielos.children) g.style.display = 'none'
  }

  // A pasos cortos, para que el resultado no dependa de los fotogramas
  function avanza(T) {
    let dt = Math.min((T - antes) / 1000, .25), t = T - dt * 1000
    antes = T
    while (dt > 1e-9) {
      const p = Math.min(dt, .002)
      t += p * 1000
      nivel += caudal / R.semi(nivel) ** 2 * p
      for (const h of hielos) {
        if (!h.t0 && nivel >= h.cae) h.t0 = t
        if (h.t0 && !h.dentro && t - h.t0 >= 220) { h.dentro = true; pendiente += R.hielo }
      }
      if (pendiente > 0) { const q = Math.min(pendiente, p * 140); nivel += q; pendiente -= q }
      dt -= p
    }
    nivel = Math.min(nivel, R.alto)
  }

  function paso() {
    const T = ahora()
    if (fase === 'tira') { avanza(T); linea = lineaEn(R, T); pinta(); if (nivel >= R.alto) soltar() }
    else if (fase === 'cae') {
      const k = Math.min(1, Math.max(0, (T - fin.t - 220) / 120))
      nivel = fin.de + (fin.hasta - fin.de) * k
      pinta()
      if (T - fin.t > 480) terminar()
    } else if (fase === 'listo' && R.baila) { linea = lineaEn(R, T); pinta() }
    cuadro = requestAnimationFrame(paso)
  }

  function limpiar() { fase = 'listo'; nivel = pendiente = 0; hielos = []; fin = null; linea = lineaEn(R, ahora()); pinta() }

  function terminar() {
    fase = 'visto'
    bloqueo = ahora() + 450
    nivel = fin.dif < 0 ? R.alto : fin.hasta
    pinta()
    alVer(fin.dif < 0 ? null : fin.dif, fin.hasta >= R.alto ? null : -fin.dif)
  }

  function soltar() {
    if (fase !== 'tira') return
    const T = ahora()
    avanza(T); linea = lineaEn(R, T)
    if (nivel < 8) { limpiar(); alSoltar(undefined); return }
    // El tiro se decide aquí; la caída de los hielos que faltan es solo el dibujo
    const hasta = Math.min(R.alto, nivel + pendiente + hielos.filter(h => !h.dentro).length * (R.hielo || 0))
    fin = { t: T, de: nivel, hasta, dif: Math.round((linea - hasta) * 10) / 10 }
    hielos.forEach(h => { h.t0 ||= T })
    fase = 'cae'
    alSoltar(fin.dif < 0 ? null : fin.dif)
    if (!R.hielo) terminar()
  }

  limpiar()
  cuadro = requestAnimationFrame(paso)
  return {
    empezar() {
      if (fase === 'tira' || fase === 'cae' || ahora() < bloqueo) return false
      limpiar()
      caudal = volumen / (R.tarda[0] + Math.random() * (R.tarda[1] - R.tarda[0]))
      if (R.hielo) hielos = [{ x: R.cx - 58, giro: -9, cae: 8 + Math.random() * 10 }, { x: R.cx + 12, giro: 11, cae: 30 + Math.random() * 12 }, { x: R.cx - 24, giro: 4, cae: Infinity }]
      fase = 'tira'
      antes = ahora()
      return true
    },
    soltar,
    // Una llamada o cambiar de app a medias: ese tiro no cuenta
    anular() { if (fase !== 'tira') return false; limpiar(); return true },
    destruir() { cancelAnimationFrame(cuadro) },
  }
}
