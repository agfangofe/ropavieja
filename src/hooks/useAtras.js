import { useEffect, useRef } from 'react'

// Botón «atrás» del móvil: cada pantalla superpuesta (ficha de bar, perfil, panel...) ocupa un paso
// del historial, así que «atrás» la cierra en vez de sacarte de la app.
// capas: de la de abajo a la de arriba, [{ abierta: boolean, cerrar: () => void }]
// listo: ya se sabe si hay sesión; hasta entonces no se toca el historial, que al refrescar conserva sus pasos
export function useAtras(capas, listo) {
  const actuales = useRef(capas)
  actuales.current = capas
  const pasos = useRef(history.state?.barrio || 0) // entradas de historial que hemos añadido nosotros
  const ignorar = useRef(0)  // «popstate» que provocamos nosotros al retroceder
  const abiertas = capas.filter(c => c.abierta).length

  useEffect(() => {
    const alRetroceder = () => {
      if (ignorar.current > 0) { ignorar.current--; return }
      if (pasos.current === 0) return // no es nuestro: el navegador sigue su camino
      pasos.current--
      const arriba = [...actuales.current].reverse().find(c => c.abierta)
      arriba?.cerrar()
    }
    window.addEventListener('popstate', alRetroceder)
    return () => window.removeEventListener('popstate', alRetroceder)
  }, [])

  // Se ajusta el historial al número de capas abiertas; así también cuadra si se cierran con su botón
  useEffect(() => {
    if (!listo) return
    while (pasos.current < abiertas) { history.pushState({ barrio: pasos.current + 1 }, ''); pasos.current++ }
    if (pasos.current > abiertas) {
      const sobran = pasos.current - abiertas
      pasos.current = abiertas
      ignorar.current++
      history.go(-sobran)
    }
  })
}
