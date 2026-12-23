// «Quiero ir»: cada bar trae en «favoritos» a la gente del grupo que quiere ir (así se llamaba la tabla).
export const loQuiere = (bar, personaId) => (bar.favoritos || []).some(f => f.user_id === personaId)

// «Ana quiere ir», «Ana y Luis también quieren ir»… o nada si no hay nadie más
export function quienQuiere(bar, userId) {
  const otros = (bar.favoritos || []).filter(f => f.user_id !== userId).map(f => f.profiles?.display_name?.split(' ')[0] || 'Alguien')
  if (!otros.length) return ''
  const quienes = otros.length < 3 ? otros.join(' y ') : `${otros[0]}, ${otros[1]} y ${otros.length - 2} más`
  return `${quienes} ${loQuiere(bar, userId) ? 'también ' : ''}${otros.length === 1 ? 'quiere' : 'quieren'} ir`
}
