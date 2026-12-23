// «Favorito de Ana y Luis»: la gente del grupo que tiene el bar en favoritos, sin contarme a mí. Nada si no hay nadie más
export function favoritoDe(bar, userId) {
  const otros = (bar.favoritos || []).filter(f => f.user_id !== userId).map(f => f.profiles?.display_name?.split(' ')[0] || 'alguien')
  if (!otros.length) return ''
  return `Favorito de ${otros.length < 3 ? otros.join(' y ') : `${otros[0]}, ${otros[1]} y ${otros.length - 2} más`}`
}
