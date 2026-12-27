import Foto from './Foto'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { cargar } from '../lib/carga'
import { toast, confirmar } from '../lib/ui'
import ElegirCiudad from './ElegirCiudad'
import { enlaceInvitacion, leerCodigo } from '../lib/invitacion'

const QrGrupo = lazy(() => cargar(() => import('./QrGrupo')))

const personas = n => `${n} ${n === 1 ? 'persona' : 'personas'}`
const titulo = { fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--ink)', margin: '20px 0 8px' }
const nota = { fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.45 }

const textoInvitacion = grupo => `Únete a «${grupo.nombre}» en Barrio: nuestras fotos y nuestro ranking de bares, solo entre amigos 🍻`

// Abre WhatsApp con el mensaje y el enlace ya escritos: solo falta elegir a quién
export function invitarPorWhatsApp(grupo) {
  const texto = `${textoInvitacion(grupo)}\n${enlaceInvitacion(grupo.codigo)}`
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener')
}

export async function compartirGrupo(grupo) {
  const url = enlaceInvitacion(grupo.codigo)
  const text = textoInvitacion(grupo)
  if (navigator.share) {
    try { await navigator.share({ text, url }) } catch (e) { if (e.name !== 'AbortError') copiar(url) }
  } else copiar(url)
}
async function copiar(url) {
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado ✓') } catch { window.prompt('Copia el enlace:', url) }
}

// Crear un grupo o entrar con un enlace. Se usa al empezar y dentro del panel de grupos.
function CrearOUnirse({ onCrear, onUnirse, onHecho, primeroUnirse, ciudad: miCiudad }) {
  const [nombre, setNombre] = useState('')
  const [ciudad, setCiudad] = useState(miCiudad || '')
  const [enlace, setEnlace] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function hacer(fn, ok, mal) {
    setOcupado(true)
    try { await fn(); if (ok) toast(ok); onHecho?.() } catch (e) { console.error(e); toast(mal, 'error') } finally { setOcupado(false) }
  }
  const crear = () => hacer(() => onCrear(nombre.trim(), ciudad.trim()), 'Grupo creado ✓ Ahora invita a tu gente', 'No se pudo crear el grupo')
  const unirse = () => {
    const codigo = leerCodigo(enlace)
    if (!codigo) { toast('Ese enlace no parece de Barrio', 'error'); return }
    hacer(() => onUnirse(codigo), primeroUnirse ? null : 'Ya estás dentro ✓', // al empezar se abre antes la invitación
      'Esa invitación no es válida')
  }
  const fila = { display: 'flex', gap: 8 }
  const boton = { flexShrink: 0, border: 'none', borderRadius: 'var(--radius)', padding: '0 16px', background: 'var(--ink)', color: 'var(--paper)', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-display)' }
  const partes = [
    <div key="crear">
      <div style={titulo}>Crear un grupo</div>
      <div style={fila}>
        <input className="form-input" aria-label="Nombre del grupo" placeholder="Ej: Los de Delicias" maxLength={40} value={nombre} onChange={e => setNombre(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
        <button style={{ ...boton, opacity: nombre.trim().length < 2 ? 0.45 : 1 }} disabled={ocupado || nombre.trim().length < 2} onClick={crear}>Crear</button>
      </div>
      {nombre.trim().length > 1 && <div style={{ marginTop: 8 }}>
        <ElegirCiudad etiqueta="Ciudad del grupo" placeholder="¿De qué ciudad es el grupo?" valor={ciudad} onCambiar={setCiudad} />
        <p style={{ ...nota, marginTop: 6 }}>A quien invites le saldrá ya puesta, y podrá cambiar la suya.</p>
      </div>}
    </div>,
    <div key="unirse">
      <div style={titulo}>Tengo una invitación</div>
      <div style={fila}>
        <input className="form-input" aria-label="Enlace de invitación" placeholder="Pega aquí el enlace" autoCapitalize="none" autoCorrect="off" value={enlace} onChange={e => setEnlace(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
        <button style={{ ...boton, opacity: enlace.trim() ? 1 : 0.45 }} disabled={ocupado || !enlace.trim()} onClick={unirse}>Entrar</button>
      </div>
    </div>,
  ]
  return primeroUnirse ? partes.reverse() : partes
}

// Pantalla de quien ha entrado con Google pero aún no está en ningún grupo
export function SinGrupo({ nombre, caducada, onCrear, onUnirse, onSalir }) {
  return (
    <div style={{ padding: '40px 20px', maxWidth: 420, margin: '0 auto' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--ink)' }}>Hola{nombre ? `, ${nombre.split(' ')[0]}` : ''} 👋</div>
      <p style={{ ...nota, fontSize: 14, marginTop: 8 }}>Barrio funciona por grupos de amigos. Cada grupo tiene sus fotos y su ranking, y nadie de fuera los ve. Si te han invitado, copia el enlace que te mandaron y pégalo aquí.</p>
      {caducada && <p role="status" style={{ ...nota, marginTop: 14, padding: '10px 14px', borderRadius: 'var(--radius)', background: 'var(--red-light)', color: 'var(--red-dark)' }}>La invitación que has abierto ya no vale. Pide un enlace nuevo a quien te la mandó.</p>}
      <CrearOUnirse primeroUnirse onCrear={onCrear} onUnirse={onUnirse} />
      <button className="signout-btn" style={{ marginTop: 28 }} onClick={onSalir}>Cerrar sesión</button>
    </div>
  )
}

export function InvitacionModal({ info, pedirCiudad, onAceptar, onRechazar }) {
  const [conCiudad] = useState(pedirCiudad) // si se guarda y luego falla la entrada, el campo sigue
  const [ciudad, setCiudad] = useState(info.ciudad || '')
  const [ocupado, setOcupado] = useState(false)
  async function aceptar() {
    setOcupado(true)
    try { await onAceptar(conCiudad ? ciudad.trim() : ''); toast(`Ya estás en «${info.nombre}» ✓`) } catch (e) { console.error(e); toast('No se pudo entrar en el grupo', 'error'); setOcupado(false) }
  }
  return (
    <div className="overlay">
      <div className="sheet" data-arrastre="no" role="dialog" aria-label="Invitación a un grupo">
        <div className="sheet-handle" />
        <div className="sheet-title">Te han invitado a «{info.nombre}»</div>
        <p style={{ ...nota, marginBottom: 16 }}>Ya {info.miembros === 1 ? 'hay' : 'son'} {personas(info.miembros)}. Al entrar verán tu perfil, tus opiniones y tus favoritos, y tú los suyos. Las fotos y las historias de otros grupos no se comparten.</p>
        {conCiudad && <div className="form-group" style={{ marginBottom: 16 }}>
          <label className="form-label" htmlFor="invitacion-ciudad">Tu ciudad</label>
          <ElegirCiudad id="invitacion-ciudad" valor={ciudad} onCambiar={setCiudad} />
          <p style={{ ...nota, marginTop: 6 }}>{info.ciudad ? 'Es la del grupo. Si vives en otra, cámbiala.' : 'El mapa empezará aquí. Puedes cambiarla luego en tu perfil.'}</p>
        </div>}
        <button className="primary-btn" disabled={ocupado} onClick={aceptar}>{ocupado ? 'Entrando…' : 'Entrar en el grupo'}</button>
        <button className="cancel-lnk" disabled={ocupado} onClick={onRechazar}>Ahora no</button>
      </div>
    </div>
  )
}

export default function GruposModal({ ciudad, onCambiarCiudad, grupos, grupo, userId, onCambiar, onCrear, onUnirse, onRenombrar, onRenovarEnlace, onExpulsar, onSalir, onRecargar, onOpenProfile, onClose }) {
  const [nuevoNombre, setNuevoNombre] = useState(null)
  const [nuevaCiudad, setNuevaCiudad] = useState(null)
  const [gestionando, setGestionando] = useState(false)
  const [verQr, setVerQr] = useState(false)
  const cerrarQr = useCallback(() => setVerQr(false), [])
  const [ocupado, setOcupado] = useState(false)
  useEffect(() => { onRecargar() }, []) // por si han anulado el enlace mientras tanto

  async function hacer(fn, ok) {
    setOcupado(true)
    try { await fn(); toast(ok); return true } catch (e) { console.error(e); toast('No se pudo hacer el cambio', 'error') } finally { setOcupado(false) }
  }
  async function expulsar(m) {
    const quien = m.display_name || 'esta persona'
    if (!(await confirmar(`¿Expulsar a ${quien}?`, { boton: 'Expulsar', detalle: 'Dejará de ver el grupo. Sus posts se quedan y podrás borrarlos. El enlace actual dejará de funcionar y se creará otro.' }))) return
    hacer(() => onExpulsar(grupo.id, m.id), `${quien} ya no está en el grupo`)
  }
  async function renovar() {
    if (!(await confirmar('¿Anular el enlace actual?', { boton: 'Anular y crear otro', detalle: 'Nadie más podrá entrar con el enlace que ya has mandado. Quien ya está dentro se queda.' }))) return
    hacer(() => onRenovarEnlace(grupo.id), 'Enlace nuevo creado ✓')
  }
  async function salir() {
    const solo = grupo.miembros.length === 1
    const unicoAdmin = grupo.soyAdmin && grupo.miembros.filter(m => m.rol === 'admin').length === 1
    const detalle = solo ? 'Eres la última persona: se borrará el grupo con sus fotos. No se puede deshacer.'
      : `Dejarás de ver lo del grupo y ellos tus opiniones. Tus fotos se quedan: si no quieres, bórralas antes.${unicoAdmin ? ' Pasará a administrarlo quien lleve más tiempo.' : ''}`
    if (!(await confirmar(`¿Salir de «${grupo.nombre}»?`, { boton: solo ? 'Salir y borrar el grupo' : 'Salir', detalle }))) return
    if (await hacer(() => onSalir(grupo.id), 'Has salido del grupo')) onClose()
  }
  async function guardarNombre() {
    try { await onRenombrar(grupo.id, nuevoNombre.trim()); setNuevoNombre(null); toast('Nombre cambiado ✓') } catch (e) { console.error(e); toast('No se pudo cambiar el nombre', 'error') }
  }
  async function guardarCiudad() {
    if (await hacer(() => onCambiarCiudad(grupo.id, nuevaCiudad.trim()), 'Ciudad del grupo guardada ✓')) setNuevaCiudad(null)
  }
  const enlace = { background: 'none', border: 'none', color: 'var(--red-dark)', fontSize: 13, fontWeight: 600, textDecoration: 'underline', cursor: 'pointer', padding: '6px 0' }
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Tus grupos" style={{ maxHeight: '90vh' }}>
        <div className="sheet-handle" />
        {nuevoNombre === null ? (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <div className="sheet-title" style={{ marginBottom: 0, minWidth: 0, overflowWrap: 'break-word' }}>{grupo.nombre}</div>
            {grupo.soyAdmin && <button style={enlace} onClick={() => setNuevoNombre(grupo.nombre)}>Cambiar nombre</button>}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="form-input" aria-label="Nuevo nombre" maxLength={40} autoFocus value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
            <button style={enlace} disabled={nuevoNombre.trim().length < 2} onClick={guardarNombre}>Guardar</button>
            <button style={{ ...enlace, color: 'var(--gray-600)' }} onClick={() => setNuevoNombre(null)}>Cancelar</button>
          </div>
        )}
        {nuevaCiudad !== null ? (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}><ElegirCiudad etiqueta="Ciudad del grupo" autoFocus valor={nuevaCiudad} onCambiar={setNuevaCiudad} /></div>
            <button style={{ ...enlace, minHeight: 40 }} disabled={ocupado} onClick={guardarCiudad}>Guardar</button>
            <button style={{ ...enlace, minHeight: 40, color: 'var(--gray-600)' }} onClick={() => setNuevaCiudad(null)}>Cancelar</button>
          </div>
        ) : (grupo.ciudad || grupo.soyAdmin) && (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, ...nota }}>
            {grupo.ciudad && <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{grupo.ciudad}</span>}
            {grupo.soyAdmin && <button style={enlace} onClick={() => setNuevaCiudad(grupo.ciudad || '')}>{grupo.ciudad ? 'Cambiar ciudad' : 'Poner la ciudad del grupo'}</button>}
          </div>
        )}
        {gestionando ? (
          <div style={{ margin: '12px 0 14px' }}>
            {grupo.miembros.map(m => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 44, borderBottom: '1px solid var(--border)', fontSize: 14, color: 'var(--ink)' }}>
                <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{m.display_name || 'Alguien'}{m.id === userId ? ' (tú)' : ''}</span>
                {m.id !== userId && <button style={enlace} disabled={ocupado} onClick={() => expulsar(m)}>Expulsar</button>}
              </div>
            ))}
            <button style={{ ...enlace, marginTop: 6 }} disabled={ocupado} onClick={renovar}>Anular el enlace y crear otro</button>
          </div>
        ) : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '12px 0 14px' }}>
          {grupo.miembros.map(m => (
            <button key={m.id} onClick={() => { onClose(); onOpenProfile(m.id) }} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px 6px 6px', borderRadius: 20, border: '1px solid var(--border)', background: 'var(--gray-50)', fontSize: 13, color: 'var(--ink)', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--red)', color: 'white', fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {m.avatar_url ? <Foto mini src={m.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (m.display_name || '?')[0].toUpperCase()}
              </span>
              {m.id === userId ? 'Tú' : m.display_name || 'Alguien'}
            </button>
          ))}
        </div>}
        {grupo.soyAdmin && <button style={{ ...enlace, display: 'block', marginBottom: 8 }} onClick={() => setGestionando(v => !v)}>{gestionando ? 'Listo' : 'Gestionar personas y enlace'}</button>}
        {grupo.codigo && <button className="primary-btn" style={{ background: '#1F9D55' }} onClick={() => invitarPorWhatsApp(grupo)}>Invitar por WhatsApp</button>}
        {grupo.codigo && <button className="primary-btn" style={{ marginTop: 8 }} onClick={() => compartirGrupo(grupo)}>Compartir el enlace</button>}
        {grupo.codigo && <button className="primary-btn" style={{ marginTop: 8, background: 'var(--ink)', color: 'var(--paper)' }} onClick={() => setVerQr(true)}>Enseñar QR</button>}
        {verQr && grupo.codigo && <Suspense fallback={null}><QrGrupo grupo={grupo} onClose={cerrarQr} /></Suspense>}
        <p style={{ ...nota, marginTop: 8 }}>Quien tenga el enlace o el QR puede entrar, así que mándalo solo a tu gente.</p>

        {grupos.length > 1 && <>
          <div style={titulo}>Cambiar de grupo</div>
          {grupos.map(g => {
            const on = g.id === grupo.id
            return (
              <button key={g.id} aria-pressed={on} onClick={() => { onCambiar(g.id); onClose() }} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, textAlign: 'left', padding: '12px 14px', marginBottom: 6, borderRadius: 'var(--radius)', border: `1px solid ${on ? 'var(--red)' : 'var(--border)'}`, background: 'var(--paper)', cursor: 'pointer', color: 'var(--ink)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-body)' }}>
                <span style={{ minWidth: 0, overflowWrap: 'break-word' }}>{on ? '✓ ' : ''}{g.nombre}</span>
                <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 400, color: 'var(--gray-600)' }}>{personas(g.miembros.length)}</span>
              </button>
            )
          })}
        </>}
        <CrearOUnirse ciudad={ciudad} onCrear={onCrear} onUnirse={onUnirse} onHecho={onClose} />
        <button style={{ ...enlace, display: 'block', margin: '22px auto 0' }} disabled={ocupado} onClick={salir}>Salir de «{grupo.nombre}»</button>
      </div>
    </div>
  )
}
