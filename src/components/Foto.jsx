import { useFoto } from '../lib/fotos'

// Como <img>, para las fotos de la app: pide el enlace privado con el que se ven
export default function Foto({ src, alt = '', ...resto }) {
  const [url, alFallar] = useFoto(src)
  return <img {...resto} src={url || undefined} alt={url ? alt : ''} onError={alFallar} />
}
