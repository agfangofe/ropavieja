// Orden del ranking: cuenta la nota y también cuánta gente ha votado. Todos los bares salen con dos votos de 2,5
// (la mitad de la nota máxima) y cada voto de verdad los aleja de ahí. Así, un 5 de una persona no gana a un 4,8
// de varias, y a igual nota va antes el más votado, salvo si suspende: ahí más votos confirman que es malo.
// Solo sirve para ordenar: en pantalla siempre sale la media real.
const VOTOS = 2, NOTA = 2.5

// Añade a cada bar «valoracion» (con la que compite, null sin votos) y «miScore» (la nota de esta persona)
export const conRanking = (bares, userId) => bares.map(b => ({
  ...b,
  valoracion: b.reviewCount ? (VOTOS * NOTA + b.avgScore * b.reviewCount) / (VOTOS + b.reviewCount) : null,
  miScore: b.resenas.find(r => r.user_id === userId && r.score != null)?.score ?? null,
}))

// Los bares sin nota van al final. A igualdad, primero el que tiene más votos
export const porValoracion = (a, b) => (b.valoracion ?? -1) - (a.valoracion ?? -1) || b.reviewCount - a.reviewCount || a.name.localeCompare(b.name, 'es')
export const porMiNota = (a, b) => (b.miScore ?? -1) - (a.miScore ?? -1) || porValoracion(a, b)

// ¿Hay algún bar por delante de otro con mejor nota? Entonces conviene explicar por qué
export const votosMandan = lista => lista.some((b, i) => i > 0 && b.avgScore != null && b.avgScore > (lista[i - 1].avgScore ?? 0))
