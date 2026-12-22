import { Fragment, useState } from 'react'
import Icono from './Icono'
import SelectorAmigos from './SelectorAmigos'

const enlace = { background:'none', border:'none', color:'var(--gray-400)', fontSize:12, textDecoration:'underline', cursor:'pointer', padding:'4px 0 4px 8px' }

// Línea "con Marta y Luis" de un post. El autor puede cambiarla cuando quiera
// y cada etiquetado puede quitarse.
export default function ConQuien({ etiquetas, userId, esMio, onOpenProfile, onQuitarme, onGuardar }) {
  const [elegidos, setElegidos] = useState(null) // null = sin editar
  const [guardando, setGuardando] = useState(false)
  const lista = etiquetas || []
  const n = lista.length
  const yo = lista.some(e => e.user_id === userId), otros = lista.filter(e => e.user_id !== userId)
  if (!n && !esMio) return null

  async function guardar() {
    setGuardando(true)
    const ok = await onGuardar(lista.map(e => e.user_id), elegidos)
    setGuardando(false)
    if (ok) setElegidos(null)
  }

  if (elegidos) return (
    <div style={{ padding:'6px 0 10px' }}>
      <SelectorAmigos userId={userId} elegidos={elegidos} onChange={setElegidos} disabled={guardando} />
      <div style={{ display:'flex', gap:8 }}>
        <button type="button" onClick={guardar} disabled={guardando} style={{ background:'var(--red)', color:'white', border:'none', borderRadius:8, padding:'8px 16px', fontSize:13, fontWeight:700, cursor:'pointer' }}>{guardando ? 'Guardando...' : 'Guardar'}</button>
        <button type="button" onClick={() => setElegidos(null)} disabled={guardando} style={{ background:'none', border:'none', color:'var(--gray-600)', fontSize:13, cursor:'pointer' }}>Cancelar</button>
      </div>
    </div>
  )

  const editar = () => setElegidos(lista.map(e => e.user_id))
  return (
    <div className="con-quien" style={{ color:'var(--gray-600)' }}>
      {n > 0 && <><Icono n="amigos"/>{otros.length > 0 && 'con '}{otros.map((e, i) => (
        <Fragment key={e.user_id}>
          {i > 0 && (i === otros.length - 1 && !yo ? ' y ' : ', ')}
          <span role="button" tabIndex={0} onClick={() => onOpenProfile(e.user_id)} style={{ fontWeight:700, color:'var(--ink)', cursor:'pointer' }}>{e.profiles?.display_name?.trim().split(' ')[0] || 'alguien'}</span>
        </Fragment>
      ))}{yo && <>{otros.length > 0 && ' y '}<b style={{ color:'var(--ink)' }}>contigo</b></>}</>}
      {esMio && <button type="button" onClick={editar} style={n ? enlace : { ...enlace, paddingLeft:0, textDecoration:'none', fontWeight:600 }}>{n ? 'Cambiar' : <><Icono n="amigos"/>Etiquetar amigos</>}</button>}
      {yo && <button type="button" onClick={onQuitarme} style={enlace}>Quitarme</button>}
    </div>
  )
}
