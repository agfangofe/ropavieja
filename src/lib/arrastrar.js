// Arrastrar hacia abajo la parte de arriba de una ficha (barrita y título) la cierra, como en las apps del móvil.
// Lo marcado con data-arrastre (la foto y el nombre en la ficha del bar) también vale, aunque quede más abajo o sea un botón.
// Se instala una sola vez para todas las fichas; cerrar = pulsar su fondo, que ya sabe cerrarla.
const DISTANCIA = 110   // píxeles arrastrados a partir de los cuales se cierra
const VELOCIDAD = 0.6   // o un gesto rápido (px por ms)
const ZONA = 90         // alto de la franja superior de la ficha que se puede arrastrar
const INTERACTIVO = 'button,a,input,textarea,select,label,summary,[role=button],[contenteditable]'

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

  const terminar = (hoja, fondo, dy, t0) => {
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

  const alSoltar = e => {
    if (!activo || e.pointerId !== activo.id) return
    const { hoja, fondo, dy, t0 } = activo
    activo = null
    window.removeEventListener('pointermove', alMover)
    window.removeEventListener('pointerup', alSoltar)
    window.removeEventListener('pointercancel', alSoltar)
    terminar(hoja, fondo, dy, t0)
  }

  // Con el dedo: vale arrastrar desde cualquier punto de la franja superior (salvo botones y campos),
  // siempre que la ficha esté arriba del todo. Si el gesto es lateral o hacia arriba, se deja pasar.
  let zona = null
  const poner = (z, dy) => {
    z.dy = dy
    z.hoja.style.transform = `translateY(${dy}px)`
    z.fondo.style.opacity = String(Math.max(0.3, 1 - dy / 400))
  }
  document.addEventListener('touchstart', e => {
    zona = null
    if (activo || e.touches.length !== 1) return
    const t = e.target
    if (!t.closest || t.closest('.sheet-handle')) return
    const asa = t.closest('[data-arrastre]'), control = t.closest(INTERACTIVO)
    if (control && control !== asa) return
    const hoja = t.closest('.sheet')
    const fondo = hoja?.parentElement
    if (!hoja || !fondo?.classList.contains('overlay') || hoja.scrollTop > 0) return
    const p = e.touches[0]
    if (!asa && p.clientY - hoja.getBoundingClientRect().top > ZONA) return
    zona = { x0: p.clientX, y0: p.clientY, dy: 0, t0: performance.now(), hoja, fondo, arrastrando: false }
  }, { passive: true })
  document.addEventListener('touchmove', e => {
    if (!zona) return
    const p = e.touches[0]
    const dy = p.clientY - zona.y0, dx = p.clientX - zona.x0
    if (!zona.arrastrando) {
      if (Math.abs(dx) > Math.abs(dy) + 6 || dy < -6) { zona = null; return }
      if (dy < 8) return
      zona.arrastrando = true
      zona.hoja.style.transition = 'none'
      zona.hoja.style.animation = 'none'
    }
    e.preventDefault() // que no se mueva la página de detrás ni rebote
    poner(zona, Math.max(0, dy))
  }, { passive: false })
  const finToque = () => {
    const z = zona; zona = null
    if (z?.arrastrando) terminar(z.hoja, z.fondo, z.dy, z.t0)
  }
  document.addEventListener('touchend', finToque)
  document.addEventListener('touchcancel', finToque)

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
