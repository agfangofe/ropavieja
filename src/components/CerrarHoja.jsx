// Botón visible para cerrar una ficha o panel (arriba a la derecha, se queda al hacer scroll)
export default function CerrarHoja({ onClose }) {
  return (
    <button type="button" className="sheet-cerrar" onClick={onClose} aria-label="Cerrar">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  )
}
