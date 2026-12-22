import Foto from './Foto'
import { useEffect, useRef, useState } from 'react'
import Icono from './Icono'

// Fotos enteras a pantalla completa; si hay varias se pasa de una a otra deslizando
export default function Visor({ fotos, inicial = 0, onClose }) {
  const tira = useRef(null)
  const [i, setI] = useState(inicial)
  useEffect(() => { const t = tira.current; if (t) t.scrollLeft = inicial * t.clientWidth }, [inicial])
  useEffect(() => {
    const k = e => {
      if (e.key === 'Escape') onClose()
      const paso = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (paso) tira.current?.scrollBy({ left: paso * tira.current.clientWidth, behavior: 'smooth' })
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div role="dialog" aria-modal="true" aria-label="Foto a pantalla completa" style={{ position: 'fixed', inset: 0, background: 'black', zIndex: 500 }}>
      <div ref={tira} onScroll={e => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} onClick={onClose} className="tira-fotos" style={{ height: '100%' }}>
        {fotos.map(f => <div key={f} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Foto src={f} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></div>)}
      </div>
      {fotos.length > 1 && <div style={{ position: 'absolute', top: 'max(18px, env(safe-area-inset-top))', left: 0, right: 0, textAlign: 'center', color: 'white', fontSize: 13, fontWeight: 600, pointerEvents: 'none' }}>{i + 1} de {fotos.length}</div>}
      <button onClick={onClose} aria-label="Cerrar" style={{ position: 'absolute', top: 'max(10px, env(safe-area-inset-top))', right: 10, width: 40, height: 40, borderRadius: '50%', background: 'rgba(0,0,0,.5)', border: 'none', color: 'white', cursor: 'pointer' }}><Icono n="cerrar" size={20} solo /></button>
    </div>
  )
}
