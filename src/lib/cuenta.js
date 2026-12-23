import { supabase } from './supabase'
import { borrarCopias } from './copia'
import { olvidarFotos } from './fotos'
import { reportarError } from './errores'

const BUCKET = 'bar-images'

// Borra las fotos que subió esta persona (también ve las de sus amigos, pero las reglas de Storage solo dejan borrar las propias),
// salvo las que aún usa la portada de algún bar, que es de todos.
async function borrarMisArchivos() {
  const { data: bares } = await supabase.from('bares').select('image_url')
  const enUso = new Set((bares || []).map(b => b.image_url).filter(Boolean))
  const sobran = []
  for (const carpeta of ['bars', 'avatars']) {
    const { data } = await supabase.storage.from(BUCKET).list(carpeta, { limit: 1000 })
    for (const f of data || []) {
      if (!f.id) continue // carpetas
      const ruta = `${carpeta}/${f.name}`
      if (!enUso.has(supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl)) sobran.push(ruta)
    }
  }
  // Con cada foto se va su miniatura, la hiciera quien la hiciera
  if (sobran.length) await supabase.storage.from(BUCKET).remove(sobran.flatMap(r => [r, `mini/${r}`]))
}

export async function borrarMiCuenta() {
  try { await borrarMisArchivos() } catch (e) { reportarError(e, 'borrar archivos') } // no impide borrar la cuenta
  const { error } = await supabase.rpc('borrar_mi_cuenta')
  if (error) throw error
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
  borrarCopias()
  olvidarFotos()
}
