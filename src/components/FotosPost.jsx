// Fotos de un post hecho desde la ficha de un bar; al tocarlas se abre su galería
export default function FotosPost({ fotos, bar, onOpenBar }) {
  const n = fotos.length
  const visibles = fotos.slice(0, 3)
  return (
    <button type="button" onClick={onOpenBar} aria-label={`Ver las fotos de ${bar}`} style={{ display:'grid', gridTemplateColumns:`repeat(${visibles.length}, minmax(0, 1fr))`, gap:2, width:'100%', padding:0, border:'none', background:'none', cursor:'pointer' }}>
      {visibles.map((f, i) => (
        <span key={f.id} style={{ position:'relative', display:'block' }}>
          <img src={f.image_url} alt="" loading="lazy" style={{ width:'100%', height: n === 1 ? 200 : 130, objectFit:'cover', display:'block', background:'var(--gray-100)' }} />
          {i === 2 && n > 3 && <span style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(0,0,0,0.5)', color:'white', fontSize:20, fontWeight:800, fontFamily:'var(--font-display)' }}>+{n - 3}</span>}
        </span>
      ))}
    </button>
  )
}
