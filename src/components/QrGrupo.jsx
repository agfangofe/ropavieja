import CerrarHoja from './CerrarHoja'
import { useEffect, useMemo } from 'react'
import qrcode from 'qrcode-generator'
import { enlaceInvitacion } from '../lib/invitacion'

// El QR lleva el mismo enlace de invitación: se lee con la cámara del móvil y, si se anula el enlace, deja de valer.
export default function QrGrupo({ grupo, onClose }) {
  const { trazo, lado } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(enlaceInvitacion(grupo.codigo))
    qr.make()
    const n = qr.getModuleCount()
    let d = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`
    return { trazo: d, lado: n + 8 } // 4 de margen blanco por lado, para que se lea bien
  }, [grupo.codigo])

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="overlay" style={{ zIndex: 210 }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="QR para entrar en el grupo" style={{ textAlign: 'center' }}>
        <div className="sheet-handle" />
        <CerrarHoja onClose={onClose} />
        <div className="sheet-title" style={{ marginBottom: 6, overflowWrap: 'break-word' }}>Entrar en «{grupo.nombre}»</div>
        <p style={{ fontSize: 14, color: 'var(--gray-600)', lineHeight: 1.45 }}>Que tu amigo lo enfoque con la cámara de su móvil.</p>
        <svg viewBox={`0 0 ${lado} ${lado}`} role="img" aria-label="Código QR de la invitación" shapeRendering="crispEdges" style={{ display: 'block', width: '100%', maxWidth: 300, margin: '14px auto', borderRadius: 12 }}>
          <rect width={lado} height={lado} fill="#fff" /><path d={trazo} fill="#000" />
        </svg>
        <button className="primary-btn" autoFocus onClick={onClose}>Listo</button>
      </div>
    </div>
  )
}
