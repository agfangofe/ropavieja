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
