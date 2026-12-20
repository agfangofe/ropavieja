import { useState } from 'react'
import { toast } from '../lib/ui'
import { enlaceInvitacion, leerCodigo } from '../lib/invitacion'

const personas = n => `${n} ${n === 1 ? 'persona' : 'personas'}`
const titulo = { fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--ink)', margin: '20px 0 8px' }
const nota = { fontSize: 13, color: 'var(--gray-600)', lineHeight: 1.45 }

export async function compartirGrupo(grupo) {
  const url = enlaceInvitacion(grupo.codigo)
  const text = `Únete a «${grupo.nombre}» en Barrio, nuestro ranking de bares 🍻`
  if (navigator.share) {
    try { await navigator.share({ text, url }) } catch (e) { if (e.name !== 'AbortError') copiar(url) }
  } else copiar(url)
}
async function copiar(url) {
  try { await navigator.clipboard.writeText(url); toast('Enlace copiado ✓') } catch { window.prompt('Copia el enlace:', url) }
}

// Crear un grupo o entrar con un enlace. Se usa al empezar y dentro del panel de grupos.
function CrearOUnirse({ onCrear, onUnirse, onHecho }) {
  const [nombre, setNombre] = useState('')
  const [enlace, setEnlace] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function hacer(fn, ok, mal) {
    setOcupado(true)
    try { await fn(); toast(ok); onHecho?.() } catch (e) { console.error(e); toast(mal, 'error') } finally { setOcupado(false) }
  }
  const crear = () => hacer(() => onCrear(nombre.trim()), 'Grupo creado ✓ Ahora invita a tu gente', 'No se pudo crear el grupo')
  const unirse = () => {
    const codigo = leerCodigo(enlace)
    if (!codigo) { toast('Ese enlace no parece de Barrio', 'error'); return }
    hacer(() => onUnirse(codigo), 'Ya estás dentro ✓', 'Esa invitación no es válida')
  }
  const fila = { display: 'flex', gap: 8 }
  const boton = { flexShrink: 0, border: 'none', borderRadius: 'var(--radius)', padding: '0 16px', background: 'var(--ink)', color: 'var(--paper)', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-display)' }
  return (
    <>
      <div style={titulo}>Crear un grupo</div>
      <div style={fila}>
        <input className="form-input" aria-label="Nombre del grupo" placeholder="Ej: Los de Delicias" maxLength={40} value={nombre} onChange={e => setNombre(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
        <button style={{ ...boton, opacity: nombre.trim().length < 2 ? 0.45 : 1 }} disabled={ocupado || nombre.trim().length < 2} onClick={crear}>Crear</button>
      </div>
      <div style={titulo}>Tengo una invitación</div>
      <div style={fila}>
        <input className="form-input" aria-label="Enlace de invitación" placeholder="Pega aquí el enlace" autoCapitalize="none" autoCorrect="off" value={enlace} onChange={e => setEnlace(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
        <button style={{ ...boton, opacity: enlace.trim() ? 1 : 0.45 }} disabled={ocupado || !enlace.trim()} onClick={unirse}>Entrar</button>
      </div>
    </>
  )
}

// Pantalla de quien ha entrado con Google pero aún no está en ningún grupo
export function SinGrupo({ nombre, onCrear, onUnirse, onSalir }) {
  return (
    <div style={{ padding: '40px 20px', maxWidth: 420, margin: '0 auto' }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--ink)' }}>Hola{nombre ? `, ${nombre.split(' ')[0]}` : ''} 👋</div>
      <p style={{ ...nota, fontSize: 14, marginTop: 8 }}>Barrio funciona por grupos de amigos. Cada grupo tiene su ranking, sus posts y sus quedadas, y nadie de fuera los ve.</p>
      <CrearOUnirse onCrear={onCrear} onUnirse={onUnirse} />
      <button className="signout-btn" style={{ marginTop: 28 }} onClick={onSalir}>Cerrar sesión</button>
    </div>
  )
}

export function InvitacionModal({ info, onAceptar, onRechazar }) {
  const [ocupado, setOcupado] = useState(false)
  async function aceptar() {
    setOcupado(true)
    try { await onAceptar(); toast(`Ya estás en «${info.nombre}» ✓`) } catch (e) { console.error(e); toast('No se pudo entrar en el grupo', 'error'); setOcupado(false) }
  }
  return (
    <div className="overlay">
      <div className="sheet" role="dialog" aria-label="Invitación a un grupo">
        <div className="sheet-handle" />
        <div className="sheet-title">Te han invitado a «{info.nombre}»</div>
        <p style={{ ...nota, marginBottom: 16 }}>Ya {info.miembros === 1 ? 'hay' : 'son'} {personas(info.miembros)}. Al entrar verán tu perfil, tus opiniones y tus favoritos, y tú los suyos. Los posts y las quedadas de otros grupos no se comparten.</p>
        <button className="primary-btn" disabled={ocupado} onClick={aceptar}>{ocupado ? 'Entrando…' : 'Entrar en el grupo'}</button>
        <button className="cancel-lnk" disabled={ocupado} onClick={onRechazar}>Ahora no</button>
      </div>
    </div>
  )
}

export default function GruposModal({ grupos, grupo, userId, onCambiar, onCrear, onUnirse, onRenombrar, onOpenProfile, onClose }) {
  const [nuevoNombre, setNuevoNombre] = useState(null)
  async function guardarNombre() {
    try { await onRenombrar(grupo.id, nuevoNombre.trim()); setNuevoNombre(null); toast('Nombre cambiado ✓') } catch (e) { console.error(e); toast('No se pudo cambiar el nombre', 'error') }
  }
  const enlace = { background: 'none', border: 'none', color: 'var(--red-dark)', fontSize: 13, fontWeight: 600, textDecoration: 'underline', cursor: 'pointer', padding: '6px 0' }
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-label="Tus grupos" style={{ maxHeight: '90vh' }}>
        <div className="sheet-handle" />
        {nuevoNombre === null ? (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <div className="sheet-title" style={{ marginBottom: 0, minWidth: 0, overflowWrap: 'anywhere' }}>{grupo.nombre}</div>
            {grupo.soyAdmin && <button style={enlace} onClick={() => setNuevoNombre(grupo.nombre)}>Cambiar nombre</button>}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="form-input" aria-label="Nuevo nombre" maxLength={40} autoFocus value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
            <button style={enlace} disabled={nuevoNombre.trim().length < 2} onClick={guardarNombre}>Guardar</button>
            <button style={{ ...enlace, color: 'var(--gray-600)' }} onClick={() => setNuevoNombre(null)}>Cancelar</button>
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '12px 0 14px' }}>
          {grupo.miembros.map(m => (
            <button key={m.id} onClick={() => { onClose(); onOpenProfile(m.id) }} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px 6px 6px', borderRadius: 20, border: '1px solid var(--border)', background: 'var(--gray-50)', fontSize: 13, color: 'var(--ink)', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
              <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--red)', color: 'white', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {m.avatar_url ? <img src={m.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (m.display_name || '?')[0].toUpperCase()}
              </span>
              {m.id === userId ? 'Tú' : m.display_name || 'Alguien'}
            </button>
          ))}
        </div>
        {grupo.codigo && <button className="primary-btn" onClick={() => compartirGrupo(grupo)}>Invitar a «{grupo.nombre}»</button>}
        <p style={{ ...nota, marginTop: 8 }}>Quien tenga el enlace puede entrar, así que mándalo solo a tu gente.</p>

        {grupos.length > 1 && <>
          <div style={titulo}>Cambiar de grupo</div>
          {grupos.map(g => {
            const on = g.id === grupo.id
            return (
              <button key={g.id} aria-pressed={on} onClick={() => { onCambiar(g.id); onClose() }} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, textAlign: 'left', padding: '12px 14px', marginBottom: 6, borderRadius: 'var(--radius)', border: `1px solid ${on ? 'var(--red)' : 'var(--border)'}`, background: 'var(--paper)', cursor: 'pointer', color: 'var(--ink)', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-body)' }}>
                <span style={{ minWidth: 0, overflowWrap: 'anywhere' }}>{on ? '✓ ' : ''}{g.nombre}</span>
                <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 400, color: 'var(--gray-600)' }}>{personas(g.miembros.length)}</span>
              </button>
            )
          })}
        </>}
        <CrearOUnirse onCrear={onCrear} onUnirse={onUnirse} onHecho={onClose} />
      </div>
    </div>
  )
}
