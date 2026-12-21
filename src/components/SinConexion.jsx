import { useEffect, useState } from 'react'
import Icono from './Icono'

// Franja fina cuando no hay red: lo que se ve es lo último que se cargó
export default function SinConexion() {
  const [sinRed, setSinRed] = useState(() => navigator.onLine === false)
  useEffect(() => {
    const off = () => setSinRed(true), on = () => setSinRed(false)
    window.addEventListener('offline', off); window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [])
  if (!sinRed) return null
  return (
    <div role="status" style={{display:'flex',alignItems:'center',gap:8,background:'var(--chrome)',color:'var(--on-chrome)',fontSize:13,fontWeight:600,padding:'8px 16px'}}>
      <Icono n="sinRed" size={16} solo/>
      <span>Sin conexión. Ves lo último que se cargó.</span>
    </div>
  )
}
