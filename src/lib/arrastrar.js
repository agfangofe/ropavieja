// Arrastrar hacia abajo la barrita de una ficha (.sheet-handle) la cierra, como en las apps del móvil.
// Se instala una sola vez para todas las fichas; cerrar = pulsar su fondo, que ya sabe cerrarla.
const DISTANCIA = 110   // píxeles arrastrados a partir de los cuales se cierra
const VELOCIDAD = 0.6   // o un gesto rápido (px por ms)

export function instalarArrastreDeFichas() {
  let activo = null

  const alMover = e => {
    if (!activo || e.pointerId !== activo.id) return
    const dy = Math.max(0, e.clientY - activo.y0)
    activo.dy = dy
    activo.hoja.style.transform = `translateY(${dy}px)`
    activo.fondo.style.opacity = String(Math.max(0.3, 1 - dy / 400))
  }

  const volver = (hoja, fondo) => {
    hoja.style.transition = 'transform .2s ease'
    hoja.style.transform = ''
    fondo.style.transition = 'opacity .2s ease'
    fondo.style.opacity = ''
    setTimeout(() => { hoja.style.transition = ''; fondo.style.transition = '' }, 220)
  }

  const alSoltar = e => {
    if (!activo || e.pointerId !== activo.id) return
    const { hoja, fondo, dy, t0 } = activo
    activo = null
    window.removeEventListener('pointermove', alMover)
    window.removeEventListener('pointerup', alSoltar)
    window.removeEventListener('pointercancel', alSoltar)
    const rapido = dy / Math.max(1, performance.now() - t0) > VELOCIDAD
    if (dy > DISTANCIA || (rapido && dy > 30)) {
      hoja.style.transition = 'transform .18s ease'
      hoja.style.transform = 'translateY(105%)'
      setTimeout(() => {
        fondo.click() // la ficha se cierra como si se pulsara fuera
        // Si esta ficha no se cierra así, vuelve a su sitio
        setTimeout(() => { if (hoja.isConnected) volver(hoja, fondo) }, 250)
      }, 160)
    } else {
      volver(hoja, fondo)
    }
  }

  document.addEventListener('pointerdown', e => {
    if (activo || (e.pointerType === 'mouse' && e.button !== 0)) return
    const barra = e.target.closest?.('.sheet-handle')
    const hoja = barra?.closest('.sheet')
    const fondo = hoja?.parentElement
    if (!hoja || !fondo?.classList.contains('overlay')) return
    activo = { id: e.pointerId, y0: e.clientY, dy: 0, t0: performance.now(), hoja, fondo }
    hoja.style.transition = 'none'
    hoja.style.animation = 'none'
    window.addEventListener('pointermove', alMover)
    window.addEventListener('pointerup', alSoltar)
    window.addEventListener('pointercancel', alSoltar)
  })
}
