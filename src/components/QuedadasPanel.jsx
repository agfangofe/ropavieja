import { useState, useEffect, useRef } from 'react'
import Icono from './Icono'
import { cuando } from '../lib/fecha'
import { useGrupo } from '../hooks/useGrupos'
import { toast, confirmar } from '../lib/ui'

function initials(name) {
  return name?.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase() || '?'
}

// Fecha de hoy y una hora razonable: las 20:00 o, si ya han pasado, la siguiente hora en punto
function paraHoy() {
  const d = new Date()
  const dos = n => String(n).padStart(2, '0')
  const hora = Math.max(20, d.getHours() + 1)
  return { date: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, time: hora > 23 ? '23:30' : `${dos(hora)}:00` }
}

// Fecha y hora de una quedada, como las piden los campos del formulario
function enCampos(fecha) {
  const d = new Date(fecha), dos = n => String(n).padStart(2, '0')
  return { date: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, time: `${dos(d.getHours())}:${dos(d.getMinutes())}` }
}

const VACIO = { title:'', description:'', bar_id:'', date:'', time:'' }

export default function QuedadasPanel({ proponer, onProponerUsado, quedadas, userId, bares, onCreateQuedada, onEditQuedada, onToggleAsistencia, onDeleteQuedada }) {
  const grupo = useGrupo()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(VACIO)
  const [editando, setEditando] = useState(null) // la quedada que se está cambiando, o null si es nueva
  const formulario = useRef(null)
  const [saving, setSaving] = useState(false)

  // Se llega desde "Quedar aquí" o "Proponer": abre el formulario ya relleno
  useEffect(() => {
    if (!proponer) return
    const bar = proponer.bar
    setEditando(null)
    setShowForm(true)
    const hoy = proponer.hoy ? paraHoy() : { date:'', time:'' }
    const titulo = bar ? `${proponer.hoy ? 'Hoy en' : 'Quedada en'} ${bar.name.trim()}` : proponer.hoy ? '¿Quién se apunta hoy?' : ''
    setForm({ title: titulo, description:'', bar_id: bar?.id || '', ...hoy })
    onProponerUsado()
  }, [proponer])

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))
  // Si se deja el título que ponemos nosotros, que no diga «hoy» cuando es otro día
  const cambiarFecha = date => setForm(p => ({ ...p, date, title: !date || date === paraHoy().date ? p.title
    : p.title === '¿Quién se apunta hoy?' ? '¿Quién se apunta?' : p.title.replace(/^Hoy en /, 'Quedada en ') }))

  const cerrarForm = () => { setShowForm(false); setEditando(null); setForm(VACIO) }
  function editar(q) {
    setEditando(q)
    setForm({ title: q.title, description: q.description || '', bar_id: q.bar_id || '', ...enCampos(q.scheduled_at) })
    setShowForm(true)
    setTimeout(() => formulario.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  async function submit() {
    if (!form.title.trim() || !form.date || !form.time) return
    // Si no se toca la fecha se deja como estaba, también en una quedada que ya ha empezado
    const antes = editando && enCampos(editando.scheduled_at)
    const mismaFecha = !!antes && antes.date === form.date && antes.time === form.time
    if (!mismaFecha && new Date(`${form.date}T${form.time}`) < new Date()) { toast('Esa fecha ya ha pasado', 'error'); return }
    setSaving(true)
    try {
      const scheduled_at = mismaFecha ? editando.scheduled_at : new Date(`${form.date}T${form.time}`).toISOString()
      const datos = { title: form.title, description: form.description, bar_id: form.bar_id || null, scheduled_at }
      if (editando) {
        await onEditQuedada(editando.id, datos)
        const seAvisa = (!mismaFecha || datos.bar_id !== editando.bar_id) && editando.quedada_asistentes?.some(a => a.user_id !== userId)
        cerrarForm()
        toast(seAvisa ? 'Quedada cambiada ✓ Avisamos a los apuntados' : 'Quedada cambiada ✓')
      } else {
        const preguntando = await onCreateQuedada(datos)
        cerrarForm()
        if (!preguntando) toast('Quedada creada ✓ Avisamos al resto')
      }
    } catch(e) { console.error(e); toast(editando ? 'No se pudo cambiar la quedada' : 'No se pudo crear la quedada', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div style={{ padding:'12px 12px 0' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
        <span style={{ fontFamily:'var(--font-display)', fontSize:13, fontWeight:700, color:'var(--gray-600)', textTransform:'uppercase', letterSpacing:1 }}><Icono n="calendario"/>Quedadas</span>
        <button onClick={() => showForm ? cerrarForm() : setShowForm(true)} style={{ background:'var(--red)', color:'white', border:'none', borderRadius:20, padding:'4px 12px', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'var(--font-display)' }}>
          {showForm ? (editando ? 'Dejarla como está' : 'Cancelar') : '+ Proponer'}
        </button>
      </div>

      {showForm && (
        <div ref={formulario} style={{ background:'var(--gray-50)', borderRadius:'var(--radius)', padding:12, marginBottom:12, border:'1px solid var(--border)' }}>
          {editando && <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, color:'var(--ink)', marginBottom:10 }}>Cambiar «{editando.title}»</div>}
          <div className="form-group">
            <label className="form-label">Título *</label>
            <input className="form-input" placeholder="Cañas del viernes" value={form.title} onChange={e => set('title', e.target.value)} />
          </div>
          <div className="form-2col">
            <div className="form-group">
              <label className="form-label">Fecha *</label>
              <input className="form-input" type="date" value={form.date} onChange={e => cambiarFecha(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Hora *</label>
              <input className="form-input" type="time" value={form.time} onChange={e => set('time', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Bar (opcional)</label>
            <select className="form-input" value={form.bar_id} onChange={e => set('bar_id', e.target.value)}>
              <option value="">Sin bar concreto</option>
              {bares.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Descripción</label>
            <input className="form-input" placeholder="Detalles opcionales..." value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <button className="primary-btn" onClick={submit} disabled={saving || !form.title.trim() || !form.date || !form.time}>
            {saving ? 'Guardando...' : editando ? 'Guardar cambios' : 'Proponer quedada'}
          </button>
        </div>
      )}

      {quedadas.length === 0 && !showForm && (
        <div style={{ padding:'16px 0', textAlign:'center', color:'var(--gray-400)', fontSize:13 }}>
          No hay quedadas planeadas. ¡Propón una!
        </div>
      )}

      {quedadas.map(q => {
        const attending = q.quedada_asistentes?.some(a => a.user_id === userId)
        const attendees = q.quedada_asistentes || []
        return (
          <div key={q.id} id={`quedada-${q.id}`} style={{ background:'var(--paper)', border:'1px solid var(--border)', borderRadius:'var(--radius-lg)', padding:12, marginBottom:8 }}>
            <div style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
              <div style={{ flex:1 }}>
                <div style={{ fontFamily:'var(--font-display)', fontSize:14, fontWeight:700, color:'var(--ink)' }}>{q.title}</div>
                <div style={{ fontSize:12, color:'var(--gray-400)', marginTop:3 }}>
                  <Icono n="reloj"/>{cuando(q.scheduled_at)}
                  {q.bares && <span> · 📍 {q.bares.name}</span>}
                </div>
                {q.description && <div style={{ fontSize:12, color:'var(--gray-600)', marginTop:4 }}>{q.description}</div>}
              </div>
              {q.user_id === userId && (
                <button aria-label="Cambiar quedada" onClick={() => editar(q)} style={{ background:'none', border:'none', color:'var(--gray-400)', cursor:'pointer', fontSize:14, marginRight:10 }}><Icono n="lapiz" size={16} solo/></button>
              )}
              {(q.user_id === userId || (grupo.soyAdmin && !grupo.ids.includes(q.user_id))) && (
                <button aria-label="Cancelar quedada" onClick={async () => { if (await confirmar('¿Cancelar esta quedada?', { boton: 'Sí, cancelarla', volver: 'No, dejarla', detalle: attendees.some(a => a.user_id !== userId) && new Date(q.scheduled_at) > new Date() ? 'Avisaremos a quienes se han apuntado.' : '' })) onDeleteQuedada(q.id) }} style={{ background:'none', border:'none', color:'var(--gray-400)', cursor:'pointer', fontSize:14 }}><Icono n="cerrar" size={16} solo/></button>
              )}
            </div>

            <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:10 }}>
              {/* Avatars */}
              <div style={{ display:'flex', gap:-4 }}>
                {attendees.slice(0,5).map((a, i) => (
                  <div key={a.user_id} style={{ width:24, height:24, borderRadius:'50%', background:'var(--red)', border:'2px solid var(--paper)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:800, color:'white', fontFamily:'var(--font-display)', marginLeft: i>0 ? -6 : 0, overflow:'hidden' }}>
                    {a.profiles?.avatar_url ? <img src={a.profiles.avatar_url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : initials(a.profiles?.display_name)}
                  </div>
                ))}
                {attendees.length > 5 && <div style={{ width:24, height:24, borderRadius:'50%', background:'var(--gray-200)', border:'2px solid var(--paper)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, color:'var(--gray-600)', marginLeft:-6 }}>+{attendees.length-5}</div>}
              </div>
              <span style={{ fontSize:12, color:'var(--gray-400)' }}>{attendees.length} apuntado{attendees.length !== 1 ? 's' : ''}</span>
              <button
                onClick={() => onToggleAsistencia(q.id, attending)}
                style={{ marginLeft:'auto', padding:'5px 12px', border:'none', borderRadius:20, fontSize:12, fontWeight:700, cursor:'pointer', background: attending ? 'var(--green-light)' : 'var(--red)', color: attending ? 'var(--green)' : 'white', fontFamily:'var(--font-display)' }}
              >
                {attending ? '✓ Apuntado' : 'Apuntarme'}
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
