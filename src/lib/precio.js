// Lee precios escritos a mano: "1,50€", "1.20", "2 €" → número (1.5, 1.2, 2).
// Devuelve null si no hay ningún número.
export function parsePrecio(valor) {
  if (valor == null) return null
  const m = String(valor).replace(',', '.').match(/\d+(\.\d+)?/)
  return m ? parseFloat(m[0]) : null
}
