import Icono from './Icono'
// Chips de "bebida" y "bar favorito" bajo el nombre de un perfil.
export default function PerfilExtras({ perfil, bares, onOpenBar }) {
  const bar = perfil?.bar_favorito ? bares.find(b => b.id === perfil.bar_favorito) : null
  if (!perfil?.bebida && !bar) return null
  const chip = { fontSize: 12, background: 'rgba(255,255,255,0.12)', color: 'var(--paper)', padding: '4px 10px', borderRadius: 20, border: 'none', fontFamily: 'var(--font-body)' }
  return (
    <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }}>
      {perfil.bebida && <span style={chip}><Icono n={perfil.bebida === 'vermut' ? 'vermut' : 'cerveza'}/>Pide: {perfil.bebida}</span>}
      {bar && <button style={{ ...chip, cursor: 'pointer' }} onClick={() => onOpenBar?.(bar)}><Icono n="corazon"/>Su bar: {bar.name}</button>}
    </div>
  )
}
