import { useEffect, useState } from 'react'
import Icono from './Icono'
import { ocultar } from '../lib/ocultar'
import { esIOS, esAndroid, esMovil, esNavegadorInterno, estaInstalada, instalarOcultado, CLAVE_INSTALAR_OCULTO, puedeInstalarDirecto, alCambiarInstalable, lanzarInstalacion } from '../lib/instalar'

export const IconoCompartir = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-3px' }}>
    <path d="M12 3v12M8 7l4-4 4 4" /><path d="M5 11v8a2 2 0 002 2h10a2 2 0 002-2v-8" />
  </svg>
)
export const IconoAnadir = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ verticalAlign: '-3px' }}>
    <rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" />
  </svg>
)
const IconoMenu = () => <b style={{ fontSize: 16, lineHeight: 1 }}>⋮</b>

// variante "login": tarjeta en la pantalla de entrada (fondo oscuro)
// variante "banner": aviso dentro de la app, se puede cerrar
export default function InstalarApp({ variante = 'banner' }) {
  const [, refrescar] = useState(0)
  const [oculto, setOculto] = useState(instalarOcultado)
  const [abierto, setAbierto] = useState(variante === 'login') // dentro de la app va plegado: ocupa dos líneas, no media pantalla

  useEffect(() => alCambiarInstalable(() => refrescar(n => n + 1)), [])

  if (!esMovil || estaInstalada()) return null
  if (variante === 'banner' && oculto) return null

  const oscuro = variante === 'login'
  const c = {
    caja: { width: variante === 'login' ? '100%' : 'auto', maxWidth: variante === 'login' ? 320 : 'none', margin: variante === 'login' ? '0 0 20px' : '10px 12px 0', boxSizing: 'border-box', background: oscuro ? '#2A2926' : 'var(--amber-light)', color: oscuro ? 'var(--on-chrome)' : 'var(--ink)', border: oscuro ? '1px solid #3a3935' : 'none', borderRadius: 16, padding: variante === 'login' ? '14px 16px' : '10px 14px', fontSize: 13, lineHeight: 1.5, textAlign: 'left', fontFamily: "'Instrument Sans', sans-serif" },
    titulo: { fontFamily: "'Instrument Sans', sans-serif", fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 },
    paso: { display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 8 },
    num: { flexShrink: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--red)', color: 'white', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
    sub: { color: oscuro ? '#9E9A92' : 'var(--gray-600)', fontSize: 12, marginTop: 8 },
    boton: { marginTop: 10, width: '100%', background: 'var(--red)', color: 'white', border: 'none', borderRadius: 12, padding: '11px 14px', fontFamily: "'Instrument Sans', sans-serif", fontWeight: 700, fontSize: 14, cursor: 'pointer' },
    cerrar: { marginLeft: 'auto', background: 'none', border: 'none', color: oscuro ? '#9E9A92' : 'var(--gray-600)', fontSize: 16, cursor: 'pointer', padding: 0 },
    enlace: { background: 'none', border: 'none', padding: 0, color: oscuro ? 'var(--on-chrome)' : 'var(--red-dark)', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' },
  }
  const cerrar = () => { setOculto(true); ocultar(CLAVE_INSTALAR_OCULTO) }

  const Paso = ({ n, children }) => <div style={c.paso}><span style={c.num}>{n}</span><span>{children}</span></div>

  let pasos
  if (esIOS) {
    pasos = <>
      {esNavegadorInterno && <Paso n="!">Ábrela primero en <b>Safari</b>: toca <b>···</b> y elige <b>Abrir en Safari</b>.</Paso>}
      <Paso n={1}>Toca <b>Compartir</b> <IconoCompartir /> (abajo en Safari, o arriba a la derecha en el iPad).</Paso>
      <Paso n={2}>Baja y elige <b>Añadir a pantalla de inicio</b> <IconoAnadir />.</Paso>
      <Paso n={3}>Abre <b>Barrio</b> desde el icono nuevo y entra.</Paso>
    </>
  } else if (esAndroid && puedeInstalarDirecto()) {
    pasos = <button style={c.boton} onClick={() => lanzarInstalacion()}><Icono n="instalar"/>Instalar Barrio</button>
  } else {
    pasos = <>
      {esNavegadorInterno && <Paso n="!">Ábrela primero en <b>Chrome</b>: toca <IconoMenu /> y elige <b>Abrir en Chrome</b>.</Paso>}
      <Paso n={1}>Toca el menú <IconoMenu /> arriba a la derecha.</Paso>
      <Paso n={2}>Elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.</Paso>
      <Paso n={3}>Abre <b>Barrio</b> desde el icono nuevo.</Paso>
    </>
  }

  return (
    <div style={c.caja}>
      <div style={c.titulo}>
        <Icono n="instalar"/>Tenla como una app
        {variante === 'banner' && <button style={c.cerrar} onClick={cerrar} aria-label="Cerrar"><Icono n="cerrar" size={16} solo/></button>}
      </div>
      {abierto ? <>
        <div style={c.sub}>Con su icono en el móvil, a pantalla completa y con avisos cuando haya planes.</div>
        {pasos}
      </> : (
        <div style={c.sub}>Con su icono y avisos de planes. <button style={c.enlace} onClick={() => setAbierto(true)}>Ver cómo</button></div>
      )}
    </div>
  )
}
