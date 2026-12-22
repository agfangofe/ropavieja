import { useEffect, useRef, useState } from 'react'

// Al tocar un aviso del móvil se abre lo que anuncia. El service worker deja el id del aviso en un
// «buzón» (una caché) y además lo pone en la dirección o manda un mensaje: en el iPhone la dirección o el
// mensaje a veces se pierden, y así siempre queda el buzón.
const BUZON = 'barrio-aviso', CARTA = '/aviso', CADUCA = 2 * 60 * 1000
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

const url = new URL(location.href)
const enLaDireccion = url.searchParams.get('aviso')
if (enLaDireccion !== null) {
  url.searchParams.delete('aviso')
  history.replaceState(history.state, '', url)
}

async function recoger() {
  try {
    if (!(await caches.has(BUZON))) return null
    const buzon = await caches.open(BUZON)
    const carta = await buzon.match(CARTA)
    if (!carta) return null
    await buzon.delete(CARTA)
    const { id, cuando } = await carta.json()
    return ID.test(id) && Date.now() - cuando < CADUCA ? id : null
  } catch { return null }
}

// listo: ya hay sesión y grupo, y se puede abrir algo. abrir: ref a la función que recibe el id
export function useAvisoTocado(listo, abrir) {
  const [id, setId] = useState(() => (ID.test(enLaDireccion) ? enLaDireccion : null))
  const ultimo = useRef(id) // el mismo aviso puede llegar por dos caminos

  useEffect(() => {
    const mirar = async () => {
      if (document.visibilityState !== 'visible') return
      const nuevo = await recoger()
      if (nuevo && nuevo !== ultimo.current) { ultimo.current = nuevo; setId(nuevo) }
    }
    mirar()
    document.addEventListener('visibilitychange', mirar)
    navigator.serviceWorker?.addEventListener('message', mirar)
    return () => {
      document.removeEventListener('visibilitychange', mirar)
      navigator.serviceWorker?.removeEventListener('message', mirar)
    }
  }, [])

  useEffect(() => {
    if (!id || !listo) return
    setId(null)
    abrir.current?.(id)
  }, [id, listo, abrir])
}
