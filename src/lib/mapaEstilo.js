// Estilo propio del mapa, pensado para orientarse a pie: calles claras, parques, metro y poco más.
// Las teselas son de OpenFreeMap (datos de OpenStreetMap): gratis, sin clave y sin límite de visitas.

const ancho = (...pares) => ['interpolate', ['exponential', 1.5], ['zoom'], ...pares]
const clase = (...c) => ['match', ['get', 'class'], c, true, false]
const NOMBRE = ['coalesce', ['get', 'name:es'], ['get', 'name']]
const LINEA = { 'line-cap': 'round', 'line-join': 'round' }
const HALO = { 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.4 }
const capa = (id, type, fuente, resto) => ({ id, type, source: 'mapa', 'source-layer': fuente, ...resto })

const ES_LINEA = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false]
const SUPERFICIE = ['!=', ['get', 'brunnel'], 'tunnel']
const via = (id, filtro, color, w, extra = {}) => capa(id, 'line', 'transportation', {
  filter: ['all', filtro, ES_LINEA, SUPERFICIE], layout: LINEA, paint: { 'line-color': color, 'line-width': w }, ...extra,
})
const CALLE = clase('minor', 'service')
const MEDIA = clase('secondary', 'tertiary')
const GRANDE = clase('primary', 'trunk')
const AUTOVIA = clase('motorway')

export const ESTILO_MAPA = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { mapa: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': '#F4F2EE' } },
    capa('verde', 'fill', 'landcover', { filter: clase('wood', 'grass'), paint: { 'fill-color': '#CFE8CC', 'fill-opacity': 0.75 } }),
    capa('parque', 'fill', 'park', { paint: { 'fill-color': '#CFE8CC', 'fill-opacity': 0.6 } }),
    capa('hospital', 'fill', 'landuse', { filter: clase('hospital'), paint: { 'fill-color': '#F9E4E2' } }),
    capa('escuela', 'fill', 'landuse', { filter: clase('school', 'university', 'college'), paint: { 'fill-color': '#EFEBDD' } }),
    capa('deporte', 'fill', 'landuse', { filter: clase('pitch', 'stadium', 'playground'), paint: { 'fill-color': '#BFE0BF' } }),
    capa('rio', 'line', 'waterway', { filter: SUPERFICIE, paint: { 'line-color': '#A5D2EE', 'line-width': ancho(11, 0.5, 20, 8) } }),
    capa('agua', 'fill', 'water', { filter: SUPERFICIE, paint: { 'fill-color': '#A5D2EE' } }),
    capa('edificios', 'fill', 'building', { minzoom: 14.5, paint: {
      'fill-color': '#E9E5DE', 'fill-outline-color': '#DBD6CD',
      'fill-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, 1],
    } }),
    capa('plazas', 'fill', 'transportation', { minzoom: 13, filter: ['!', ES_LINEA], paint: { 'fill-color': '#FBFAF7' } }),
    via('tren', clase('rail'), '#C9C6C0', ancho(12, 0.5, 18, 2.5)),
    via('peatonal', clase('path', 'pedestrian'), '#FFFFFF', ancho(14, 0.6, 16, 2, 20, 14), { minzoom: 14 }),
    via('calle-borde', CALLE, '#DDD8CF', ancho(13, 1, 15, 4.5, 17, 11, 20, 42), { minzoom: 13 }),
    via('media-borde', MEDIA, '#D6D0C4', ancho(11, 1, 15, 8, 17, 17, 20, 56), { minzoom: 11 }),
    via('grande-borde', GRANDE, '#E9C877', ancho(8, 1, 13, 5, 15, 11, 17, 22, 20, 68)),
    via('autovia-borde', AUTOVIA, '#E5B85C', ancho(6, 1, 13, 6, 15, 12, 17, 23, 20, 70)),
    via('calle', CALLE, '#FFFFFF', ancho(13, 0.6, 15, 3.5, 17, 9.5, 20, 39), { minzoom: 12.5 }),
    via('media', MEDIA, '#FFFFFF', ancho(11, 0.6, 15, 7, 17, 15.5, 20, 53), { minzoom: 10.5 }),
    via('grande', GRANDE, '#FFEBB5', ancho(8, 0.6, 13, 4, 15, 9.5, 17, 20, 20, 64)),
    via('autovia', AUTOVIA, '#FFDD8F', ancho(6, 0.6, 13, 5, 15, 10.5, 17, 21, 20, 66)),
    capa('nombre-calle', 'symbol', 'transportation_name', { minzoom: 14.5, filter: clase('minor', 'service', 'pedestrian', 'path'),
      layout: { 'symbol-placement': 'line', 'text-field': NOMBRE, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14.5, 10.5, 18, 14] },
      paint: { 'text-color': '#6B675F', ...HALO } }),
    capa('nombre-avenida', 'symbol', 'transportation_name', { minzoom: 12.5, filter: clase('primary', 'secondary', 'tertiary', 'trunk'),
      layout: { 'symbol-placement': 'line', 'text-field': NOMBRE, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 12.5, 11, 18, 15] },
      paint: { 'text-color': '#4E4A43', ...HALO } }),
    capa('portales', 'symbol', 'housenumber', { minzoom: 17.5,
      layout: { 'text-field': ['get', 'housenumber'], 'text-font': ['Noto Sans Regular'], 'text-size': 10 },
      paint: { 'text-color': '#A39E94' } }),
    capa('nombre-parque', 'symbol', 'poi', { minzoom: 14.5, filter: ['all', clase('park'), ['<', ['get', 'rank'], 10]],
      layout: { 'text-field': NOMBRE, 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-max-width': 8 },
      paint: { 'text-color': '#3A7D5B', ...HALO } }),
    capa('metro-punto', 'circle', 'poi', { minzoom: 13, filter: clase('rail', 'railway'),
      paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 13, 2.5, 17, 6], 'circle-color': '#2F6FB5', 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 1.5 } }),
    capa('metro', 'symbol', 'poi', { minzoom: 14, filter: clase('rail', 'railway'),
      layout: { 'text-field': NOMBRE, 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-anchor': 'left', 'text-offset': [0.8, 0], 'text-max-width': 8 },
      paint: { 'text-color': '#2F6FB5', ...HALO } }),
    capa('barrio', 'symbol', 'place', { minzoom: 11, maxzoom: 16, filter: clase('suburb', 'quarter', 'neighbourhood'),
      layout: { 'text-field': NOMBRE, 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-max-width': 8, 'text-letter-spacing': 0.03 },
      paint: { 'text-color': '#8A857B', ...HALO } }),
    capa('pueblo', 'symbol', 'place', { minzoom: 8, maxzoom: 14, filter: clase('town', 'village'),
      layout: { 'text-field': NOMBRE, 'text-font': ['Noto Sans Regular'], 'text-size': 12.5 },
      paint: { 'text-color': '#4E4A43', ...HALO } }),
    capa('ciudad', 'symbol', 'place', { maxzoom: 13, filter: clase('city'),
      layout: { 'text-field': NOMBRE, 'text-font': ['Noto Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 12, 11, 19] },
      paint: { 'text-color': '#1A1916', ...HALO } }),
  ],
}
