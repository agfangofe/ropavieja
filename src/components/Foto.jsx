import { useFoto } from '../lib/fotos'

// Como <img>, para las fotos de la app: pide el enlace privado con el que se ven. mini: para listas y caras, la versión pequeña
export default function Foto({ src, mini = false, alt = '', ...resto }) {
  const [url, alFallar] = useFoto(src, mini)
  return <img {...resto} src={url || undefined} alt={url ? alt : ''} onError={alFallar} />
}
