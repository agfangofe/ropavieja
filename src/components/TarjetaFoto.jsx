import Foto from './Foto'
import { Fragment, useState } from 'react'
import Icono from './Icono'
import SelectorAmigos from './SelectorAmigos'
import { useGrupo } from '../hooks/useGrupos'
import { confirmar } from '../lib/ui'
import { cuandoFue } from '../lib/fecha'
import { REACCIONES, deQuien } from '../lib/reacciones'

const PRIMERO = n => n?.trim().split(' ')[0] || 'Alguien'
const VISIBLES = 2 // comentarios que se ven sin desplegar

const Persona = ({ id, nombre, onPerfil }) => (
  <button type="button" onClick={() => onPerfil(id)} className="foto-nombre">{nombre}</button>
)
// «Luis, Pepa y tú»
const enFrase = partes => partes.map((p, i) => <Fragment key={i}>{i > 0 && (i === partes.length - 1 ? ' y ' : ', ')}{p}</Fragment>)

// Una foto ocupa toda la tarjeta, con su forma (sin pasarse de alta: que las reacciones queden a la vista). Si hay varias, asoma la siguiente
function Fotos({ fotos, alt, onAbrir }) {
  const [forma, setForma] = useState(1)
  const varias = fotos.length > 1
  const medir = e => { if (!varias) setForma(Math.min(1.8, Math.max(0.9, e.target.naturalWidth / e.target.naturalHeight || 1))) }
  return (
    <div className={`foto-fotos${varias ? ' varias' : ''}`}>
      {fotos.map((f, n) => (
        <button key={f} type="button" style={{ aspectRatio: forma }} aria-label={varias ? `Ver la foto ${n + 1} de ${fotos.length}` : 'Ver la foto entera'} onClick={() => onAbrir(n)}>
          <Foto src={f} alt={alt} loading="lazy" onLoad={medir} />
        </button>
      ))}
    </div>
  )
}

// Las cinco de siempre, a la vista. Se puede poner más de una; debajo, quién ha puesto cada cual
function Reacciones({ puestas, userId, onPerfil, onReaccionar }) {
  const { miembros } = useGrupo()
  const { mias, otros, total } = deQuien(puestas, userId)
  const quienes = otros.map(o => ({ ...o, m: miembros.find(m => m.id === o.id) })).filter(o => o.m)
  return (
    <>
      <div className="foto-reacciones">
        {REACCIONES.map(({ emoji, nombre }) => {
          const n = total[emoji] || 0, mia = mias.includes(emoji)
          return (
            <button key={emoji} type="button" aria-pressed={mia} aria-label={n ? `${nombre}, ${n}` : nombre} onClick={() => onReaccionar(emoji, mia)}>
              <span aria-hidden="true">{emoji}</span>{n > 0 && <b aria-hidden="true">{n}</b>}
            </button>
          )
        })}
      </div>
      {quienes.length > 0 && <p className="foto-quienes">{enFrase([
        ...quienes.map(o => <Fragment key={o.id}><Persona id={o.id} nombre={PRIMERO(o.m.display_name)} onPerfil={onPerfil} /> {o.emojis.join('')}</Fragment>),
        ...(mias.length ? [<Fragment key="yo">tú {mias.join('')}</Fragment>] : []),
      ])}</p>}
    </>
  )
}

export default function TarjetaFoto({ post, userId, avatar, puedeBorrar, onPerfil, onBar, onVerFotos, onReaccionar, onComentar, onBorrarComentario, onBorrar, onEtiquetas, onQuitarme }) {
  const [texto, setTexto] = useState('')
  const [todos, setTodos] = useState(false)
  const [menu, setMenu] = useState(false)
  const [elegidos, setElegidos] = useState(null) // amigos de la foto mientras se cambian; null = sin editar
  const [guardando, setGuardando] = useState(false)
  const fotos = [...(post.image_url ? [post.image_url] : []), ...[...(post.bar_fotos || [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).map(f => f.image_url)]
  const comentarios = [...(post.post_comentarios || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const vistos = todos ? comentarios : comentarios.slice(-VISIBLES)
  const nombre = post.profiles?.display_name || 'Alguien'
  const esMio = post.user_id === userId
  const etiquetas = post.post_etiquetas || []
  const salgo = etiquetas.some(e => e.user_id === userId)
  const con = [
    ...etiquetas.filter(e => e.user_id !== userId).map(e => ['con ', <Persona key={e.user_id} id={e.user_id} nombre={PRIMERO(e.profiles?.display_name)} onPerfil={onPerfil} />]),
    ...(salgo ? [['', 'contigo']] : []),
  ].map(([prep, quien], i) => <Fragment key={i}>{i === 0 && prep}{quien}</Fragment>)
  const cuando = cuandoFue(post.created_at)

  // El campo se vacía al momento; si no se pudo enviar, vuelve lo escrito
  async function enviar() {
    const t = texto
    if (!t.trim()) return
    setTexto('')
    if (!(await onComentar(post.id, t))) setTexto(x => x || t)
  }
  async function guardarAmigos() {
    setGuardando(true)
    const ok = await onEtiquetas(post.id, etiquetas.map(e => e.user_id), elegidos)
    setGuardando(false)
    if (ok) { setElegidos(null); setMenu(false) }
  }

  return (
    <article id={`post-${post.id}`} className="foto-card" aria-label={`Publicación de ${nombre}`}>
      <header className="foto-cabecera">
        {avatar(post.profiles, post.user_id, 36)}
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="foto-quien"><Persona id={post.user_id} nombre={con.length ? PRIMERO(nombre) : nombre} onPerfil={onPerfil} />{con.length > 0 && <>, {enFrase(con)}</>}</p>
          <p className="foto-sitio">{post.bares?.name
            ? <>En <button type="button" onClick={() => onBar(post.bar_id)}>{post.bares.name.trim()}</button>, <time dateTime={post.created_at}>{cuando}</time></>
            : <time dateTime={post.created_at}>{cuando[0].toUpperCase() + cuando.slice(1)}</time>}</p>
        </div>
        {(esMio || salgo || puedeBorrar) && <button type="button" className="foto-mas" aria-label="Más opciones" aria-expanded={menu} onClick={() => { setMenu(m => !m); setElegidos(null) }}><Icono n="mas" size={20} solo /></button>}
      </header>

      {menu && !elegidos && (
        <div className="foto-menu">
          {esMio && <button type="button" onClick={() => setElegidos(etiquetas.map(e => e.user_id))}><Icono n="amigos" />{etiquetas.length ? 'Cambiar quién sale' : 'Etiquetar amigos'}</button>}
          {salgo && <button type="button" onClick={async () => { if (await confirmar('¿Quitarte de esta foto?')) onQuitarme(post.id) }}><Icono n="cerrar" />Quitarme</button>}
          {puedeBorrar && <button type="button" onClick={async () => { if (await confirmar('¿Eliminar esta publicación?', fotos.length && post.bar_id ? { detalle: 'Sus fotos se borrarán también de la ficha del bar.' } : undefined)) onBorrar(post.id) }}><Icono n="papelera" />Eliminar</button>}
        </div>
      )}
      {elegidos && (
        <div style={{ padding: '0 14px 12px' }}>
          <SelectorAmigos userId={userId} elegidos={elegidos} onChange={setElegidos} disabled={guardando} />
          <div className="foto-menu" style={{ padding: 0 }}>
            <button type="button" className="fuerte" onClick={guardarAmigos} disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button>
            <button type="button" onClick={() => setElegidos(null)} disabled={guardando}>Cancelar</button>
          </div>
        </div>
      )}

      {fotos.length > 0 && <Fotos fotos={fotos} alt={post.text || `Foto de ${nombre}`} onAbrir={n => onVerFotos(fotos, n)} />}
      {post.text && <p className={`foto-texto${fotos.length ? '' : ' solo'}`}>{post.text}</p>}

      <Reacciones puestas={post.post_likes || []} userId={userId} onPerfil={onPerfil} onReaccionar={(emoji, mia) => onReaccionar(post.id, emoji, mia)} />

      <div className="foto-comentarios">
        {comentarios.length > VISIBLES && !todos && <button type="button" className="foto-ver" onClick={() => setTodos(true)}>Ver los {comentarios.length} comentarios</button>}
        {vistos.map(c => (
          <div key={c.id} className="foto-comentario">
            {avatar(c.profiles, c.user_id, 28)}
            <div style={{ flex: 1, minWidth: 0 }}>
              <Persona id={c.user_id} nombre={PRIMERO(c.profiles?.display_name)} onPerfil={onPerfil} />
              <p>{c.text}</p>
            </div>
            {c.user_id === userId && <button type="button" className="foto-fuera" aria-label="Eliminar comentario" onClick={async () => { if (await confirmar('¿Eliminar este comentario?')) onBorrarComentario(c.id) }}><Icono n="cerrar" size={14} solo /></button>}
          </div>
        ))}
        <div className="foto-escribir">
          <input value={texto} maxLength={500} onChange={e => setTexto(e.target.value)} onKeyDown={e => e.key === 'Enter' && enviar()} placeholder="Comenta…" aria-label="Escribir un comentario" />
          {texto.trim() && <button type="button" className="send-btn" aria-label="Enviar comentario" onClick={enviar}><Icono n="enviar" size={16} solo /></button>}
        </div>
      </div>
    </article>
  )
}
