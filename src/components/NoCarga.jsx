import Icono from './Icono'

// En vez de «aún no hay nada», cuando lo que pasa es que no se ha podido cargar
export default function NoCarga({ que, onReintentar }) {
  return (
    <div className="empty-state" role="status">
      <div className="emoji" style={{ color: 'var(--gray-400)' }}><Icono n="vacio" size={40} solo/></div>
      <div className="title">No se han podido cargar {que}</div>
      <div style={{ marginBottom: 18 }}>Mira si tienes conexión y prueba otra vez</div>
      <button className="primary-btn" style={{ width: 'auto', padding: '12px 22px' }} onClick={onReintentar}>Reintentar</button>
    </div>
  )
}
