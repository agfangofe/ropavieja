// «ahora mismo», «hace 5 min», «hace 3 h», «ayer», «hace 4 días»; a partir de una semana, la fecha
export function hace(fecha) {
  const d = new Date(fecha), s = (Date.now() - d.getTime()) / 1000
  if (s < 60) return 'ahora mismo'
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`
  const dias = Math.floor(s / 86400)
  if (dias === 1) return 'ayer'
  if (dias < 7) return `hace ${dias} días`
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) })
}

// Como se lo contarías a un amigo: «hace 3 h», «esta mañana», «anoche», «ayer», «el sábado», «el 12 de diciembre»
export function cuandoFue(fecha) {
  const d = new Date(fecha), ahora = new Date()
  if (ahora - d < 6 * 3600e3) return hace(fecha)
  const a = (dias, hora = 0) => new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + dias, hora)
  if (d >= a(-1, 20) && d < a(0, 6)) return 'anoche'
  if (d >= a(0)) return d.getHours() < 13 ? 'esta mañana' : 'esta tarde'
  if (d >= a(-1)) return 'ayer'
  if (d >= a(-6)) return `el ${d.toLocaleDateString('es-ES', { weekday: 'long' })}`
  return `el ${d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', ...(d.getFullYear() !== ahora.getFullYear() && { year: 'numeric' }) })}`
}
