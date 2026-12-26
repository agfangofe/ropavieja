// La app se abre siempre en el ranking, pero al refrescar la página se sigue en la pestaña en la que se estaba
const CLAVE = 'barrio.pestana'
const PESTANAS = ['ranking', 'mapa', 'feed', 'perfil'], DEL_FEED = ['fotos', 'resenas']

export function pestanaInicial() {
  const inicio = { tab: 'ranking', feedTab: 'fotos' }
  try {
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload') return inicio
    const { tab, feedTab } = JSON.parse(sessionStorage.getItem(CLAVE)) || {}
    return {
      tab: PESTANAS.includes(tab) ? tab : inicio.tab,
      feedTab: DEL_FEED.includes(feedTab) ? feedTab : inicio.feedTab,
    }
  } catch { return inicio }
}

export function recordarPestana(tab, feedTab) {
  try { sessionStorage.setItem(CLAVE, JSON.stringify({ tab, feedTab })) } catch { /* sin almacenamiento: al refrescar, al ranking */ }
}

// Si una pestaña revienta, «Recargar» no debe volver a ella
export function olvidarPestana() {
  try { sessionStorage.removeItem(CLAVE) } catch { /* sin almacenamiento no hay nada que olvidar */ }
}
