import { useCallback, useEffect, useState } from 'react'
import { useAlVolver } from './useAlVolver'
import { supabase } from '../lib/supabase'
import { leerCopia, guardarCopia, borrarCopias } from '../lib/copia'
import { olvidarFotos } from '../lib/fotos'

// La sesión que hay en el móvil, aunque toque renovarla. Con ella se enseña ya lo último visto; las consultas
// esperan solas a que supabase la renueve, y si ya no vale, avisa (SIGNED_OUT) y se vuelve a la portada
function guardada() {
  try {
    const s = JSON.parse(localStorage.getItem(supabase.auth.storageKey))
    return s?.user?.id && s.refresh_token ? s : null
  } catch { return null }
}

export function useAuth() {
  const [session, setSession] = useState(guardada)
  const [profile, setProfile] = useState(() => session ? leerCopia(`perfil.${session.user.id}`) : null)
  const [loading, setLoading] = useState(!profile)
  const userId = session?.user?.id

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, nueva) => {
      // Sin red no se puede renovar y llega vacía, pero la guardada sirve para abrir con lo último visto
      if (!nueva && evento === 'INITIAL_SESSION' && guardada()) return
      setSession(nueva)
      if (!nueva) { setProfile(null); setLoading(false) }
    })
    return () => subscription.unsubscribe()
  }, [])

  const pedirPerfil = useCallback(async () => {
    if (!userId) return
    // Lo último visto, para no esperar a la red (o poder abrir sin ella)
    const previo = leerCopia(`perfil.${userId}`)
    if (previo) { setProfile(p => p?.id === userId ? p : previo); setLoading(false) }
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (data) { setProfile(data); guardarCopia(`perfil.${userId}`, data) }
    setLoading(false)
  }, [userId])
  useEffect(() => { pedirPerfil() }, [pedirPerfil])
  useAlVolver(pedirPerfil)

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })
  }

  async function signOut() {
    await supabase.auth.signOut()
    borrarCopias()
    olvidarFotos()
  }

  return { session, profile, loading, signInWithGoogle, signOut, recargarPerfil: pedirPerfil }
}
