import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { invitacionPendiente } from '../lib/invitacion'
import { leerCopia, guardarCopia } from '../lib/copia'

const CLAVE = 'barrio.grupo'

// Grupo que se está viendo: { id, nombre, codigo, soyAdmin, miembros: [{ id, display_name, avatar_url }], ids }
export const GrupoContext = createContext(null)
export const useGrupo = () => useContext(GrupoContext)

export function useGrupos(userId) {
  const [estado, setEstado] = useState({ de: null, grupos: [], error: false })
  const [activo, setActivo] = useState(() => { try { return localStorage.getItem(CLAVE) } catch { return null } })

  const cargar = useCallback(async () => {
    if (!userId) return
    // Se enseña enseguida lo último visto; sin red, supabase tarda unos segundos en rendirse
    const previa = leerCopia(`grupos.${userId}`)
    if (previa) setEstado(p => p.de === userId ? p : { de: userId, grupos: previa, error: false })
    const { data, error } = await supabase.from('grupos')
      .select('id, nombre, ciudad, created_at, grupo_miembros(user_id, rol, created_at, profiles!grupo_miembros_user_id_fkey(id, display_name, avatar_url)), grupo_invitaciones(codigo, activa)')
      .order('created_at')
    if (error) {
      console.error(error)
      // Sin red: se usan los grupos de la última vez, si los hay
      const copia = leerCopia(`grupos.${userId}`)
      setEstado(p => p.de === userId ? { ...p, error: true } : copia ? { de: userId, grupos: copia, error: true } : { ...p, error: true })
      return
    }
    const grupos = data.map(g => {
      const miembros = g.grupo_miembros.map(m => ({ ...m.profiles, id: m.user_id, rol: m.rol }))
        .sort((a, b) => (a.display_name || '').localeCompare(b.display_name || '', 'es'))
      return { id: g.id, nombre: g.nombre, ciudad: g.ciudad, miembros, ids: miembros.map(m => m.id).sort(), soyAdmin: miembros.some(m => m.id === userId && m.rol === 'admin'), codigo: g.grupo_invitaciones.find(i => i.activa)?.codigo }
    })
    guardarCopia(`grupos.${userId}`, grupos)
    // Si no ha cambiado nada se conserva el objeto, para no recargar toda la app
    setEstado(p => p.de === userId && !p.error && JSON.stringify(p.grupos) === JSON.stringify(grupos) ? p : { de: userId, grupos, error: false })
  }, [userId])

  useEffect(() => {
    if (!userId) return
    cargar()
    const ch = supabase.channel(`grupos-${userId}-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'grupo_miembros' }, cargar)
      .subscribe()
    // Al volver a la app puede haber cambios que el móvil dormido no recibió
    const alVolver = () => { if (document.visibilityState === 'visible') cargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => { supabase.removeChannel(ch); document.removeEventListener('visibilitychange', alVolver) }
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

  async function editar(id, datos) {
    const { error } = await supabase.from('grupos').update(datos).eq('id', id)
    if (error) throw error
    await cargar()
  }

  // Cambia algo del grupo y vuelve a cargarlo
  async function gestionar(nombre, args) {
    const { error } = await supabase.rpc(nombre, args)
    if (error) throw error
    await cargar()
  }

  const { grupos } = estado
  const grupo = useMemo(() => grupos.find(g => g.id === activo) || grupos[0] || null, [grupos, activo])
  return {
    grupos, grupo, cambiar, recargar: cargar, error: estado.error,
    cargando: !!userId && estado.de !== userId,
    crear: async (nombre, ciudad) => {
      const id = await accion('crear_grupo', { p_nombre: nombre })
      // El grupo ya existe: si falla la ciudad, se puede poner después
      if (ciudad) await editar(id, { ciudad }).catch(console.error)
    },
    unirse: codigo => accion('unirse_a_grupo', { p_codigo: codigo }),
    renovarEnlace: id => gestionar('renovar_invitacion', { p_grupo: id }),
    expulsar: (id, persona) => gestionar('expulsar_de_grupo', { p_grupo: id, p_user: persona }),
    salir: id => gestionar('salir_de_grupo', { p_grupo: id }),
    renombrar: (id, nombre) => editar(id, { nombre }),
    cambiarCiudad: (id, ciudad) => editar(id, { ciudad: ciudad || null }),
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
  // Un enlace pegado a mano: se enseña la misma invitación que al abrirlo
  async function abrir(nuevo) {
    const { data, error } = await supabase.rpc('ver_invitacion', { p_codigo: nuevo })
    if (error || !data) throw error || new Error('Invitación no válida')
    setInfo(data)
    setCodigo(nuevo)
  }
  return { codigo, info, abrir, quitar: () => setCodigo(null) }
}
