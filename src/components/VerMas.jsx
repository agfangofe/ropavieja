import { useEffect, useRef, useState } from 'react'

// Al final de una lista: carga lo siguiente al acercarse. Si falla, se queda el botón para probar otra vez.
// cuantos: los que ya se ven; onMas: pide más y devuelve si han llegado
export default function VerMas({ cuantos, onMas }) {
  const [estado, setEstado] = useState('') // '' | cargando | fallo
  const ref = useRef(null), pedir = useRef(null), ocupado = useRef(false)

  pedir.current = async () => {
    if (ocupado.current) return
    ocupado.current = true; setEstado('cargando')
    const ok = await onMas().catch(() => false)
    ocupado.current = false; setEstado(ok ? '' : 'fallo')
  }
  useEffect(() => {
    const o = new IntersectionObserver(e => { if (e[0].isIntersecting) pedir.current() }, { rootMargin: '600px' })
    o.observe(ref.current)
    return () => o.disconnect()
  }, [cuantos]) // con cada tanda se mira otra vez, por si el final sigue a la vista

  return (
    <button ref={ref} type="button" className="ver-fuera" disabled={estado === 'cargando'} onClick={() => pedir.current()}>
      {estado === 'cargando' ? 'Cargando…' : estado === 'fallo' ? 'No se ha podido cargar. Reintentar' : 'Ver anteriores'}
    </button>
  )
}
