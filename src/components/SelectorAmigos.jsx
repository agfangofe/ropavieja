import Foto from './Foto'
import { useGrupo } from '../hooks/useGrupos'

// "¿Con quién estabas?": se tocan los nombres para etiquetar
export default function SelectorAmigos({ userId, elegidos, onChange, disabled }) {
  const amigos = useGrupo().miembros.filter(m => m.id !== userId && m.display_name)

  if (!amigos.length) return null
  return (
    <div style={{ marginBottom:12 }}>
      <div style={{ fontSize:12, fontWeight:600, color:'var(--gray-600)', marginBottom:6 }}>¿Con quién estabas?</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:6, maxHeight:120, overflowY:'auto' }}>
        {amigos.map(a => {
          const on = elegidos.includes(a.id)
          return (
            <button key={a.id} type="button" aria-pressed={on} disabled={disabled} onClick={() => onChange(on ? elegidos.filter(id => id !== a.id) : [...elegidos, a.id])}
              style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 12px', borderRadius:20, border:`1px solid ${on ? 'var(--purple)' : 'var(--border)'}`, background: on ? 'var(--purple-light)' : 'var(--gray-50)', color: on ? 'var(--purple)' : 'var(--gray-600)', fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'var(--font-body)' }}>
              {a.avatar_url && <Foto mini src={a.avatar_url} alt="" style={{ width:18, height:18, borderRadius:'50%', objectFit:'cover' }} />}
              {on ? '✓ ' : ''}{a.display_name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
