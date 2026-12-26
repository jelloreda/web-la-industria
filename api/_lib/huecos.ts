import { esPersonalReservable } from './servicios'
import type { BarberoPublico, Franja, HuecoPublico, RespuestaHuecos } from './tipos'
import { yeasy, type YDisponibilidad, type YPersona } from './yeasy'

export function fotoCloudinary(url?: string | null, lado = 200): string | null {
  if (!url) return null
  return url.includes('/image/upload/')
    ? url.replace('/image/upload/', `/image/upload/c_fill,g_face,w_${lado},h_${lado},q_80/`)
    : url
}

const franjaDe = (hora: string): Franja => {
  const h = Number(hora.split(':')[0])
  return h < 15 ? 'manana' : h < 21 ? 'tarde' : 'noche'
}

export function aHuecosPublicos(fecha: string, disp: YDisponibilidad, personal: YPersona[]): RespuestaHuecos {
  const reservables = personal.filter(esPersonalReservable)
  const ids = new Set(reservables.map(p => p.id))
  const huecos: HuecoPublico[] = (disp.slots ?? [])
    .map(s => ({ hora: s.time, franja: franjaDe(s.time), barberos: s.staffIds.filter(id => ids.has(id)) }))
    .filter(h => h.barberos.length > 0)
    .sort((a, b) => a.hora.localeCompare(b.hora))
  const conHueco = new Set(huecos.flatMap(h => h.barberos))
  const barberos: BarberoPublico[] = reservables
    .filter(p => conHueco.has(p.id))
    .map(p => ({ id: p.id, nombre: p.name.trim(), foto: fotoCloudinary(p.imageUrl) }))

  return { fecha, barberos, huecos }
}

export function disponibilidad(commerceUuid: string, servicioId: string, fecha: string): Promise<YDisponibilidad> {
  return yeasy<YDisponibilidad>(`/locations/${commerceUuid}/availability`, { query: { serviceId: servicioId, date: fecha } })
}
