import Foto from './Foto'
import { Fragment, useRef, useState } from 'react'
import Icono from './Icono'
import ConQuien from './ConQuien'
import { useGrupo } from '../hooks/useGrupos'
import { confirmar } from '../lib/ui'

const PRIMERO = n => n?.trim().split(' ')[0] || 'Alguien'
const VISIBLES = 2 // comentarios que se ven sin desplegar

const Persona = ({ id, nombre, onPerfil }) => (
  <button type="button" onClick={() => onPerfil(id)} className="foto-nombre">{nombre}</button>
)

// «Le gusta a Ana, Luis y a ti»: con nombres, que para eso sois amigos
function Gustos({ likes, userId, onPerfil }) {
  const { miembros } = useGrupo()
  const otros = likes.filter(l => l.user_id !== userId).map(l => miembros.find(m => m.id === l.user_id)).filter(Boolean)
  const yo = likes.some(l => l.user_id === userId)
  if (!otros.length) return yo ? <div className="foto-gustos">Te gusta</div> : null
  const nombrados = otros.slice(0, 3), resto = otros.length - nombrados.length
  const partes = [
    ...nombrados.map(m => <Persona key={m.id} id={m.id} nombre={PRIMERO(m.display_name)} onPerfil={onPerfil} />),
    resto > 0 && `${resto} más`,
    yo && 'a ti',
  ].filter(Boolean)
  return <div className="foto-gustos">Le gusta a {partes.map((p, i) => <Fragment key={i}>{i > 0 && (i === partes.length - 1 ? ' y ' : ', ')}{p}</Fragment>)}</div>
}

// Las fotos a todo el ancho. Un toque la abre entera; dos, me gusta
function Fotos({ fotos, alt, onAbrir, onGusta }) {
  const [i, setI] = useState(0)
  const [forma, setForma] = useState(4 / 5)
  const [late, setLate] = useState(0)
  const espera = useRef(null)
  const varias = fotos.length > 1

  function tocar(n) {
    if (espera.current) {
      clearTimeout(espera.current); espera.current = null
      setLate(x => x + 1); onGusta()
    } else espera.current = setTimeout(() => { espera.current = null; onAbrir(n) }, 260)
  }
  // Una sola foto se ve con su forma, sin pasarse de alta ni de baja; varias, todas igual
  const medir = e => { if (!varias) setForma(Math.min(1.8, Math.max(4 / 5, e.target.naturalWidth / e.target.naturalHeight || 1))) }

  return (
    <div style={{ position: 'relative' }}>
      <div className="tira-fotos" style={{ aspectRatio: forma }} onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {fotos.map((f, n) => (
          <button key={f} type="button" aria-label={varias ? `Foto ${n + 1} de ${fotos.length}` : 'Ver la foto entera'} onClick={() => tocar(n)}>
            <Foto src={f} alt={alt} loading="lazy" onLoad={medir} />
          </button>
        ))}
      </div>
      {varias && <span className="foto-cuenta">{i + 1}/{fotos.length}</span>}
      {late > 0 && <span key={late} className="foto-latido" aria-hidden="true"><svg width="96" height="96" viewBox="0 0 24 24" fill="white"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg></span>}
    </div>
  )
}

export default function TarjetaFoto({ post, userId, avatar, cuando, puedeBorrar, onPerfil, onBar, onVerFotos, onLike, onComentar, onBorrarComentario, onBorrar, onEtiquetas, onQuitarme }) {
  const [texto, setTexto] = useState('')
  const [todos, setTodos] = useState(false)
  const campo = useRef(null)
  const fotos = [...(post.image_url ? [post.image_url] : []), ...[...(post.bar_fotos || [])].sort((a, b) => a.created_at.localeCompare(b.created_at)).map(f => f.image_url)]
  const comentarios = [...(post.post_comentarios || [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
  const vistos = todos ? comentarios : comentarios.slice(-VISIBLES)
  const nombre = post.profiles?.display_name || 'Alguien'

  // El campo se vacía al momento; si no se pudo enviar, vuelve lo escrito
  async function enviar() {
    const t = texto
    if (!t.trim()) return
    setTexto('')
    if (!(await onComentar(post.id, t))) setTexto(x => x || t)
  }

  return (
    <article id={`post-${post.id}`} className="foto-card" aria-label={`Publicación de ${nombre}`}>
      <header className="foto-cabecera">
        {avatar(post.profiles, post.user_id, 36)}
        <div style={{ flex: 1, minWidth: 0 }}>
          <Persona id={post.user_id} nombre={nombre} onPerfil={onPerfil} />
          {post.bares?.name && <button type="button" className="foto-sitio" onClick={() => onBar(post.bar_id)}><Icono n="pin" />{post.bares.name.trim()}</button>}
        </div>
        {puedeBorrar && <button type="button" className="foto-quitar" aria-label="Eliminar publicación" onClick={async () => { if (await confirmar('¿Eliminar esta publicación?', fotos.length && post.bar_id ? { detalle: 'Sus fotos se borrarán también de la ficha del bar.' } : undefined)) onBorrar(post.id) }}><Icono n="papelera" size={17} solo /></button>}
      </header>

      {fotos.length > 0
        ? <Fotos fotos={fotos} alt={post.text || `Foto de ${nombre}`} onAbrir={n => onVerFotos(fotos, n)} onGusta={() => { if (!post.userLiked) onLike(post.id, false) }} />
        : post.text && <p className="foto-solo-texto">{post.text}</p>}

      <div className="foto-acciones">
        <button type="button" aria-pressed={post.userLiked} aria-label="Me gusta" onClick={() => onLike(post.id, post.userLiked)} style={{ color: post.userLiked ? 'var(--red)' : 'var(--ink)' }}>
          <Icono n="corazon" size={25} solo fill={post.userLiked ? 'currentColor' : 'none'} />
        </button>
        <button type="button" aria-label="Comentar" onClick={() => campo.current?.focus()}><Icono n="chat" size={25} solo /></button>
      </div>

      <div className="foto-pie">
        <Gustos likes={post.post_likes || []} userId={userId} onPerfil={onPerfil} />
        {fotos.length > 0 && post.text && <p><Persona id={post.user_id} nombre={PRIMERO(nombre)} onPerfil={onPerfil} /> {post.text}</p>}
        <ConQuien etiquetas={post.post_etiquetas} userId={userId} esMio={post.user_id === userId} onGuardar={(antes, ahora) => onEtiquetas(post.id, antes, ahora)} onOpenProfile={onPerfil} onQuitarme={async () => { if (await confirmar('¿Quitarte de esta foto?')) onQuitarme(post.id) }} />
        {comentarios.length > VISIBLES && !todos && <button type="button" className="foto-mas" onClick={() => setTodos(true)}>Ver los {comentarios.length} comentarios</button>}
        {vistos.map(c => (
          <div key={c.id} className="foto-comentario">
            <p><Persona id={c.user_id} nombre={PRIMERO(c.profiles?.display_name)} onPerfil={onPerfil} /> {c.text}</p>
            {c.user_id === userId && <button type="button" aria-label="Eliminar comentario" onClick={async () => { if (await confirmar('¿Eliminar este comentario?')) onBorrarComentario(c.id) }}><Icono n="cerrar" size={14} solo /></button>}
          </div>
        ))}
        <div className="foto-escribir">
          <input ref={campo} value={texto} maxLength={500} onChange={e => setTexto(e.target.value)} onKeyDown={e => e.key === 'Enter' && enviar()} placeholder={`Dile algo a ${post.user_id === userId ? 'tus amigos' : PRIMERO(nombre)}…`} aria-label="Escribir un comentario" />
          {texto.trim() && <button type="button" onClick={enviar}>Enviar</button>}
        </div>
        <time dateTime={post.created_at}>{cuando}</time>
      </div>
    </article>
  )
}
