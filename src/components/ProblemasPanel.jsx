import CerrarHoja from './CerrarHoja'
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { chk, toast } from '../lib/ui'
import { movil } from '../lib/problemas'

// Lo que la gente ha contado con «¿Algo no va bien?». Solo lo ve quien lleva la app.
export default function ProblemasPanel({ onClose }) {
  const [lista, setLista] = useState(null) // null = cargando, false = error
  const [foto, setFoto] = useState(null) // { id, url } de la captura abierta

  useEffect(() => {
    let vivo = true
    supabase.from('problemas').select('*').order('resuelto').order('created_at', { ascending: false }).limit(50)
      .then(({ data, error }) => { if (vivo) setLista(error ? false : data) })
    return () => { vivo = false }
  }, [])

  async function verCaptura({ id, captura }) {
    if (foto?.id === id) { setFoto(null); return }
    try { setFoto({ id, url: (await chk(supabase.storage.from('capturas').createSignedUrl(captura, 600))).data.signedUrl }) } catch { toast('No se pudo abrir la captura', 'error') }
  }
  async function marcar(p) {
    try {
      await chk(supabase.from('problemas').update({ resuelto: !p.resuelto }).eq('id', p.id))
      setLista(l => l.map(x => x.id === p.id ? { ...x, resuelto: !p.resuelto } : x))
    } catch { toast('No se pudo guardar', 'error') }
  }
  const enlace = { background: 'none', border: 'none', color: 'var(--red-dark)', fontSize: 13, fontWeight: 600, textDecoration: 'underline', cursor: 'pointer', padding: '8px 0', fontFamily: 'var(--font-body)' }
  const dato = { fontSize: 12, color: 'var(--gray-600)', marginTop: 4, overflowWrap: 'break-word', lineHeight: 1.45 }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Problemas avisados">
        <div className="sheet-handle" />
        <CerrarHoja onClose={onClose} />
        <div className="sheet-title" style={{ marginBottom: 6 }}>Problemas avisados</div>
        {lista === null && <p style={dato}>Cargando…</p>}
        {lista === false && <p style={dato}>No se han podido cargar. Cierra y prueba otra vez.</p>}
        {lista?.length === 0 && <p style={dato}>Nadie ha avisado de nada todavía.</p>}
        {lista && lista.map(p => (
          <div key={p.id} style={{ padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
              <b style={{ color: 'var(--ink)' }}>{p.nombre || 'Alguien'}{p.resuelto ? ' · ✓ resuelto' : ''}</b>
              <span style={{ color: 'var(--gray-600)', flexShrink: 0 }}>{new Date(p.created_at).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div style={{ fontSize: 14, color: 'var(--ink)', lineHeight: 1.5, marginTop: 4, whiteSpace: 'pre-wrap', overflowWrap: 'break-word' }}>{p.texto}</div>
            <div style={dato}>{[movil(p.navegador || ''), p.pantalla].filter(Boolean).join(' · ')}</div>
            {p.ultimo_error && <div style={dato}>Error técnico: {p.ultimo_error}</div>}
            {foto?.id === p.id && <img src={foto.url} alt="Captura del problema" style={{ display: 'block', width: '100%', borderRadius: 12, border: '1px solid var(--border)', marginTop: 10 }} />}
            <div style={{ display: 'flex', gap: 18 }}>
              {p.captura && <button style={enlace} onClick={() => verCaptura(p)}>{foto?.id === p.id ? 'Ocultar captura' : 'Ver captura'}</button>}
              <button style={enlace} onClick={() => marcar(p)}>{p.resuelto ? 'Volver a abrir' : 'Marcar como resuelto'}</button>
            </div>
          </div>
        ))}
        <button className="cancel-lnk" style={{ color: 'var(--gray-600)' }} onClick={onClose}>Cerrar</button>
      </div>
    </div>
  )
}
