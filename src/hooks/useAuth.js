import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { leerCopia, guardarCopia, borrarCopias } from '../lib/copia'
import { olvidarFotos } from '../lib/fotos'

export function useAuth() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId) {
    // Lo último visto, para no esperar a la red (o poder abrir sin ella)
    const previo = leerCopia(`perfil.${userId}`)
    if (previo) { setProfile(p => p || previo); setLoading(false) }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (data) { setProfile(data); guardarCopia(`perfil.${userId}`, data) }
    else if (error) setProfile(p => p || leerCopia(`perfil.${userId}`)) // sin red: el de la última vez
    setLoading(false)
  }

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

  return { session, profile, loading, signInWithGoogle, signOut }
}
