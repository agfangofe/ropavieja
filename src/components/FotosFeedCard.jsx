// Entrada del feed: alguien añadió una o varias fotos a un bar
export default function FotosFeedCard({ tanda, avatar, hace, onOpenProfile, onOpenBar }) {
  const n = tanda.fotos.length
  const visibles = tanda.fotos.slice(0, 3)
  const bar = tanda.bares?.name?.trim() || 'un bar'
  return (
    <div className="feed-card">
      <div className="feed-header">
        {avatar}
        <div style={{ minWidth:0 }}>
          <div className="feed-user-name" style={{ cursor:'pointer' }} onClick={onOpenProfile}>{tanda.profiles?.display_name || 'Alguien'}</div>
          <div className="feed-bar-ref">📸 Añadió {n === 1 ? 'una foto' : `${n} fotos`} a {bar}</div>
        </div>
        <span className="feed-time" style={{ flexShrink:0 }}>{hace}</span>
      </div>
      <button type="button" onClick={onOpenBar} aria-label={`Ver las fotos de ${bar}`} style={{ display:'grid', gridTemplateColumns:`repeat(${visibles.length}, minmax(0, 1fr))`, gap:2, width:'100%', padding:0, border:'none', background:'none', cursor:'pointer' }}>
        {visibles.map((f, i) => (
          <span key={f.id} style={{ position:'relative', display:'block' }}>
            <img src={f.image_url} alt="" loading="lazy" style={{ width:'100%', height: n === 1 ? 200 : 130, objectFit:'cover', display:'block', background:'var(--gray-100)' }} />
            {i === 2 && n > 3 && <span style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.5)', color:'white', fontSize:20, fontWeight:800, fontFamily:'var(--font-display)' }}>+{n - 3}</span>}
          </span>
        ))}
      </button>
    </div>
  )
}
