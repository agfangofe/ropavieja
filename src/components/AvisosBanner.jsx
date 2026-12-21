import { useState } from 'react'
import Icono from './Icono'
import { useAvisos } from '../hooks/useAvisos'
import { comoDesbloquear } from './PedirAvisos'
import { esMovil, estaInstalada, instalarOcultado } from '../lib/instalar'
import { estaOculto, ocultar } from '../lib/ocultar'

const KEY = 'barrio.avisos.oculto'

// variante "banner": arriba, se puede cerrar. Variante "ajustes": fija, dice siempre cómo están los avisos.
export default function AvisosBanner({ userId, variante = 'banner' }) {
  const { estado, cargando, activar } = useAvisos(userId)
  const [oculto, setOculto] = useState(() => estaOculto(KEY))

  const fijo = variante === 'ajustes'
  if (!estado) return null
  if (!fijo) {
    if (estado === 'on' || estado === 'unsupported' || oculto) return null
  // En el móvil, mientras no esté instalada, ya sale el aviso de instalar
  if (esMovil && !estaInstalada() && !instalarOcultado()) return null
  if (estado === 'ios-install') return null
  }

  const cerrar = () => { setOculto(true); ocultar(KEY) }

  const box = { margin: fijo ? 0 : '10px 12px 0', padding: '12px 14px', borderRadius: 'var(--radius-lg)', background: 'var(--amber-light)', color: 'var(--ink)', fontSize: 13, lineHeight: 1.45, display: 'flex', gap: 10, alignItems: 'flex-start' }
  const x = { marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--gray-600)', fontSize: 16, cursor: 'pointer', padding: 0, lineHeight: 1 }

  if (estado === 'on') return <div style={box}><span style={{ fontSize: 20, display: 'flex' }}><Icono n="campana" size={22} solo/></span><div><b>Avisos activados</b><br />Este móvil te avisa de quedadas, bares nuevos, opiniones y comentarios.</div></div>
  if (estado === 'unsupported') return <div style={box}><span style={{ fontSize: 20, display: 'flex' }}><Icono n="campanaOff" size={22} solo/></span><div>Este navegador no admite avisos. Prueba a abrir Barrio en el móvil.</div></div>

  if (estado === 'ios-install') return (
    <div style={box}>
      <span style={{ fontSize: 20, display: 'flex' }}><Icono n="campana" size={22} solo/></span>
      <div><b>¿Quieres avisos en el iPhone?</b><br />Pulsa <b>Compartir</b> (el cuadrado con la flecha) → <b>Añadir a pantalla de inicio</b>, y abre Barrio desde ese icono.</div>
      {!fijo && <button style={x} onClick={cerrar} aria-label="Cerrar"><Icono n="cerrar" size={16} solo/></button>}
    </div>
  )

  if (estado === 'denied') return (
    <div style={box}>
      <span style={{ fontSize: 20, display: 'flex' }}><Icono n="campanaOff" size={22} solo/></span>
      <div><b>Tienes los avisos bloqueados</b><br />{comoDesbloquear()}</div>
      {!fijo && <button style={x} onClick={cerrar} aria-label="Cerrar"><Icono n="cerrar" size={16} solo/></button>}
    </div>
  )

  return (
    <div style={box}>
      <span style={{ fontSize: 20, display: 'flex' }}><Icono n="campana" size={22} solo/></span>
      <div style={{ flex: 1 }}>
        <b>Que no se te pase una quedada</b><br />Te avisamos de quedadas, bares nuevos, opiniones y comentarios.
        <div style={{ marginTop: 8 }}>
          <button onClick={activar} disabled={cargando} style={{ background: 'var(--red)', color: 'white', border: 'none', borderRadius: 10, padding: '8px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-display)' }}>
            {cargando ? 'Activando…' : 'Activar avisos'}
          </button>
        </div>
      </div>
      {!fijo && <button style={x} onClick={cerrar} aria-label="Cerrar"><Icono n="cerrar" size={16} solo/></button>}
    </div>
  )
}
