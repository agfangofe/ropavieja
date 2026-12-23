import { useEffect, useRef, useState } from 'react'
import Icono from './Icono'
import { contarProblema } from '../lib/problemas'

// También se usa en la pantalla de error, donde los estilos de App ya no están: por eso lleva los suyos (los colores vienen de index.css).
// Las clases son para la barrita y para poder cerrarla arrastrando.
const tinta = 'var(--ink)', gris = 'var(--gray-600)', rojo = 'var(--red)'
const titulos = 'var(--font-display,system-ui,sans-serif)', cuerpo = 'var(--font-body,system-ui,sans-serif)'
const principal = { width: '100%', background: rojo, color: 'white', border: 'none', borderRadius: 12, padding: 13, fontFamily: titulos, fontSize: 16, fontWeight: 700, cursor: 'pointer' }
const secundario = { width: '100%', background: 'none', border: 'none', color: gris, fontSize: 13, padding: 10, cursor: 'pointer', fontFamily: cuerpo }

export default function ProblemaModal({ onClose }) {
  const [texto, setTexto] = useState('')
  const [imagen, setImagen] = useState(null)
  const [vista, setVista] = useState(null)
  const [estado, setEstado] = useState('escribir') // escribir | enviando | error | enviado
  const fileRef = useRef()
  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  async function enviar() {
    setEstado('enviando')
    try { await contarProblema({ texto, imagen }); setEstado('enviado') } catch (e) { console.error(e); setEstado('error') }
  }
  const listo = texto.trim().length >= 3 && estado !== 'enviando'

  return (
    <div className="overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(26,25,22,0.5)', zIndex: 400, display: 'flex', alignItems: 'flex-end', textAlign: 'left' }} onClick={e => e.target === e.currentTarget && !texto.trim() && onClose()}>
      <div className="sheet" data-arrastre={texto.trim() ? 'no' : undefined} role="dialog" aria-modal="true" aria-label="Contar un problema" style={{ boxSizing: 'border-box', background: 'var(--paper)', color: tinta, borderRadius: '20px 20px 0 0', padding: 18, width: '100%', maxWidth: 480, margin: '0 auto', maxHeight: '88vh', overflowY: 'auto', fontFamily: cuerpo }}>
        <div className="sheet-handle" />
        {estado === 'enviado' ? (
          <div style={{ textAlign: 'center', padding: '14px 0 4px' }} role="status">
            <div style={{ fontSize: 36 }}>🙏</div>
            <div style={{ fontFamily: titulos, fontSize: 20, fontWeight: 800, margin: '8px 0 4px' }}>Gracias, ya ha llegado</div>
            <p style={{ fontSize: 14, color: gris, margin: '0 0 18px' }}>Le echaremos un ojo.</p>
            <button style={principal} onClick={onClose}>Cerrar</button>
          </div>
        ) : <>
          <div style={{ fontFamily: titulos, fontSize: 20, fontWeight: 800, marginBottom: 12 }}>¿Algo no va bien?</div>
          <textarea aria-label="Qué ha pasado" rows={4} maxLength={1000} autoFocus value={texto} onChange={e => setTexto(e.target.value)} placeholder="Cuenta qué querías hacer y qué ha pasado"
            style={{ boxSizing: 'border-box', width: '100%', padding: '10px 12px', border: '1px solid var(--border-strong,#CFCBC3)', borderRadius: 12, fontSize: 16, fontFamily: cuerpo, background: 'var(--gray-50,#F7F6F3)', color: tinta, resize: 'none', marginBottom: 10 }} />
          <input ref={fileRef} type="file" accept="image/*" aria-label="Captura de pantalla" style={{ display: 'none' }} onChange={e => { const f = e.target.files[0]; if (f) { setImagen(f); setVista(URL.createObjectURL(f)) } e.target.value = '' }} />
          {vista ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <img src={vista} alt="Captura elegida" style={{ width: 56, height: 80, objectFit: 'cover', borderRadius: 8 }} />
              <button style={{ ...secundario, width: 'auto', textDecoration: 'underline' }} onClick={() => { setImagen(null); setVista(null) }}>Quitar captura</button>
            </div>
          ) : <button style={{ ...secundario, border: '1.5px dashed var(--gray-200)', borderRadius: 12, marginBottom: 12 }} onClick={() => fileRef.current.click()}><Icono n="foto"/>Añadir una captura (opcional)</button>}
          <p style={{ fontSize: 12, color: gris, lineHeight: 1.45, margin: '0 0 12px' }}>Se envía con tu nombre, tu tipo de móvil y las últimas pantallas que has visto en Barrio.</p>
          {estado === 'error' && <p role="alert" style={{ fontSize: 13, color: 'var(--red-dark,#A8382A)', margin: '0 0 12px' }}>No se ha podido enviar. Prueba otra vez o díselo a quien te invitó.</p>}
          <button style={{ ...principal, opacity: listo ? 1 : 0.5 }} disabled={!listo} onClick={enviar}>{estado === 'enviando' ? 'Enviando…' : 'Enviar'}</button>
          <button style={secundario} onClick={onClose}>Cancelar</button>
        </>}
      </div>
    </div>
  )
}
