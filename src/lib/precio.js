// Lee precios escritos a mano: "1,50€", "1.20", "2 €" → número (1.5, 1.2, 2).
// Devuelve null si no hay ningún número.
export function parsePrecio(valor) {
  if (valor == null) return null
  const m = String(valor).replace(',', '.').match(/\d+(\.\d+)?/)
  return m ? parseFloat(m[0]) : null
}

// Cuántas cañas "vale" un doble o un tercio. Solo se usa para comparar bares donde
// falta el precio de la caña; si está, siempre manda el real.
export const CANAS_POR = { precio_doble: 1.6, precio_tercio: 1.6 }

export const BEBIDAS_PRECIO = [
  { campo: 'precio_cana', icono: 'cerveza', emoji: '🍺', nombre: 'Caña', ejemplo: '1,80' },
  { campo: 'precio_doble', icono: 'cerveza', emoji: '🍻', nombre: 'Doble', ejemplo: '3,00' },
  { campo: 'precio_tercio', icono: 'cerveza', emoji: '🍾', nombre: 'Tercio', ejemplo: '3,00' },
  { campo: 'precio_vermut', icono: 'vermut', emoji: '🍸', nombre: 'Vermut', ejemplo: '3,50' },
]

// "3.3" → "3,30 €". Devuelve null si no hay precio.
export function formatPrecio(valor) {
  const n = parsePrecio(valor)
  return n == null ? null : `${n.toFixed(2).replace('.', ',')} €`
}

// Precios que tiene un bar, listos para mostrar.
export function preciosDe(bar) {
  return BEBIDAS_PRECIO
    .map(b => ({ ...b, texto: formatPrecio(bar[b.campo]) }))
    .filter(b => b.texto)
}

// Precio con el que compite un bar: { valor, estimado, desde } o null.
// tipo: 'cerveza' (en precio de caña) | 'vermut'
export function precioComparable(bar, tipo = 'cerveza') {
  if (tipo === 'vermut') {
    const v = parsePrecio(bar.precio_vermut)
    return v == null ? null : { valor: v, estimado: false }
  }
  const cana = parsePrecio(bar.precio_cana)
  if (cana != null) return { valor: cana, estimado: false }
  for (const campo of Object.keys(CANAS_POR)) {
    const p = parsePrecio(bar[campo])
    if (p != null) return { valor: p / CANAS_POR[campo], estimado: true, desde: campo }
  }
  return null
}

// Para ordenar de más barato a más caro; sin precio, al final.
export function compararPrecio(tipo) {
  return (a, b) => (precioComparable(a, tipo)?.valor ?? 9999) - (precioComparable(b, tipo)?.valor ?? 9999)
}
