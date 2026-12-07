import { supabase } from './supabase'

// Clave pública VAPID (es pública: la privada está en Supabase Vault)
const VAPID_PUBLIC_KEY = 'BNYArJPf6yozjXgjzySGjSTjGQ5DNzloyoZUOT5zlNtb5wjPM3SUhuNTdnZMiP8Ce2yylvStv50g7A1mOk92maE'

export function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

export function pushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)))
}

export async function registerSW() {
  if (!('serviceWorker' in navigator)) return null
  try { return await navigator.serviceWorker.register('/sw.js') } catch (e) { console.error('SW', e); return null }
}

async function guardar(userId, sub) {
  const j = sub.toJSON()
  await supabase.from('push_subscriptions').upsert(
    { user_id: userId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth },
    { onConflict: 'endpoint' }
  )
}

// Estado actual: 'unsupported' | 'ios-install' | 'default' | 'denied' | 'on'
export async function pushState() {
  if (isIOS() && !isStandalone()) return 'ios-install'
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  if (Notification.permission !== 'granted') return 'default'
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  return sub ? 'on' : 'default'
}

// Si ya hay permiso, se asegura de que la suscripción de este móvil está guardada
export async function syncPush(userId) {
  if (!userId || !pushSupported() || Notification.permission !== 'granted') return
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) await guardar(userId, sub)
}

// Pide permiso y suscribe este dispositivo. Debe llamarse desde un toque del usuario.
export async function enablePush(userId) {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return perm
  const reg = (await navigator.serviceWorker.getRegistration()) || (await registerSW())
  await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    })
  }
  await guardar(userId, sub)
  return 'on'
}
