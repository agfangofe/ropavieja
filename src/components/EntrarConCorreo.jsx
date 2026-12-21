import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// Entrar sin Google: llega un código al correo. Código y no enlace, porque en el iPhone
// el enlace se abriría en Safari y no en la app instalada.
const ESPERA = 60 // segundos que pide Supabase entre un correo y el siguiente

const campo = { width: '100%', boxSizing: 'border-box', background: '#2A2926', color: 'var(--on-chrome)', border: '1px solid var(--chrome-soft)', borderRadius: 12, padding: '14px 16px', fontFamily: 'inherit', fontSize: 16 }
const boton = { width: '100%', background: 'var(--red)', color: 'var(--on-chrome)', border: 'none', borderRadius: 12, padding: '14px 24px', fontFamily: "'Instrument Sans', sans-serif", fontSize: 16, fontWeight: 700, cursor: 'pointer' }
const enlace = { background: 'none', border: 'none', color: '#C9C5BC', textDecoration: 'underline', fontFamily: 'inherit', fontSize: 14, padding: 10, cursor: 'pointer' }

function explicar(error) {
  if (error.code === 'otp_expired' || error.status === 403) return 'El código no es correcto o ha caducado'
  if (error.status === 429) return 'Demasiados intentos seguidos. Espera un poco y prueba otra vez'
  if (error.code === 'email_address_invalid' || error.code === 'validation_failed') return 'Revisa el correo, parece que no está bien escrito'
  return 'No se ha podido. Prueba otra vez en un momento'
}

export default function EntrarConCorreo() {
  const [paso, setPaso] = useState('cerrado') // cerrado → correo → codigo
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [espera, setEspera] = useState(0)

  useEffect(() => {
    if (!espera) return
    const t = setTimeout(() => setEspera(espera - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  async function intentar(accion) {
    if (ocupado) return
    setOcupado(true); setError('')
    try {
      const { error } = await accion()
      if (error) { console.warn(error); setError(explicar(error)); return false }
      return true
    } catch (e) { console.warn(e); setError('No hay conexión. Prueba otra vez'); return false }
    finally { setOcupado(false) }
  }

  async function pedirCodigo(e) {
    e?.preventDefault()
    const email = correo.trim()
    // El nombre solo cuenta la primera vez. Sin él, se usa lo de antes de la @ para no enseñar el correo entero
    const full_name = nombre.trim().slice(0, 60) || email.split('@')[0]
    if (await intentar(() => supabase.auth.signInWithOtp({ email, options: { data: { full_name } } }))) {
      setCodigo(''); setPaso('codigo'); setEspera(ESPERA)
    }
  }

  async function comprobar(e) {
    e.preventDefault()
    // Si va bien, useAuth detecta la sesión y la app se abre sola
    await intentar(() => supabase.auth.verifyOtp({ email: correo.trim(), token: codigo, type: 'email' }))
  }

  const aviso = error && <p role="alert" style={{ color: '#FF9C8F', fontSize: 14, margin: 0 }}>{error}</p>
  const caja = { width: '100%', maxWidth: 320, marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'center' }

  if (paso === 'cerrado') return (
    <button type="button" className="google-btn" style={{ marginTop: 12, background: 'transparent', color: 'var(--on-chrome)', border: '1.5px solid #9E9A92' }} onClick={() => setPaso('correo')}>
      <svg className="google-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
      Entrar con mi correo
    </button>
  )

  if (paso === 'correo') return (
    <form style={caja} onSubmit={pedirCodigo}>
      <input style={campo} type="email" required autoFocus autoComplete="email" aria-label="Tu correo" placeholder="Tu correo" value={correo} onChange={e => setCorreo(e.target.value)} />
      <input style={campo} type="text" maxLength={60} autoComplete="name" aria-label="Tu nombre, si es la primera vez" placeholder="Tu nombre (si es la primera vez)" value={nombre} onChange={e => setNombre(e.target.value)} />
      {aviso}
      <button style={{ ...boton, opacity: ocupado ? .6 : 1 }} disabled={ocupado}>{ocupado ? 'Enviando…' : 'Enviarme un código'}</button>
    </form>
  )

  return (
    <form style={caja} onSubmit={comprobar}>
      <p style={{ color: '#C9C5BC', fontSize: 14, lineHeight: 1.5, margin: 0, overflowWrap: 'break-word' }}>Te hemos enviado un código a <b style={{ color: 'var(--on-chrome)' }}>{correo.trim()}</b>. Si no lo ves, mira en spam.</p>
      <input style={{ ...campo, fontSize: 24, letterSpacing: 6, textAlign: 'center' }} type="text" inputMode="numeric" autoComplete="one-time-code" required autoFocus aria-label="Código" placeholder="Código" value={codigo} onChange={e => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 10))} />
      {aviso}
      <button style={{ ...boton, opacity: ocupado || codigo.length < 6 ? .6 : 1 }} disabled={ocupado || codigo.length < 6}>{ocupado ? 'Un momento…' : 'Entrar'}</button>
      <div>
        <button type="button" style={{ ...enlace, opacity: espera ? .6 : 1 }} disabled={!!espera || ocupado} onClick={pedirCodigo}>{espera ? `Reenviar en ${espera} s` : 'Reenviar código'}</button>
        <button type="button" style={enlace} onClick={() => { setPaso('correo'); setError('') }}>Cambiar correo</button>
      </div>
    </form>
  )
}
