import { distancia, enCiudad } from './geo'

// «Bar Aurora», «aurora » y «Taberna Aurora» son el mismo nombre
const clave = s => {
  const t = (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  return t.replace(/^(el |la )?(bar|cafe|cafeteria|cerveceria|taberna|restaurante|bodega|meson) (?=.)/, '').replace(/^(el|la|los|las) (?=.)/, '')
}
export const mismoNombre = (a, b) => !!clave(a) && clave(a) === clave(b)

// El bar que ya está con ese nombre, o undefined. Si se sabe que está en otro sitio (a más de 1 km del pin nuevo, o fuera
// de la ciudad si aún no hay pin), es otro bar
export const barRepetido = (bares, nombre, sitio, centro) => bares.find(b => mismoNombre(b.name, nombre)
  && (b.lat == null || b.lng == null || (sitio ? distancia(sitio, b) < 1000 : !centro || enCiudad(centro, b))))
