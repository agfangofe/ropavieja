import { BEBIDAS_PRECIO } from '../lib/precio'
import Icono from './Icono'

// Los precios de un bar (caña, doble, tercio y vermut), todos opcionales.
export default function CamposPrecio({ valores, onChange }) {
  return (
    <div className="form-group">
      <label className="form-label">Precios (rellena solo los que sepas)</label>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2, minmax(0, 1fr))', gap:8 }}>
        {BEBIDAS_PRECIO.map(b => (
          <label key={b.campo} style={{ display:'block', fontSize:12, fontWeight:600, color:'var(--gray-600)' }}>
            {b.nombre}
            <span style={{ position:'relative', display:'block', marginTop:4 }}>
              <input className="form-input" inputMode="decimal" placeholder={b.ejemplo} value={valores[b.campo]} onChange={e => onChange(b.campo, e.target.value)} style={{ width:'100%', paddingRight:26 }} />
              <span aria-hidden="true" style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', color:'var(--gray-400)', fontSize:13 }}>€</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}
