import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { invitacionPendiente } from '../lib/invitacion'

const CLAVE = 'barrio.grupo'

// Grupo que se está viendo: { id, nombre, codigo, soyAdmin, miembros: [{ id, display_name, avatar_url }], ids }
export const GrupoContext = createContext(null)
export const useGrupo = () => useContext(GrupoContext)

export function useGrupos(userId) {
  const [estado, setEstado] = useState({ de: null, grupos: [], error: false })
  const [activo, setActivo] = useState(() => { try { return localStorage.getItem(CLAVE) } catch { return null } })

  const cargar = useCallback(async () => {
    if (!userId) return
    const { data, error } = await supabase.from('grupos')
      .select('id, nombre, created_at, grupo_miembros(user_id, rol, created_at, profiles!grupo_miembros_user_id_fkey(id, display_name, avatar_url)), grupo_invitaciones(codigo, activa)')
      .order('created_at')
    if (error) { console.error(error); setEstado(p => ({ ...p, error: true })); return }
    const grupos = data.map(g => {
      const miembros = g.grupo_miembros.map(m => ({ ...m.profiles, id: m.user_id, rol: m.rol }))
        .sort((a, b) => (a.display_name || '').localeCompare(b.display_name || '', 'es'))
      return { id: g.id, nombre: g.nombre, miembros, ids: miembros.map(m => m.id).sort(), soyAdmin: miembros.some(m => m.id === userId && m.rol === 'admin'), codigo: g.grupo_invitaciones.find(i => i.activa)?.codigo }
    })
    // Si no ha cambiado nada se conserva el objeto, para no recargar toda la app
    setEstado(p => p.de === userId && !p.error && JSON.stringify(p.grupos) === JSON.stringify(grupos) ? p : { de: userId, grupos, error: false })
  }, [userId])

  useEffect(() => {
    if (!userId) return
    cargar()
    const ch = supabase.channel(`grupos-${userId}-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grupo_miembros' }, cargar)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [cargar, userId])

  const cambiar = useCallback(id => {
    setActivo(id)
    try { localStorage.setItem(CLAVE, id) } catch { /* sin almacenamiento */ }
  }, [])

  async function accion(nombre, args) {
    const { data, error } = await supabase.rpc(nombre, args)
    if (error) throw error
    await cargar()
    cambiar(data)
    return data
  }

  const { grupos } = estado
  const grupo = useMemo(() => grupos.find(g => g.id === activo) || grupos[0] || null, [grupos, activo])
  return {
    grupos, grupo, cambiar, recargar: cargar, error: estado.error,
    cargando: !!userId && estado.de !== userId,
    crear: nombre => accion('crear_grupo', { p_nombre: nombre }),
    unirse: codigo => accion('unirse_a_grupo', { p_codigo: codigo }),
    renombrar: async (id, nombre) => {
      const { error } = await supabase.from('grupos').update({ nombre }).eq('id', id)
      if (error) throw error
      await cargar()
    },
  }
}

// Datos del grupo al que invita el enlace que se ha abierto
export function useInvitacion() {
  const [codigo, setCodigo] = useState(invitacionPendiente)
  const [info, setInfo] = useState(null) // null = cargando, false = no válida
  useEffect(() => {
    if (!codigo) return
    let vivo = true
    supabase.rpc('ver_invitacion', { p_codigo: codigo }).then(({ data, error }) => { if (vivo && !error) setInfo(data || false) })
    return () => { vivo = false }
  }, [codigo])
  return { codigo, info, quitar: () => setCodigo(null) }
}
