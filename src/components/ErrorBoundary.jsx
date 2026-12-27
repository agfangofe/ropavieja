import { Component } from 'react'
import { reportarError } from '../lib/errores'
import { olvidarPestana } from '../lib/pestana'
import { avisarDeCaida } from '../lib/problemas'
import ProblemaModal from './ProblemaModal'

// Si algo revienta al pintar la app, en vez de una pantalla en blanco sale esto.
export default class ErrorBoundary extends Component {
  state = { roto: false, contar: false, avisado: false }
  static getDerivedStateFromError() { return { roto: true } }
  componentDidCatch(error, info) {
    olvidarPestana()
    reportarError(error, info?.componentStack?.slice(0, 1500))
    avisarDeCaida(error).then(avisado => this.setState({ avisado }))
  }
  render() {
    if (!this.state.roto) return this.props.children
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, background: '#1A1916', color: '#FDFCFA', fontFamily: 'system-ui, sans-serif', padding: 24, textAlign: 'center' }}>
        <div style={{ fontSize: 40 }}>🍺💥</div>
        <div style={{ fontSize: 20, fontWeight: 800 }}>Se nos ha caído la caña</div>
        <div style={{ fontSize: 14, color: '#9E9A92', maxWidth: 300 }}>Algo ha fallado. {this.state.avisado && 'Ya nos ha llegado el aviso. '}Prueba a recargar.</div>
        <button onClick={() => location.reload()} style={{ marginTop: 6, background: '#D94F3D', color: 'white', border: 'none', borderRadius: 12, padding: '12px 22px', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Recargar</button>
        <button onClick={() => this.setState({ contar: true })} style={{ background: 'none', border: 'none', color: '#FDFCFA', textDecoration: 'underline', fontSize: 14, padding: 10, cursor: 'pointer' }}>Contar qué ha pasado</button>
        {this.state.contar && <ProblemaModal onClose={() => this.setState({ contar: false })} />}
      </div>
    )
  }
}
