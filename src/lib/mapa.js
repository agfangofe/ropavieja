import { Map, Marker, AttributionControl, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { ESTILO_MAPA } from './mapaEstilo'

setWorkerUrl(workerUrl)

export const SOL = [-3.7038, 40.4168]

export function crearMapa(container, opciones = {}) {
  const m = new Map({
    container, style: ESTILO_MAPA, center: SOL, zoom: 13, maxZoom: 19,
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
