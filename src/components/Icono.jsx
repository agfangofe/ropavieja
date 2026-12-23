import {
  Star, Euro, MapPin, Camera, MessageCircle, CalendarPlus, CalendarDays, Pencil, Trash2, Lock, Bell, BellOff,
  Dices, Users, Clock, Download, Search, LocateFixed, GlassWater, Martini, ChartColumn, Scale, Wrench, Inbox, Flame,
  Heart, Trophy, Crown, Hand, X, ImagePlus, WifiOff, Settings, LogOut, Ellipsis, Send, Bookmark,
} from 'lucide-react'

// Todos los iconos de la interfaz, con el mismo trazo. Los emojis se dejan para el tono (reacciones, logros).
const ICONOS = {
  estrella: Star, euro: Euro, pin: MapPin, camara: Camera, chat: MessageCircle, quedada: CalendarPlus,
  calendario: CalendarDays, lapiz: Pencil, papelera: Trash2, candado: Lock, campana: Bell, campanaOff: BellOff,
  dados: Dices, amigos: Users, reloj: Clock, instalar: Download, buscar: Search, ubicacion: LocateFixed,
  cerveza: GlassWater, vermut: Martini, estadisticas: ChartColumn, debate: Scale, ayuda: Wrench, vacio: Inbox,
  fuego: Flame, corazon: Heart, trofeo: Trophy, corona: Crown, saludo: Hand, cerrar: X, foto: ImagePlus, sinRed: WifiOff,
  ajustes: Settings, salir: LogOut, mas: Ellipsis, enviar: Send, marcador: Bookmark,
}

// Sin tamaño, crece con la letra. «solo»: icono sin texto al lado (sin hueco).
export default function Icono({ n, size = '1.15em', solo = false, ...resto }) {
  const C = ICONOS[n]
  if (!C) return null
  return <C aria-hidden="true" size={size} strokeWidth={2} className={solo ? 'ico solo' : 'ico'} {...resto} />
}
