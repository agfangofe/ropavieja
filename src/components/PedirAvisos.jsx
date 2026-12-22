import { useEffect, useState } from 'react'
import { useAvisos } from '../hooks/useAvisos'
import { yaPreguntado } from '../lib/avisos'
import { esAndroid, esIOS, esNavegadorInterno, estaInstalada } from '../lib/instalar'
import { toast } from '../lib/ui'
import { IconoCompartir, IconoAnadir } from './InstalarApp'

const texto = { fontSize: 14, lineHeight: 1.5, color: 'var(--gray-600)', marginBottom: 16 }
const num = { flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: 'var(--red)', color: 'white', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }

const Pasos = ({ children }) => (
  <ol style={{ listStyle: 'none', margin: '0 0 18px', padding: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
    {children.filter(Boolean).map((p, i) => <li key={i} style={{ display: 'flex', gap: 10, fontSize: 14, lineHeight: 1.5, color: 'var(--ink)' }}><span style={num} aria-hidden="true">{i + 1}</span><span style={{ minWidth: 0 }}>{p}</span></li>)}
  </ol>
)

export const comoDesbloquear = () => {
  if (esIOS) return <>Ajustes del iPhone → <b>Notificaciones</b> → <b>Barrio</b> → Permitir notificaciones.</>
  if (esAndroid && estaInstalada()) return <>Mantén pulsado el icono de <b>Barrio</b> → <b>Información de la app</b> → <b>Notificaciones</b>.</>
  if (esAndroid) return <>Toca el icono que hay a la izquierda de la dirección → <b>Permisos</b> → <b>Notificaciones</b>.</>
  return <>Pulsa el icono que hay a la izquierda de la dirección y permite las <b>notificaciones</b>.</>
}

// Sale justo después de apuntarse o de proponer una quedada, que es cuando un aviso sirve de algo.
// motivo: 'apuntado' | 'propuesta'; inicial: cómo están los avisos en este móvil
export default function PedirAvisos({ userId, motivo, inicial, onClose }) {
  const { estado, cargando, activar } = useAvisos(userId, inicial)
  const [fallo, setFallo] = useState(false)
  useEffect(() => { yaPreguntado() }, [])
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const propuesta = motivo === 'propuesta'
  const titulo = propuesta ? 'Quedada creada ✓' : 'Apuntado ✓'
  const pregunta = propuesta ? '¿Te avisamos cuando alguien se apunte?' : '¿Te avisamos si cambia o se cancela?'

  async function si() {
    setFallo(false)
    const s = await activar()
    if (s === 'on') { toast('Avisos activados ✓'); onClose() }
    else if (s === 'fallo') setFallo(true)
    else if (s === 'default') onClose() // cerró la pregunta del móvil sin contestar
  }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="sheet-handle" />
        <div className="sheet-title" style={{ marginBottom: 6 }}>{titulo}</div>
        {estado === 'ios-install' ? <>
          <p style={texto}>{pregunta} En el iPhone, los avisos solo llegan si tienes Barrio en la pantalla de inicio:</p>
          <Pasos>
            {esNavegadorInterno && <>Abre esta página en <b>Safari</b>: toca <b>···</b> → <b>Abrir en Safari</b>.</>}
            <>Toca <b>Compartir</b> <IconoCompartir /> y elige <b>Añadir a pantalla de inicio</b> <IconoAnadir />.</>
            <>Abre <b>Barrio</b> desde el icono nuevo y entra.</>
            <>Toca <b>Activar avisos</b>, arriba del todo.</>
          </Pasos>
          <button className="primary-btn" autoFocus onClick={onClose}>Entendido</button>
        </> : estado === 'denied' ? <>
          <p style={texto}>{pregunta} Ahora mismo este móvil tiene bloqueados los avisos de Barrio. Para permitirlos:</p>
          <p style={{ ...texto, color: 'var(--ink)', background: 'var(--gray-100)', borderRadius: 'var(--radius)', padding: '12px 14px' }}>{comoDesbloquear()}</p>
          <button className="primary-btn" autoFocus onClick={onClose}>Entendido</button>
        </> : <>
          <p style={{ ...texto, marginBottom: 6, fontSize: 16, color: 'var(--ink)' }}>{pregunta}</p>
          <p style={{ ...texto, fontSize: 13 }}>También te llegarán bares nuevos y comentarios. En Perfil → Ajustes eliges cuáles.</p>
          {fallo && <p role="alert" style={{ ...texto, color: 'var(--red-dark)' }}>No se han podido activar. Prueba otra vez.</p>}
          <button className="primary-btn" disabled={cargando} onClick={si}>{cargando ? 'Activando…' : 'Sí, avisadme'}</button>
          <button className="cancel-lnk" style={{ color: 'var(--gray-600)' }} onClick={onClose}>Ahora no</button>
        </>}
      </div>
    </div>
  )
}
