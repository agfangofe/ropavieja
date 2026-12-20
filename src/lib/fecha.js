// "hoy · 21:00", "mañana · 21:00" o "vie, 22 ene · 21:00"
export function cuando(fecha) {
  const d = new Date(fecha), manana = new Date()
  manana.setDate(manana.getDate() + 1)
  const dia = d.toDateString() === new Date().toDateString() ? 'hoy'
    : d.toDateString() === manana.toDateString() ? 'mañana'
    : d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
  return `${dia} · ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
}
