// Fotos que la misma persona sube al mismo bar con menos de este tiempo
// entre una y otra cuentan como una sola tanda (una entrada, un aviso).
export const TANDA_MS = 6 * 60 * 60 * 1000

// Recibe las fotos de más nueva a más antigua y las agrupa por tandas.
export function agruparFotos(fotos) {
  const grupos = []
  const abierto = {}
  for (const f of fotos) {
    const clave = `${f.user_id}|${f.bar_id}`
    const t = new Date(f.created_at).getTime()
    const g = abierto[clave]
    if (g && g.masAntigua - t <= TANDA_MS) {
      g.fotos.push(f)
      g.masAntigua = t
    } else {
      const nuevo = { id: f.id, esFotos: true, user_id: f.user_id, bar_id: f.bar_id, profiles: f.profiles, bares: f.bares, created_at: f.created_at, masAntigua: t, fotos: [f] }
      abierto[clave] = nuevo
      grupos.push(nuevo)
    }
  }
  return grupos
}
