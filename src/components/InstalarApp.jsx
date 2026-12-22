import { useEffect, useState } from 'react'
import Icono from './Icono'
import { ocultar } from '../lib/ocultar'
import { esIOS, compartirDentroDe, esAndroid, esMovil, esNavegadorInterno, estaInstalada, CLAVE_INSTALAR_OCULTO, puedeInstalarDirecto, alCambiarInstalable, lanzarInstalacion } from '../lib/instalar'

const trazo = { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { verticalAlign: '-3px' } }
const IconoCompartir = () => <svg {...trazo}><path d="M12 3v12M8 7l4-4 4 4" /><path d="M5 11v8a2 2 0 002 2h10a2 2 0 002-2v-8" /></svg>
const IconoAnadir = () => <svg {...trazo}><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 8v8M8 12h8" /></svg>
const IconoRayitas = () => <svg {...trazo}><path d="M4 7h16M4 12h16M4 17h10" /></svg>
const IconoPuntos = ({ enPie }) => <svg {...trazo} fill="currentColor" stroke="none" style={{ verticalAlign: '-4px', transform: enPie && 'rotate(90deg)' }}><circle cx="5" cy="12" r="2.200" /><circle cx="12" cy="12" r="2.200" /><circle cx="19" cy="12" r="2.200" /></svg>

// Si se puede instalar con un botón (Android con Chrome), y vuelve a pintar cuando cambia
export function useInstalable() {
  const [, refrescar] = useState(0)
  useEffect(() => alCambiarInstalable(() => refrescar(n => n + 1)), [])
  return esAndroid && puedeInstalarDirecto()
}

// Desde dentro de Instagram y similares no se puede: hay que abrirla antes en el navegador
export const antesDeInstalar = !esNavegadorInterno ? null
  : esIOS ? <>Ábrela primero en <b>Safari</b>: toca <IconoPuntos /> y elige <b>Abrir en Safari</b>.</>
    : <>Ábrela primero en <b>Chrome</b>: toca <IconoPuntos enPie /> y elige <b>Abrir en Chrome</b>.</>

// Los tres pasos, los mismos en la entrada y dentro de la app
export const pasosInstalar = esIOS ? [
  compartirDentroDe === 'rayitas' ? <>Toca <IconoRayitas />, junto a la dirección, y luego <b>Compartir</b> <IconoCompartir /></>
    : compartirDentroDe === 'puntos' ? <>Toca <IconoPuntos /> y luego <b>Compartir</b> <IconoCompartir /></>
      : <>Toca <b>Compartir</b> <IconoCompartir /></>,
  <><b>Añadir a pantalla de inicio</b> <IconoAnadir /></>,
  <>Ábrela desde su icono</>,
] : [
  <>Toca el menú <IconoPuntos enPie /></>,
  <><b>Instalar</b> o <b>Añadir a pantalla de inicio</b></>,
  <>Ábrela desde su icono</>,
]

const c = {
  caja: { margin: '10px 12px 0', background: 'var(--amber-light)', color: 'var(--ink)', borderRadius: 16, padding: '10px 14px', fontSize: 13, lineHeight: 1.5 },
  titulo: { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 },
  paso: { display: 'flex', gap: 10, alignItems: 'flex-start', marginTop: 8 },
  num: { flexShrink: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--red)', color: 'white', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  sub: { color: 'var(--gray-600)', fontSize: 12, marginTop: 8 },
  boton: { marginTop: 10, width: '100%', background: 'var(--red)', color: 'white', border: 'none', borderRadius: 12, padding: '11px 14px', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, cursor: 'pointer' },
  cerrar: { marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--gray-600)', fontSize: 16, cursor: 'pointer', padding: 0 },
  enlace: { background: 'none', border: 'none', padding: 0, color: 'var(--red-dark)', textDecoration: 'underline', cursor: 'pointer', font: 'inherit' },
}

// Consejo de la pantalla principal, se puede cerrar (Consejo.jsx decide cuándo sale). Va plegado: ocupa dos líneas, no media pantalla
export default function InstalarApp({ onCerrar }) {
  const directo = useInstalable()
  const [abierto, setAbierto] = useState(false)
  if (!esMovil || estaInstalada()) return null
  const cerrar = () => { ocultar(CLAVE_INSTALAR_OCULTO); onCerrar() }
  const Paso = ({ n, children }) => <div style={c.paso}><span style={c.num}>{n}</span><span>{children}</span></div>
  return (
    <div style={c.caja}>
      <div style={c.titulo}>
        <Icono n="instalar"/>Tenla como una app
        <button style={c.cerrar} onClick={cerrar} aria-label="Cerrar"><Icono n="cerrar" size={16} solo/></button>
      </div>
      {!abierto
        ? <div style={c.sub}>Con su icono y avisos de fotos nuevas. <button style={c.enlace} onClick={() => setAbierto(true)}>Ver cómo</button></div>
        : <>
          <div style={c.sub}>Con su icono en el móvil, a pantalla completa y con avisos cuando tus amigos suban fotos.{esIOS && ' La primera vez te pedirá entrar de nuevo.'}</div>
          {antesDeInstalar && <Paso n="!">{antesDeInstalar}</Paso>}
          {directo ? <button style={c.boton} onClick={() => lanzarInstalacion()}><Icono n="instalar"/>Instalar Barrio</button>
            : pasosInstalar.map((p, i) => <Paso key={i} n={i + 1}>{p}</Paso>)}
        </>}
    </div>
  )
}
