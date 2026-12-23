import Foto from './Foto'
import { computeStats } from '../lib/badges'
import Icono from './Icono'
import { BEBIDAS_PRECIO, formatPrecio } from '../lib/precio'

function initials(name) {
  return name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase() || '?'
}

const cuantos = (n, uno, varios) => `${n || 0} ${n === 1 ? uno : varios}`

export default function EstadisticasPanel({ bares }) {
  const stats = computeStats(bares)

  return (
    <div style={{ padding:'0 12px 12px' }}>
      <div style={{ fontFamily:'var(--font-display)', fontSize:12, fontWeight:700, color:'var(--gray-400)', textTransform:'uppercase', letterSpacing:1, marginBottom:10, marginTop:14 }}>
        <Icono n="estadisticas"/>Estadísticas del grupo
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:8 }}>
        <div style={{ background:'var(--paper)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:12 }}>
          <div style={{ fontSize:12, color:'var(--gray-400)', marginBottom:4, textTransform:'uppercase', letterSpacing:0.5 }}>Total bares</div>
          <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:800, color:'var(--ink)' }}>{stats.totalBares}</div>
        </div>
        <div style={{ background:'var(--paper)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:12 }}>
          <div style={{ fontSize:12, color:'var(--gray-400)', marginBottom:4, textTransform:'uppercase', letterSpacing:0.5 }}>Total opiniones</div>
          <div style={{ fontFamily:'var(--font-display)', fontSize:28, fontWeight:800, color:'var(--ink)' }}>{stats.totalResenas}</div>
        </div>
      </div>

      {stats.medias.length > 0 && (
        <div style={{ background:'var(--amber-light)', border:'1px solid var(--amber)', borderRadius:'var(--radius)', padding:12, marginBottom:8 }}>
          <div style={{ fontSize:12, color:'var(--amber)', marginBottom:6, textTransform:'uppercase', letterSpacing:0.5, fontWeight:700 }}>Precio medio en el barrio</div>
          <div style={{ display:'flex', gap:18, flexWrap:'wrap' }}>
            {stats.medias.map(m => (
              <div key={m.campo}>
                <div style={{ fontSize:12, color:'var(--gray-600)' }}><Icono n={m.icono}/>{m.nombre}</div>
                <div style={{ fontFamily:'var(--font-display)', fontSize:20, fontWeight:800, color:'var(--amber)' }}>{formatPrecio(m.media)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {stats.topBar && (
        <div style={{ background:'var(--paper)', border:'1.5px solid var(--amber)', borderRadius:'var(--radius)', padding:12, marginBottom:8 }}>
          <div style={{ fontSize:12, color:'var(--amber)', marginBottom:4, textTransform:'uppercase', letterSpacing:0.5, fontWeight:700 }}><Icono n="corona"/>Bar más valorado</div>
          <div style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:800, color:'var(--ink)' }}>{stats.topBar.name}</div>
          <div style={{ fontSize:12, color:'var(--gray-400)', marginTop:2 }}>★ {stats.topBar.avgScore?.toFixed(1).replace('.', ',') || '—'} · {stats.topBar.reviewCount} {stats.topBar.reviewCount === 1 ? 'opinión' : 'opiniones'}</div>
        </div>
      )}

      {stats.baratos.map(b => (
        <div key={b.tipo} style={{ background:'var(--green-light)', border:'1px solid var(--green)', borderRadius:'var(--radius)', padding:12, marginBottom:8 }}>
          <div style={{ fontSize:12, color:'var(--green)', marginBottom:4, textTransform:'uppercase', letterSpacing:0.5, fontWeight:700 }}><Icono n="euro"/>{b.tipo === 'vermut' ? 'Vermut más barato' : 'Cerveza más barata'}</div>
          <div style={{ fontFamily:'var(--font-display)', fontSize:16, fontWeight:800, color:'var(--ink)' }}>{b.bar.name}</div>
          <div style={{ fontSize:12, color:'var(--gray-400)', marginTop:2 }}>
            <Icono n={b.tipo === 'vermut' ? 'vermut' : 'cerveza'}/>{b.tipo === 'vermut' ? 'Vermut' : 'Caña'} {b.estimado ? '≈ ' : ''}{formatPrecio(b.valor)}{b.estimado ? ` (${BEBIDAS_PRECIO.find(x => x.campo === b.desde).nombre.toLowerCase()} a ${formatPrecio(b.bar[b.desde])})` : ''}
          </div>
        </div>
      ))}

      {stats.mostActive && stats.mostActive[1].profile && (
        <div style={{ background:'var(--purple-light)', border:'1px solid var(--purple)', borderRadius:'var(--radius)', padding:12 }}>
          <div style={{ fontSize:12, color:'var(--purple)', marginBottom:6, textTransform:'uppercase', letterSpacing:0.5, fontWeight:700 }}><Icono n="trofeo"/>Miembro más activo</div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:36, height:36, borderRadius:'50%', background:'var(--purple)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800, color:'white', fontFamily:'var(--font-display)', overflow:'hidden' }}>
              {stats.mostActive[1].profile?.avatar_url ? <Foto mini src={stats.mostActive[1].profile.avatar_url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : initials(stats.mostActive[1].profile?.display_name)}
            </div>
            <div>
              <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, color:'var(--ink)' }}>{stats.mostActive[1].profile?.display_name}</div>
              <div style={{ fontSize:12, color:'var(--gray-400)' }}>{cuantos(stats.mostActive[1].resenas, 'opinión', 'opiniones')} · {cuantos(stats.mostActive[1].bares, 'bar añadido', 'bares añadidos')}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
