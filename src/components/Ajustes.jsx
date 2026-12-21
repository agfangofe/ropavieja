import { useEffect, useState } from 'react'
import Icono from './Icono'
import AvisosBanner from './AvisosBanner'
import { useAvisos } from '../hooks/useAvisos'
import { TEMAS, leerSilenciados, silenciar } from '../lib/avisos'
import { leerTema, guardarTema } from '../lib/tema'
import { toast } from '../lib/ui'

const titulo = { fontSize: 12, fontWeight: 700, color: 'var(--gray-600)', textTransform: 'uppercase', letterSpacing: '.06em', margin: '22px 0 8px' }
const caja = { border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }
const fila = { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 48, padding: '10px 14px', background: 'none', border: 'none', textAlign: 'left', fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, color: 'var(--ink)', cursor: 'pointer', textDecoration: 'none' }
const raya = i => i ? { borderTop: '1px solid var(--border)' } : null

function Interruptor({ si }) {
  return (
    <span aria-hidden="true" style={{ flexShrink: 0, width: 44, height: 26, borderRadius: 13, padding: 3, background: si ? 'var(--green)' : 'var(--gray-200)', transition: 'background .15s' }}>
      <span style={{ display: 'block', width: 20, height: 20, borderRadius: '50%', background: 'white', boxShadow: '0 1px 3px rgba(0,0,0,.3)', transform: si ? 'translateX(18px)' : 'none', transition: 'transform .15s' }} />
    </span>
  )
}

// Qué avisos llegan al móvil. Se guarda por persona: vale para todos sus móviles.
function ElegirAvisos({ userId }) {
  const [quitados, setQuitados] = useState(null)
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    let vivo = true
    leerSilenciados(userId).then(q => vivo && setQuitados(q), () => vivo && setFallo(true))
    return () => { vivo = false }
  }, [userId])

  async function cambiar(tema) {
    const quitar = !quitados.includes(tema)
    const poner = q => setQuitados(p => q ? [...p.filter(t => t !== tema), tema] : p.filter(t => t !== tema))
    poner(quitar) // al instante; si falla, vuelve atrás
    try { await silenciar(userId, tema, quitar) } catch { poner(!quitar); toast('No se pudo guardar', 'error') }
  }

  if (fallo) return <p style={{ fontSize: 13, color: 'var(--gray-600)', marginTop: 8 }}>No se han podido cargar tus avisos. Prueba otra vez con conexión.</p>
  return <>
    <div style={{ ...caja, marginTop: 10 }}>
      {TEMAS.map((t, i) => {
        const si = !quitados?.includes(t.id)
        return (
          <button key={t.id} role="switch" aria-checked={si} disabled={!quitados} onClick={() => cambiar(t.id)} style={{ ...fila, ...raya(i), opacity: quitados ? 1 : .5 }}>
            <Icono n={t.icono} size={20} solo />
            <span style={{ flex: 1, minWidth: 0 }}>{t.nombre}<span style={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'var(--gray-600)', marginTop: 1 }}>{t.detalle}</span></span>
            <Interruptor si={si} />
          </button>
        )
      })}
    </div>
    <p style={{ fontSize: 12, color: 'var(--gray-600)', lineHeight: 1.45, margin: '8px 2px 0' }}>Lo que quites no sonará en el móvil, pero seguirá saliendo en la campanita.</p>
  </>
}

// Todo lo que antes estaba al final del perfil
export default function Ajustes({ userId, correo, onProblema, onVerProblemas, onNovedades, onSalir, onBorrarCuenta, onClose }) {
  const { estado } = useAvisos(userId)
  const [tema, setTema] = useState(leerTema)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.ui-dialog')) onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const ayuda = [
    ['ayuda', '¿Algo no va bien? Cuéntanoslo', onProblema],
    onVerProblemas && ['vacio', 'Ver problemas avisados', onVerProblemas],
    onNovedades && ['campana', 'Ver novedades', onNovedades],
  ].filter(Boolean)

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Ajustes">
        <div className="sheet-handle" />
        <div className="sheet-title" style={{ marginBottom: 0 }}>Ajustes</div>

        <h2 style={{ ...titulo, marginTop: 16 }}>Avisos en el móvil</h2>
        {estado === 'on' ? <ElegirAvisos userId={userId} /> : <AvisosBanner userId={userId} variante="ajustes" />}

        <h2 style={titulo}>Apariencia</h2>
        <div role="radiogroup" aria-label="Apariencia" style={{ display: 'flex', gap: 4, background: 'var(--gray-100)', borderRadius: 12, padding: 4 }}>
          {[['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) => (
            <button key={v} role="radio" aria-checked={tema === v} onClick={() => { setTema(v); guardarTema(v) }} style={{ flex: 1, minHeight: 40, border: 'none', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, background: tema === v ? 'var(--paper)' : 'transparent', color: tema === v ? 'var(--ink)' : 'var(--gray-600)' }}>{t}</button>
          ))}
        </div>

        <h2 style={titulo}>Ayuda</h2>
        <div style={caja}>
          {ayuda.map(([icono, t, al], i) => <button key={t} onClick={al} style={{ ...fila, ...raya(i) }}><Icono n={icono} size={20} solo />{t}</button>)}
          <a href="/privacidad.html" target="_blank" rel="noopener noreferrer" style={{ ...fila, ...raya(1) }}><Icono n="candado" size={20} solo />Política de privacidad</a>
        </div>

        <h2 style={titulo}>Tu cuenta</h2>
        <div style={caja}>
          <button onClick={onSalir} style={fila}><Icono n="salir" size={20} solo /><span style={{ minWidth: 0 }}>Cerrar sesión{correo && <span style={{ display: 'block', fontSize: 12, fontWeight: 400, color: 'var(--gray-600)', marginTop: 1, overflowWrap: 'anywhere' }}>{correo}</span>}</span></button>
          <button onClick={onBorrarCuenta} style={{ ...fila, ...raya(1), color: 'var(--red-dark)' }}><Icono n="papelera" size={20} solo />Borrar mi cuenta</button>
        </div>
      </div>
    </div>
  )
}
