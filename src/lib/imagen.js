// Reduce las fotos del móvil antes de subirlas, para que quepan muchas más en el plan gratis.
// Se baja la calidad poco a poco hasta entrar en el peso. Si algo falla, se sube la original.
const FOTO = { lado: 1280, peso: 250 * 1024 }
export const MINI = { lado: 400, peso: 28 * 1024 } // para listas y caras
export const AVATAR = { lado: 512, peso: 80 * 1024 }
export const CAPTURA = { lado: 1600, peso: 400 * 1024 } // más grande: hay que poder leer el texto
const CALIDADES = [0.8, 0.7, 0.6, 0.5]

export async function comprimirImagen(file, { lado, peso } = FOTO) {
  if (!file || !file.type?.startsWith('image/') || file.type === 'image/gif') return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * escala)
    const h = Math.round(bitmap.height * escala)
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close?.()
    let blob = null
    for (const calidad of CALIDADES) {
      blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', calidad)) || blob
      if (blob && blob.size <= peso) break
    }
    if (!blob || blob.size >= file.size) return file
    return new File([blob], (file.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch (e) {
    console.warn('No se pudo comprimir la imagen', e)
    return file
  }
}
