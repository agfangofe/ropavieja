// Arrastrar hacia abajo una ficha de las que salen desde abajo la cierra, como en las apps del móvil.
// Vale desde cualquier punto si está arriba del todo. Si ya se ha escrito o elegido algo en ella, solo desde la parte
// de arriba y lo marcado con data-asa, para no perderlo sin querer. En la propia ficha se puede poner
// data-arrastre="arriba" (como si ya hubiera algo escrito) o "no" (no se cierra arrastrando).
// Se instala una sola vez para todas las fichas; cerrar = pulsar su fondo, que ya sabe cerrarla.
const DISTANCIA = 110   // píxeles arrastrados a partir de los cuales se cierra
const VELOCIDAD = 0.6   // o un gesto rápido (px por ms)
const ZONA = 90         // alto de la parte de arriba, cuando solo se puede arrastrar desde ahí
const CON_GESTO_PROPIO = 'input,textarea,select,[contenteditable],.maplibregl-map' // ahí arrastrar ya hace otra cosa

// Una lista con su propio desplazamiento dentro de la ficha
const enListaPropia = (el, hoja) => {
  for (; el && el !== hoja; el = el.parentElement)
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true
  return false
}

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

  const conCambios = new WeakSet() // fichas en las que ya se ha escrito o elegido un archivo
  document.addEventListener('input', e => {
    const hoja = e.target.closest?.('.sheet')
    if (hoja) conCambios.add(hoja)
  })

  // Con el dedo. Si el gesto es lateral o hacia arriba, se deja pasar; un toque sin mover sigue pulsando los botones.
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
    if (!t.closest || t.closest('.sheet-handle') || t.closest(CON_GESTO_PROPIO)) return
    const hoja = t.closest('.sheet')
    const fondo = hoja?.parentElement
    if (!hoja || !fondo?.classList.contains('overlay') || hoja.scrollTop > 0) return
    const modo = hoja.dataset.arrastre
    if (modo === 'no' || enListaPropia(t, hoja)) return
    const p = e.touches[0]
    const soloArriba = modo === 'arriba' || conCambios.has(hoja)
    if (soloArriba && !t.closest('[data-asa]') && p.clientY - hoja.getBoundingClientRect().top > ZONA) return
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
    if (!hoja || !fondo?.classList.contains('overlay') || hoja.dataset.arrastre === 'no') return
    activo = { id: e.pointerId, y0: e.clientY, dy: 0, t0: performance.now(), hoja, fondo }
    hoja.style.transition = 'none'
    hoja.style.animation = 'none'
    window.addEventListener('pointermove', alMover)
    window.addEventListener('pointerup', alSoltar)
    window.addEventListener('pointercancel', alSoltar)
  })
}
