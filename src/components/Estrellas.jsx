// Muestra una nota de 0 a 5 como estrellas (admite medias estrellas: 3,3 → ★★★½).
export default function Estrellas({ valor, size = 14, color = 'var(--amber)' }) {
  if (valor == null || isNaN(valor)) return null
  const v = Math.round(Number(valor) * 2) / 2
  const texto = `${String(Number(valor).toFixed(1)).replace('.', ',')} de 5 estrellas`
  return (
    <span role="img" aria-label={texto} title={texto} style={{ display: 'inline-flex', gap: 1, lineHeight: 1, fontSize: size }}>
      {[0, 1, 2, 3, 4].map(i => {
        const relleno = Math.max(0, Math.min(1, v - i)) * 100
        return (
          <span key={i} aria-hidden="true" style={{ position: 'relative', color: 'var(--gray-200)' }}>
            ★
            <span style={{ position: 'absolute', inset: 0, width: `${relleno}%`, overflow: 'hidden', color }}>★</span>
          </span>
        )
      })}
    </span>
  )
}
