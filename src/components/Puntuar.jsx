import { useEffect, useRef, useState } from 'react'
import Icono from './Icono'
import Foto from './Foto'
import { guardarOpinion } from '../lib/opinion'
import { toast } from '../lib/ui'

// Para quien lleva pocos bares puntuados: se los propone de uno en uno y se vota con un toque, sin abrir la ficha.
// Es opcional: no bloquea nada y desaparece al llevar 3 bares puntuados o al cerrarla.
const CERRADA = 'barrio.puntuar.cerrada'
const NO_HE_ESTADO = 'barrio.puntuar.no' // los que se han pasado, para no volver a proponerlos
const META = 3
const SE_VE = 1300 // lo que se queda el bar recién votado, por si hay que corregir la nota

const mia = (bar, userId) => (bar.resenas || []).find(r => r.user_id === userId)
const conNota = userId => b => mia(b, userId)?.score != null

export function tocaPuntuar(bares, userId) {
  try { if (localStorage.getItem(CERRADA) === '1') return false } catch { /* sin almacenamiento */ }
  const hechos = bares.filter(conNota(userId)).length
  return hechos < META && hechos < bares.length
}

function leerPasados() { try { return JSON.parse(localStorage.getItem(NO_HE_ESTADO)) || [] } catch { return [] } }
function guardarPasados(ids) { try { localStorage.setItem(NO_HE_ESTADO, JSON.stringify(ids)) } catch { /* sin almacenamiento */ } }

function quienes(bar, userId) {
  const n = [...new Set((bar.resenas || []).filter(r => r.user_id !== userId).map(r => r.profiles?.display_name?.split(' ')[0]).filter(Boolean))]
  if (!n.length) return 'Nadie lo ha puntuado aún'
  if (n.length === 1) return `Lo ha puntuado ${n[0]}`
  return `Lo han puntuado ${n.length === 2 ? n.join(' y ') : `${n[0]}, ${n[1]} y ${n.length - 2} más`}`
}

export default function Puntuar({ bares, userId, onAbrir, onAnadir, onGuardado, onCerrar }) {
  const [pasados, setPasados] = useState(leerPasados)
  const [voto, setVoto] = useState(null) // el que se acaba de votar: { bar, n, id }
  const guardando = useRef(false), t = useRef()
  useEffect(() => () => clearTimeout(t.current), [])

  const hechos = bares.filter(conNota(userId))
  const llevas = hechos.length + (voto && !hechos.some(b => b.id === voto.bar.id) ? 1 : 0)
  const quedan = bares.filter(b => !conNota(userId)(b) && !pasados.includes(b.id) && b.id !== voto?.bar.id)
    .sort((a, b) => (b.resenas?.length || 0) - (a.resenas?.length || 0) || !!b.image_url - !!a.image_url)
  const bar = voto?.bar || quedan[0]

  const pasar = ids => { setPasados(ids); guardarPasados(ids) }
  const cerrar = () => { try { localStorage.setItem(CERRADA, '1') } catch { /* sin almacenamiento */ } onCerrar() }

  async function votar(n) {
    if (guardando.current) return // dos toques seguidos no guardan dos veces
    guardando.current = true
    clearTimeout(t.current)
    const antes = voto
    setVoto({ ...antes, bar, n })
    try {
      const id = await guardarOpinion({ bar, userId, id: antes?.id || mia(bar, userId)?.id, datos: { score: n } })
      setVoto({ bar, n, id })
      if (!antes && llevas + 1 >= META) toast('Ya tienes tu ranking en «El mío» ✓')
      onGuardado()
      t.current = setTimeout(() => setVoto(null), SE_VE)
    } catch (e) { console.error(e); setVoto(antes); toast('No se pudo guardar tu nota', 'error') }
    finally { guardando.current = false }
  }

  return (
    <section className="puntuar" aria-label="Puntuar bares">
      <button className="puntuar-x" onClick={cerrar} aria-label="Cerrar"><Icono n="cerrar" size={16} solo/></button>
      {bar ? <>
        <div className="puntuar-titulo">{llevas ? `Llevas ${llevas} de ${META}` : '¿Qué nota le pones?'}</div>
        <div className="puntuar-bar">
          <button type="button" className="puntuar-ficha" aria-label={`Abrir ${bar.name?.trim()}`} onClick={() => onAbrir(bar)}>
            <span className="bar-thumb">{bar.image_url ? <Foto mini src={bar.image_url} alt=""/> : '🍺'}</span>
            <span className="puntuar-datos"><b>{bar.name?.trim()}</b><span>{quienes(bar, userId)}</span></span>
          </button>
          <div className="puntuar-estrellas" role="group" aria-label={`Tu nota para ${bar.name?.trim()}`}>
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" aria-label={n === 1 ? '1 estrella' : `${n} estrellas`} aria-pressed={voto?.n === n} className={voto?.n >= n ? 'on' : ''} onClick={() => votar(n)}>★</button>
            ))}
          </div>
        </div>
        <button className="puntuar-pasar" disabled={!!voto} onClick={() => pasar([...pasados, bar.id])}>{voto ? 'Guardado ✓' : 'No he estado'}</button>
      </> : <>
        <div className="puntuar-titulo">¿Ninguno te suena?</div>
        <div className="puntuar-texto">Añade el bar al que vas siempre y ponle nota.</div>
        <button className="primary-btn" onClick={onAnadir}>Añadir un bar</button>
        <button className="puntuar-pasar" onClick={() => pasar([])}>Ver otra vez los que he pasado</button>
      </>}
    </section>
  )
}
