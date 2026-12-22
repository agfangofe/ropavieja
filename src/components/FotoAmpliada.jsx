import Foto from './Foto'
import { useEffect } from 'react'
import Icono from './Icono'

// Muestra una foto a pantalla completa; se cierra tocando fuera o con Escape.
export default function FotoAmpliada({ src, alt = '', onClose }) {
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div onClick={onClose} role="dialog" aria-label="Foto ampliada" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.92)', zIndex: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <Foto src={src} alt={alt} style={{ width: 'min(88vw, 420px)', aspectRatio: '1', objectFit: 'cover', borderRadius: '50%', boxShadow: '0 10px 40px rgba(0,0,0,.5)' }} />
      <button onClick={onClose} aria-label="Cerrar" style={{ position: 'absolute', top: 16, right: 18, background: 'none', border: 'none', color: 'white', fontSize: 24, cursor: 'pointer' }}><Icono n="cerrar" size={16} solo/></button>
    </div>
  )
}
