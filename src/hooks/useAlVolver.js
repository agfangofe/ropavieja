import { useEffect, useRef } from 'react'

// Con la app en segundo plano el móvil corta la conexión y se pierde lo que pase: al volver se pide lo nuevo.
export function useAlVolver(recargar) {
  const actual = useRef(recargar)
  actual.current = recargar
  useEffect(() => {
    let salida = 0
    const mirar = () => {
      if (document.visibilityState === 'hidden') salida = Date.now()
      else if (salida && Date.now() - salida > 5000) actual.current()
    }
    document.addEventListener('visibilitychange', mirar)
    return () => document.removeEventListener('visibilitychange', mirar)
  }, [])
}
