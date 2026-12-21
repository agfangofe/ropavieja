import { useEffect, useState } from 'react'
import { reportarError } from './errores'

// Pequeño sistema de avisos ("toasts") y diálogos de confirmación con el diseño de la app.
// Uso: toast('Guardado'), toast('No se pudo guardar', 'error'), await confirmar('¿Eliminar?')

let estado = { toasts: [], dialogo: null }
const oyentes = new Set()
let seq = 0
const emitir = () => oyentes.forEach(fn => fn(estado))

export function toast(mensaje, tipo = 'ok') {
  const id = ++seq
  estado = { ...estado, toasts: [...estado.toasts.slice(-2), { id, mensaje, tipo }] }
  emitir()
  setTimeout(() => {
    estado = { ...estado, toasts: estado.toasts.filter(t => t.id !== id) }
    emitir()
  }, tipo === 'error' ? 4500 : 2200)
}

export function confirmar(mensaje, { boton = 'Eliminar', volver = 'Cancelar', peligro = true, detalle = '' } = {}) {
  return new Promise(resolve => {
    estado.dialogo?.resolve(false)
    estado = { ...estado, dialogo: { mensaje, boton, volver, peligro, detalle, resolve } }
    emitir()
  })
}

function cerrarDialogo(valor) {
  estado.dialogo?.resolve(valor)
  estado = { ...estado, dialogo: null }
  emitir()
}

// Convierte las respuestas de Supabase ({ data, error }) en errores que se pueden capturar
export async function chk(promesa) {
  const r = await promesa
  if (r?.error) { reportarError(r.error, 'supabase'); throw r.error }
  return r
}

const CSS = `
.ui-toasts{position:fixed;left:0;right:0;bottom:88px;display:flex;flex-direction:column;align-items:center;gap:6px;z-index:1000;pointer-events:none;padding:0 16px}
.ui-toast{max-width:440px;background:var(--ink);color:var(--paper);font-family:var(--font-body);font-size:13px;font-weight:500;padding:10px 16px;border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.25);animation:uiIn .2s ease}
.ui-toast.error{background:var(--red-dark)}
.ui-overlay{position:fixed;inset:0;background:rgba(26,25,22,.5);z-index:1001;display:flex;align-items:center;justify-content:center;padding:24px;animation:fadeIn .15s ease}
.ui-dialog{background:var(--paper);border-radius:18px;padding:20px;max-width:340px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.25);animation:popIn .2s ease}
.ui-dialog h3{font-family:var(--font-display);font-size:16px;font-weight:800;color:var(--ink);margin-bottom:6px}
.ui-dialog p{font-size:13px;color:var(--gray-600);line-height:1.45}
.ui-dialog .acc{display:flex;gap:8px;margin-top:18px}
.ui-dialog button{flex:1;padding:11px;border-radius:12px;font-family:var(--font-display);font-weight:700;font-size:14px;cursor:pointer;border:1px solid var(--border-strong);background:var(--gray-50);color:var(--ink)}
.ui-dialog button.pri{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.ui-dialog button.peligro{background:var(--red);border-color:var(--red);color:white}
@keyframes uiIn{from{transform:translateY(8px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.ui-toast,.ui-overlay,.ui-dialog{animation:none}}
`

export function UIHost() {
  const [s, setS] = useState(estado)
  useEffect(() => { oyentes.add(setS); return () => oyentes.delete(setS) }, [])
  useEffect(() => {
    if (!s.dialogo) return
    const onKey = e => { if (e.key === 'Escape') cerrarDialogo(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [s.dialogo])

  return (
    <>
      <style>{CSS}</style>
      <div className="ui-toasts" role="status" aria-live="polite">
        {s.toasts.map(t => <div key={t.id} className={`ui-toast ${t.tipo}`}>{t.mensaje}</div>)}
      </div>
      {s.dialogo && (
        <div className="ui-overlay" onClick={e => e.target === e.currentTarget && cerrarDialogo(false)}>
          <div className="ui-dialog" role="alertdialog" aria-modal="true">
            <h3>{s.dialogo.mensaje}</h3>
            {s.dialogo.detalle && <p>{s.dialogo.detalle}</p>}
            <div className="acc">
              <button onClick={() => cerrarDialogo(false)}>{s.dialogo.volver}</button>
              <button className={s.dialogo.peligro ? 'peligro' : 'pri'} onClick={() => cerrarDialogo(true)} autoFocus>{s.dialogo.boton}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
