// Reduce las fotos del móvil antes de subirlas: lado mayor 1600 px y JPEG al 80 %.
// Una foto de 3-4 MB queda en unos 200-400 KB. Si algo falla, se sube la original.
const LADO_MAX = 1600
const CALIDAD = 0.8

export async function comprimirImagen(file) {
  if (!file || !file.type?.startsWith('image/') || file.type === 'image/gif') return file
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * escala)
    const h = Math.round(bitmap.height * escala)
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
    bitmap.close?.()
    const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', CALIDAD))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], (file.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch (e) {
    console.warn('No se pudo comprimir la imagen', e)
    return file
  }
}
