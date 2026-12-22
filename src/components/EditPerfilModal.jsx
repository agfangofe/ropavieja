import Foto from './Foto'
import { useState, useRef } from 'react'
import Icono from './Icono'
import { supabase } from '../lib/supabase'
import { comprimirImagen, AVATAR } from '../lib/imagen'
import { toast, chk } from '../lib/ui'
import { COLORES_PERFIL, BEBIDAS } from '../lib/perfil'

export default function EditPerfilModal({ profile, bares = [], onClose, onRefresh }) {
  const [form, setForm] = useState({
    display_name: profile?.display_name || '',
    bio: profile?.bio || '',
    ciudad: profile?.ciudad || '',
    bebida: profile?.bebida || '',
    color: profile?.color || COLORES_PERFIL[0].valor,
    bar_favorito: profile?.bar_favorito || '',
  })
  const [saving, setSaving] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(profile?.avatar_url || null)
  const fileRef = useRef()

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  function handleAvatar(e) {
    const file = e.target.files[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  async function save() {
    if (!form.display_name.trim()) { toast('Pon un nombre', 'error'); return }
    setSaving(true)
    try {
      let avatar_url = profile?.avatar_url
      if (avatarFile) {
        // Nombre nuevo cada vez: así el móvil no sigue enseñando la foto anterior guardada en caché
        const file = await comprimirImagen(avatarFile, AVATAR)
        const path = `avatars/${profile.id}-${Date.now()}.jpg`
        await chk(supabase.storage.from('bar-images').upload(path, file, { contentType: file.type || 'image/jpeg', cacheControl: '31536000' }))
        avatar_url = supabase.storage.from('bar-images').getPublicUrl(path).data.publicUrl
      }
      await chk(supabase.from('profiles').update({
        display_name: form.display_name.trim().slice(0, 60),
        bio: form.bio.trim().slice(0, 300) || null,
        ciudad: form.ciudad.trim().slice(0, 60) || null,
        bebida: form.bebida || null,
        color: form.color,
        bar_favorito: form.bar_favorito || null,
        avatar_url,
      }).eq('id', profile.id))
      toast('Perfil guardado ✓')
      onRefresh()
      onClose()
    } catch (e) { console.error(e); toast('No se pudo guardar el perfil', 'error') }
    finally { setSaving(false) }
  }

  const baresOrdenados = [...bares].sort((a, b) => a.name.localeCompare(b.name, 'es'))

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet" style={{ maxHeight: '92vh' }}>
        <div className="sheet-handle" />
        <div className="sheet-title">Editar perfil</div>

        {/* Foto, con el color de fondo elegido */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16, background: form.color, borderRadius: 16, padding: '18px 0' }}>
          <button type="button" aria-label="Cambiar foto" style={{ position: 'relative', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }} onClick={() => fileRef.current.click()}>
            <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'var(--red)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'white' }}>
              {avatarPreview
                ? <Foto src={avatarPreview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : form.display_name?.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()}
            </div>
            <div style={{ position: 'absolute', bottom: 0, right: 0, width: 26, height: 26, borderRadius: '50%', background: 'var(--paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}><Icono n="camara" size={14} solo/></div>
          </button>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatar} />
        </div>

        <div className="form-group">
          <label className="form-label">Color de tu perfil</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {COLORES_PERFIL.map(c => (
              <button key={c.valor} type="button" aria-label={c.nombre} title={c.nombre} onClick={() => set('color', c.valor)}
                style={{ width: 34, height: 34, borderRadius: '50%', background: c.valor, cursor: 'pointer', border: form.color === c.valor ? '3px solid var(--amber)' : '3px solid transparent', boxShadow: '0 0 0 1px var(--border-strong)' }} />
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Nombre</label>
          <input className="form-input" maxLength={60} placeholder="Tu nombre" value={form.display_name} onChange={e => set('display_name', e.target.value)} />
        </div>

        <div className="form-group">
          <label className="form-label">Bio</label>
          <textarea className="form-input" rows={3} maxLength={300} placeholder="Amante de las gildas y las cañas frías..." value={form.bio} onChange={e => set('bio', e.target.value)} />
          <div style={{ fontSize: 12, color: 'var(--gray-400)', textAlign: 'right' }}>{form.bio.length}/300</div>
        </div>

        <div className="form-group">
          <label className="form-label">Lo que siempre pides</label>
          <select className="form-input" value={form.bebida} onChange={e => set('bebida', e.target.value)}>
            <option value="">—</option>
            {BEBIDAS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Tu bar favorito</label>
          <select className="form-input" value={form.bar_favorito} onChange={e => set('bar_favorito', e.target.value)}>
            <option value="">—</option>
            {baresOrdenados.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Ciudad</label>
          <input className="form-input" maxLength={60} placeholder="Madrid, Barcelona..." value={form.ciudad} onChange={e => set('ciudad', e.target.value)} />
        </div>

        <button className="primary-btn" onClick={save} disabled={saving}>
          {saving ? 'Guardando...' : 'Guardar perfil'}
        </button>
        <button className="cancel-lnk" onClick={onClose}>Cancelar</button>
      </div>
    </div>
  )
}
