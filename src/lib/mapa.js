import { Map, Marker, AttributionControl, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { ESTILO_MAPA } from './mapaEstilo'

setWorkerUrl(workerUrl)

// Sin ciudad ni bares se ve la península entera, sin dar ninguna ciudad por hecha
const ESPANA = { center: [-3.7, 40], zoom: 4.6 }
export const ZOOM_CIUDAD = 12.5

export function crearMapa(container, opciones = {}) {
  const m = new Map({
    container, style: ESTILO_MAPA, ...ESPANA, maxZoom: 19,
    dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: false, ...opciones,
  })
  m.touchZoomRotate.disableRotation()
  m.addControl(new AttributionControl({ compact: true }), 'bottom-left')
  // MapLibre abre los créditos desplegados; los dejamos plegados en la "i"
  m.once('load', () => container.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
  return m
}

export function pinSuelto(m, { lat, lng }, onMove) {
  const mk = new Marker({ color: '#D94F3D', draggable: true }).setLngLat([lng, lat]).addTo(m)
  mk.on('dragend', () => { const p = mk.getLngLat(); onMove({ lat: p.lat, lng: p.lng }) })
  return mk
}

export { Marker }
