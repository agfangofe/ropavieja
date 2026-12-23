import { useEffect, useState } from 'react'
import AvisosBanner, { AVISOS_OCULTO } from './AvisosBanner'
import Puntuar, { tocaPuntuar } from './Puntuar'
import InstalarApp from './InstalarApp'
import Icono from './Icono'
import { compartirGrupo, invitarPorWhatsApp } from './Grupos'
import { useAvisos } from '../hooks/useAvisos'
import { esMovil, estaInstalada, instalarOcultado } from '../lib/instalar'
import { INVITAR_OCULTO, anotarVisto, cansado, enPausa, estaOculto, pausar } from '../lib/consejos'
import { ocultar } from '../lib/ocultar'

function Invitar({ grupo, onCerrar }) {
  const n = grupo.ids.length
  return (
    <div style={{ position: 'relative', margin: '12px 12px 0', padding: 14, background: 'var(--red-light)', borderRadius: 'var(--radius-lg)' }}>
      <button onClick={() => { ocultar(INVITAR_OCULTO); onCerrar() }} aria-label="Cerrar" style={{ position: 'absolute', top: 6, right: 6, width: 36, height: 36, background: 'none', border: 'none', color: 'var(--gray-600)', cursor: 'pointer' }}><Icono n="cerrar" size={16} solo /></button>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 700, color: 'var(--ink)', paddingRight: 28, overflowWrap: 'break-word' }}>{n === 1 ? `Estás solo en «${grupo.nombre}»` : `Sois ${n} en «${grupo.nombre}»`}</div>
      <div style={{ fontSize: 13, color: 'var(--gray-600)', margin: '4px 0 10px' }}>Manda el enlace a tus amigos y empezad a puntuar.</div>
      <button className="primary-btn" style={{ background: '#1F9D55' }} onClick={() => invitarPorWhatsApp(grupo)}>Invitar por WhatsApp</button>
      <button className="cancel-lnk" style={{ color: 'var(--gray-600)', paddingBottom: 0 }} onClick={() => compartirGrupo(grupo)}>Otras formas de compartir</button>
    </div>
  )
}

// El consejo más útil ahora mismo, y solo ese
export default function Consejo({ grupo, bares, cargando, userId, onAbrirBar, onAnadirBar, onPuntuado }) {
  const { estado } = useAvisos(userId)
  const [, repintar] = useState(0)

  const instalada = estaInstalada()
  const puedeInstalar = esMovil && !instalada && !instalarOcultado()
  const puedeAvisar = estado === 'default' && !estaOculto(AVISOS_OCULTO)
  const puedeInvitar = !!grupo.codigo && !estaOculto(INVITAR_OCULTO)
  const tocan = cargando || estado === null || enPausa() ? [] : [
    ['solo', grupo.ids.length === 1 && puedeInvitar],
    ['votar', tocaPuntuar(bares, userId)],                             // lo primero, y al acabar sale el siguiente
    ['avisos', instalada && puedeAvisar],                              // acaba de instalarla: es lo que falta
    ['instalar', puedeInstalar],
    ['avisos', !puedeInstalar && puedeAvisar],
    ['invitar', grupo.ids.length === 2 && puedeInvitar],
  ].filter(([, toca]) => toca).map(([id]) => id)
  // Si ya no queda otro que enseñar, vuelve el de puntuar
  const id = tocan.find(id => id === 'solo' || !cansado(id)) || tocan.find(id => id === 'votar')

  useEffect(() => { if (id) anotarVisto(id) }, [id])
  const cerrar = () => { pausar(); repintar(n => n + 1) }

  if (id === 'avisos') return <AvisosBanner userId={userId} onCerrar={cerrar} />
  if (id === 'solo' || id === 'invitar') return <Invitar grupo={grupo} onCerrar={cerrar} />
  if (id === 'votar') return <Puntuar key={grupo.id} bares={bares} userId={userId} onAbrir={onAbrirBar} onAnadir={onAnadirBar} onGuardado={onPuntuado} onCerrar={cerrar} />
  if (id === 'instalar') return <InstalarApp onCerrar={cerrar} />
  return null
}
