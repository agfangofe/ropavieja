// Lo que se puede poner en una foto. La lista está también en la base de datos (supabase/21): si cambia una, cambia la otra
export const REACCIONES = [
  { emoji: '🍺', nombre: 'Salud' },
  { emoji: '🤌', nombre: 'Qué arte' },
  { emoji: '😂', nombre: 'Qué risa' },
  { emoji: '🤣', nombre: 'Me parto' },
  { emoji: '💀', nombre: 'Me muero' },
]
const ORDEN = REACCIONES.map(r => r.emoji)

// Las filas de una publicación → cuántas hay de cada, las mías y las de cada persona, en el orden de la lista
export function deQuien(filas, userId) {
  const total = {}, personas = new Map()
  for (const { user_id, emoji = ORDEN[0] } of filas) { // sin emoji: copia guardada en el móvil antes de que los hubiera
    total[emoji] = (total[emoji] || 0) + 1
    personas.set(user_id, [...(personas.get(user_id) || []), emoji])
  }
  const ordenar = l => [...l].sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b))
  return {
    total,
    mias: ordenar(personas.get(userId) || []),
    otros: [...personas].filter(([id]) => id !== userId).map(([id, emojis]) => ({ id, emojis: ordenar(emojis) })),
  }
}
