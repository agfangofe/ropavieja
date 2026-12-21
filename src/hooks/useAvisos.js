import { useCallback, useEffect, useState } from 'react'
import { pushState, enablePush, syncPush, registerSW } from '../lib/push'

const CAMBIO = 'barrio:avisos' // se activan en un sitio y los demás se enteran

// Cómo están los avisos en este móvil: null (mirando) | 'on' | 'default' | 'denied' | 'ios-install' | 'unsupported'
export function useAvisos(userId, inicial = null) {
  const [estado, setEstado] = useState(inicial)
  const [cargando, setCargando] = useState(false)

  useEffect(() => {
    let vivo = true
    const mirar = async () => { const s = await pushState().catch(() => 'unsupported'); if (vivo) setEstado(s) }
    ;(async () => {
      await registerSW()
      await syncPush(userId).catch(() => {})
      await mirar()
    })()
    window.addEventListener(CAMBIO, mirar)
    return () => { vivo = false; window.removeEventListener(CAMBIO, mirar) }
  }, [userId])

  // Debe llamarse desde un toque: el móvil no deja pedir el permiso de otra forma
  const activar = useCallback(async () => {
    setCargando(true)
    let s = 'default'
    try { s = await enablePush(userId) } catch (e) { console.error(e); s = 'fallo' } finally { setCargando(false) }
    setEstado(s === 'fallo' ? 'default' : s)
    window.dispatchEvent(new Event(CAMBIO))
    return s
  }, [userId])

  return { estado, cargando, activar }
}
