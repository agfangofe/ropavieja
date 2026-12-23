import Icono from './Icono'
// Lo que siempre pide, bajo el nombre de un perfil.
export default function PerfilExtras({ perfil }) {
  if (!perfil?.bebida) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
      <span style={{ fontSize: 12, background: 'rgba(255,255,255,0.12)', color: 'var(--paper)', padding: '4px 10px', borderRadius: 20, fontFamily: 'var(--font-body)' }}><Icono n={perfil.bebida === 'vermut' ? 'vermut' : 'cerveza'}/>Pide: {perfil.bebida}</span>
    </div>
  )
}
