import { cargar } from '../lib/carga'
import Icono from './Icono'
import { useState, useRef, lazy, Suspense } from 'react'
import { confirmar, toast } from '../lib/ui'
import { barRepetido } from '../lib/repetido'
import { buscarSitio } from '../lib/geo'
import CamposPrecio from './CamposPrecio'
import { soltarBorrador, useBorrador } from '../lib/borrador'

const MiniMapa = lazy(() => cargar(() => import('./MiniMapa')))

const MAX_FOTOS = 10

export default function AddBarModal({ bares, onAbrir, onAdd, onClose, uploadImage, initialCoords, centro }) {
  const [form, setForm] = useState({ name: '', precio_cana: '', precio_doble: '', precio_tercio: '', precio_vermut: '', review: '', nota: '' })
  const [stars, setStars] = useState(0) // sin marcar: solo cuenta si se valora
  const [notaStars, setNotaStars] = useState(0)
  const [fotos, setFotos] = useState([]) // la primera es la portada
  const [saving, setSaving] = useState(false)
  const [coords, setCoords] = useState(initialCoords || null)
  const [locating, setLocating] = useState(false)
  const [searchAddr, setSearchAddr] = useState('')
  const [searchError, setSearchError] = useState('')
  const [searchSuggestions, setSearchSuggestions] = useState([])
  const fileRef = useRef()
  useBorrador('bar', !!(Object.values(form).some(v => v.trim()) || stars || notaStars || fotos.length))

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  async function searchAddress() {
    if (!searchAddr.trim()) return
    setLocating(true)
    setSearchError('')
    try {
      const sitios = await buscarSitio(searchAddr, coords || centro || undefined)
      if (sitios.length) {
        setCoords({ lat: sitios[0].lat, lng: sitios[0].lng })
        setSearchSuggestions(sitios.slice(0, 4))
      } else {
        setSearchError('No encontré ese bar o dirección en España. Prueba con más detalle o toca el mapa.')
      }
    } catch(e) {
      setSearchError('Error al buscar. Toca el mapa para marcar manualmente.')
    } finally {
      setLocating(false)
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) { setSearchError('Tu navegador no soporta geolocalización.'); return }
    setLocating(true)
    setSearchError('')
    navigator.geolocation.getCurrentPosition(
      pos => { setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocating(false) },
      () => { setSearchError('No se pudo obtener tu ubicación. Busca la dirección o toca el mapa.'); setLocating(false) },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  function elegirFotos(e) {
    const files = [...e.target.files].slice(0, MAX_FOTOS - fotos.length)
    e.target.value = ''
    if (files.length) setFotos(p => [...p, ...files.map(file => ({ file, preview: URL.createObjectURL(file) }))])
  }

  const repetido = barRepetido(bares, form.name, coords, centro)
  function abrirRepetido() {
    const { name: _, ...resto } = form
    if (!(Object.values(resto).some(v => v.trim()) || stars || notaStars || fotos.length)) soltarBorrador('bar') // solo había escrito el nombre
    onAbrir(repetido)
  }

  const handleSubmit = async () => {
    if (!form.name.trim()) return
    if (repetido && !(await confirmar(`«${repetido.name.trim()}» ya está en Barrio`, { boton: 'Es otro, añadirlo', volver: 'Volver', peligro: false, detalle: 'Si es el mismo, ábrelo y pon ahí tu nota.' }))) return
    setSaving(true)
    try {
      const urls = []
      for (const f of fotos) urls.push(await uploadImage(f.file))
      const [image_url = null, ...masFotos] = urls
      await onAdd({ ...form, nota: notaStars || '', tapa_score: stars || null, image_url, masFotos, lat: coords?.lat ?? null, lng: coords?.lng ?? null })
      toast(`${form.name.trim()} añadido ✓`)
      soltarBorrador('bar')
      onClose()
    } catch(e) { console.error(e); toast('No se pudo añadir el bar', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <div className="sheet-handle" />
        <div className="sheet-title">Añadir un bar</div>

        <div className="form-group">
          <label className="form-label">Nombre del bar *</label>
          <input className="form-input" placeholder="Ej: Bar Manolo" value={form.name} onChange={e => set('name', e.target.value)} />
          {repetido && !saving && <div role="status" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, marginTop:6, padding:'8px 12px', borderRadius:10, background:'var(--amber-light)', fontSize:13, color:'var(--ink)' }}>
            <span style={{ minWidth:0, overflowWrap:'break-word' }}>Ya está «{repetido.name.trim()}»</span>
            <button type="button" onClick={abrirRepetido} style={{ flexShrink:0, background:'none', border:'none', padding:'4px 0', fontFamily:'var(--font-body)', fontSize:13, fontWeight:700, color:'var(--red-dark)', textDecoration:'underline', cursor:'pointer' }}>Abrirlo</button>
          </div>}
        </div>

        <CamposPrecio valores={form} onChange={set} />

        <div className="form-group">
          <label className="form-label">Tu nota</label>
          <div className="star-row">
            {[1,2,3,4,5].map(n => (
              <button key={n} type="button" aria-label={`${n} estrellas`} className={`star-b${notaStars >= n ? ' on' : ''}`} onClick={() => setNotaStars(notaStars === n ? 0 : n)}>★</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Calidad de la tapa</label>
          <div className="star-row">
            {[1,2,3,4,5].map(n => (
              <button key={n} type="button" aria-label={`Tapa: ${n} estrellas`} className={`star-b${stars >= n ? ' on' : ''}`} onClick={() => setStars(stars === n ? 0 : n)}>★</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Tu opinión</label>
          <input className="form-input" placeholder="Cuéntale al grupo qué tal está..." value={form.review} onChange={e => set('review', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            Ubicación
            {coords && <span style={{ fontSize:12, color:'var(--green)', fontWeight:600, background:'var(--green-light)', padding:'2px 7px', borderRadius:8 }}>✓ Marcada</span>}
          </label>

          {/* Address search */}
          <div style={{ display:'flex', gap:6, marginBottom: searchSuggestions.length > 0 ? 0 : 8 }}>
            <input
              className="form-input"
              placeholder="Busca el bar o dirección en España..."
              value={searchAddr}
              onChange={e => { setSearchAddr(e.target.value); if (!e.target.value) setSearchSuggestions([]) }}
              onKeyDown={e => e.key === 'Enter' && searchAddress()}
              style={{ flex:1 }}
            />
            <button
              onClick={searchAddress}
              disabled={locating || !searchAddr.trim()}
              style={{ background:'var(--ink)', color:'var(--paper)', border:'none', borderRadius:'var(--radius)', padding:'0 12px', fontSize:13, cursor:'pointer', fontWeight:600, flexShrink:0 }}
            >
              {locating ? '...' : <Icono n="buscar" size={18} solo/>}
            </button>
          </div>

          {/* Suggestions list */}
          {searchSuggestions.length > 0 && (
            <div style={{ border:'1px solid var(--border)', borderRadius:10, overflow:'hidden', marginBottom:8 }}>
              {searchSuggestions.map((s, i) => (
                <div
                  key={i}
                  onClick={() => {
                    setCoords({ lat: s.lat, lng: s.lng })
                    setSearchAddr(s.titulo)
                    setSearchSuggestions([])
                  }}
                  style={{ padding:'9px 12px', borderBottom: i < searchSuggestions.length-1 ? '1px solid var(--border)' : 'none', cursor:'pointer', fontSize:12, color:'var(--ink)', background:'var(--paper)', lineHeight:1.4 }}
                >
                  <div style={{ fontWeight:600 }}>{s.titulo}</div>
                  <div style={{ fontSize:12, color:'var(--gray-400)', marginTop:2 }}>{s.detalle}</div>
                </div>
              ))}
            </div>
          )}

          {/* My location button */}
          <button
            onClick={useMyLocation}
            disabled={locating}
            style={{ width:'100%', marginBottom:8, padding:'8px 12px', background:'var(--purple-light)', color:'var(--purple)', border:'1px solid var(--purple)', borderRadius:'var(--radius)', fontSize:12, fontWeight:600, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, fontFamily:'var(--font-body)' }}
          >
            {locating ? 'Obteniendo ubicación...' : <><Icono n="ubicacion"/>Usar mi ubicación actual</>}
          </button>

          {searchError && (
            <div style={{ fontSize:12, color:'var(--red)', marginBottom:8, padding:'6px 10px', background:'var(--red-light)', borderRadius:8 }}>
              {searchError}
            </div>
          )}

          <div style={{ fontSize:12, color:'var(--gray-400)', marginBottom:6, textAlign:'center' }}>— o toca el mapa directamente —</div>

          <Suspense fallback={<div style={{ height:220 }} />}><MiniMapa onLocationPick={setCoords} initialCoords={coords} centro={centro} /></Suspense>
        </div>

        <input ref={fileRef} type="file" accept="image/*" multiple style={{ display:'none' }} onChange={elegirFotos} />
        {fotos.length > 0 && (
          <div style={{ marginBottom:10 }}>
            <div style={{ display:'flex', gap:6, overflowX:'auto' }}>
              {fotos.map((f, i) => (
                <div key={f.preview} style={{ position:'relative', flexShrink:0 }}>
                  <img src={f.preview} alt={i === 0 ? 'Portada' : `Foto ${i + 1}`} onClick={() => !saving && setFotos(p => [p[i], ...p.filter((_, k) => k !== i)])} style={{ width:90, height:90, objectFit:'cover', borderRadius:10, display:'block', cursor:'pointer' }} />
                  {i === 0 && <span style={{ position:'absolute', left:4, bottom:4, fontSize:12, fontWeight:700, background:'rgba(0,0,0,0.6)', color:'white', padding:'2px 6px', borderRadius:6 }}>Portada</span>}
                  <button type="button" aria-label="Quitar foto" disabled={saving} onClick={() => setFotos(p => p.filter((_, k) => k !== i))} style={{ position:'absolute', top:4, right:4, width:24, height:24, borderRadius:'50%', background:'rgba(0,0,0,0.6)', border:'none', color:'white', fontSize:12, cursor:'pointer' }}><Icono n="cerrar" size={16} solo/></button>
                </div>
              ))}
            </div>
            {fotos.length > 1 && <div style={{ fontSize:12, color:'var(--gray-600)', marginTop:6 }}>Toca una foto para ponerla de portada</div>}
          </div>
        )}
        {fotos.length < MAX_FOTOS && (
          <div className="upload-zone" onClick={() => !saving && fileRef.current.click()}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2v11zM12 17a4 4 0 100-8 4 4 0 000 8z"/></svg> {fotos.length ? 'Añadir más fotos' : 'Subir fotos del bar'}
          </div>
        )}

        <button className="primary-btn" onClick={handleSubmit} disabled={saving || !form.name.trim()}>
          {saving ? 'Guardando...' : 'Añadir al ranking'}
        </button>
        <button className="cancel-lnk" onClick={onClose}>Cancelar</button>
      </div>
    </div>
  )
}
