import { useRef, useState } from 'react'
import Icono from './Icono'
import SelectorAmigos from './SelectorAmigos'
import ElegirBar from './ElegirBar'
import { GrupoContext } from '../hooks/useGrupos'
import { toast } from '../lib/ui'
import { soltarBorrador, useBorrador } from '../lib/borrador'

export const MAX_FOTOS = 10
const preparar = archivos => archivos.map(file => ({ file, preview: URL.createObjectURL(file) }))

// El único sitio para publicar: con el + se llega con las fotos ya elegidas; desde «¿Qué está pasando en el barrio?», sin ninguna.
// dia: true = historia (desaparece en 24 horas), false = se queda en el feed
export default function SubirFoto({ archivos, barInicial, diaInicial = false, grupo, grupos, bares, userId, uploadImage, onCrearBar, onPublicar, onHistoria, onHecho, onClose }) {
  const [fotos, setFotos] = useState(() => preparar(archivos.slice(0, MAX_FOTOS)))
  const [texto, setTexto] = useState('')
  const [dia, setDia] = useState(diaInicial)
  const [bar, setBar] = useState(() => bares.find(b => b.id === barInicial) || null) // de la lista, o { nuevo: true, name, coords }
  const creados = useRef({}) // bares nuevos ya guardados: si algo falla y se reintenta, no se repiten
  const [amigos, setAmigos] = useState([])
  const [destinos, setDestinos] = useState([grupo.id]) // las historias pueden salir en varios grupos; las fotos, en uno
  const [subidas, setSubidas] = useState(null) // null = sin empezar, n = fotos ya subidas
  const elegir = useRef(null)
  const ocupado = subidas !== null
  const destino = grupos.find(g => g.id === destinos[0]) || grupo
  const vacio = !fotos.length && !texto.trim()
  useBorrador('publicacion', !vacio)
  const cuantos = new Set(grupos.filter(g => destinos.includes(g.id)).flatMap(g => g.ids)).size - 1

  function anadir(e) {
    const nuevas = [...e.target.files].slice(0, MAX_FOTOS - fotos.length)
    e.target.value = '' // permite volver a elegir la misma foto
    if (nuevas.length) setFotos(p => [...p, ...preparar(nuevas)])
  }
  function quitar(i) {
    URL.revokeObjectURL(fotos[i].preview)
    if (fotos.length === 1) cambiarDia(false) // una historia sin foto no es nada
    setFotos(p => p.filter((_, k) => k !== i))
  }
  function cambiarDia(v) {
    setDia(v)
    if (!v) { setDestinos(d => d.slice(0, 1)); if (!destinos.length) setDestinos([grupo.id]) }
  }
  function tocarGrupo(g) {
    if (dia) { setDestinos(d => d.includes(g.id) ? (d.length > 1 ? d.filter(x => x !== g.id) : d) : [...d, g.id]); return }
    setDestinos([g.id])
    setAmigos(a => a.filter(id => g.ids.includes(id)))
  }

  async function publicar() {
    setSubidas(0)
    try {
      const urls = []
      for (const f of fotos) {
        f.url ||= await uploadImage(f.file) // si algo falla y se reintenta, lo subido no se repite
        urls.push(f.url); setSubidas(urls.length)
      }
      let bar_id = bar?.id ?? null
      if (bar?.nuevo) bar_id = creados.current[bar.name] ||= await onCrearBar(bar)
      const comun = { texto: texto.trim() || null, bar_id }
      if (dia) await onHistoria({ ...comun, urls, grupos: destinos })
      else await onPublicar({ ...comun, urls, amigos, grupo: destino })
      fotos.forEach(f => URL.revokeObjectURL(f.preview))
      soltarBorrador('publicacion')
      onHecho({ dia, grupoId: destino.id })
    } catch (e) { console.error(e); toast('No se pudo publicar. Prueba otra vez', 'error'); setSubidas(null) }
  }

  const chip = on => ({ minHeight: 40, padding: '8px 14px', borderRadius: 20, border: `1.5px solid ${on ? 'var(--ink)' : 'var(--border-strong)'}`, background: on ? 'var(--ink)' : 'var(--gray-50)', color: on ? 'var(--paper)' : 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600, cursor: 'pointer', maxWidth: '100%', overflowWrap: 'break-word' })
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && !ocupado && onClose()}>
      <div className="sheet" data-arrastre={ocupado ? 'no' : fotos.length ? 'arriba' : undefined} role="dialog" aria-modal="true" aria-label="Nueva publicación" style={{ maxHeight: '92vh' }}>
        <div className="sheet-handle" />

        <div className="subir-tira">
          {fotos.map((f, i) => (
            <div key={f.preview} className={fotos.length === 1 ? 'sola' : undefined}>
              <img src={f.preview} alt={`Foto ${i + 1}`} />
              <button type="button" aria-label="Quitar foto" disabled={ocupado} onClick={() => quitar(i)}><Icono n="cerrar" size={16} solo /></button>
            </div>
          ))}
          {fotos.length < MAX_FOTOS && <button type="button" className={`subir-otra${fotos.length ? '' : ' primera'}`} disabled={ocupado} onClick={() => elegir.current.click()}><Icono n="foto" size={22} solo />{fotos.length ? 'Más fotos' : 'Añadir fotos'}</button>}
        </div>
        <input ref={elegir} type="file" accept="image/*" multiple hidden onChange={anadir} />

        <textarea className="form-input" rows={archivos.length ? 2 : 3} autoFocus={!archivos.length} maxLength={1000} placeholder={fotos.length ? 'Cuenta algo (opcional)' : '¿Qué está pasando en el barrio?'} aria-label="Texto" value={texto} disabled={ocupado} onChange={e => setTexto(e.target.value)} style={{ resize: 'none', marginBottom: 12 }} />

        {fotos.length > 0 && <div role="radiogroup" aria-label="Cuánto dura" style={{ display: 'flex', gap: 4, background: 'var(--gray-100)', borderRadius: 12, padding: 4, marginBottom: 14 }}>
          {[[false, 'Se queda'], [true, 'Solo 24 horas']].map(([v, t]) => (
            <button key={t} type="button" role="radio" aria-checked={dia === v} disabled={ocupado} onClick={() => cambiarDia(v)} style={{ flex: 1, minHeight: 40, border: 'none', borderRadius: 9, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, background: dia === v ? 'var(--paper)' : 'none', color: dia === v ? 'var(--ink)' : 'var(--gray-600)', boxShadow: dia === v ? '0 1px 3px rgba(0,0,0,.12)' : 'none' }}>{t}</button>
          ))}
        </div>}

        {!dia && <GrupoContext.Provider value={destino}><SelectorAmigos userId={userId} elegidos={amigos} onChange={setAmigos} disabled={ocupado} /></GrupoContext.Provider>}

        <ElegirBar bares={bares} valor={bar} onChange={setBar} disabled={ocupado} />

        {grupos.length > 1 && (
          <div role="group" aria-label="Quién lo ve" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {grupos.map(g => <button key={g.id} type="button" aria-pressed={destinos.includes(g.id)} disabled={ocupado} onClick={() => tocarGrupo(g)} style={chip(destinos.includes(g.id))}>{g.nombre}</button>)}
          </div>
        )}

        <button type="button" className="primary-btn" onClick={publicar} disabled={ocupado || vacio}>
          {!ocupado ? 'Publicar' : fotos.length > 1 ? `Subiendo ${Math.min(subidas + 1, fotos.length)} de ${fotos.length}…` : 'Subiendo…'}
        </button>
        <p className="subir-privado"><Icono n="candado" />{cuantos > 0 ? `Solo lo ${cuantos === 1 ? 've' : 'ven'} ${cuantos} ${cuantos === 1 ? 'amigo' : 'amigos'} de ${grupos.filter(g => destinos.includes(g.id)).map(g => `«${g.nombre}»`).join(' y ')}` : `De momento estás solo en «${destino.nombre}»`}</p>
      </div>
    </div>
  )
}
