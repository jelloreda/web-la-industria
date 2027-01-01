import { createHash } from 'node:crypto'
import { z } from 'zod'
import { ErrorReserva } from './errores'
import { esFechaReservable } from './fecha'
import { nombreValido, normalizarNombre } from './nombres'
import { sedePorId, type SedeYeasy } from './sedes'
import { buscarServicio, esPersonalReservable } from './servicios'
import { aE164 } from './telefono'
import type { CitaConfirmada } from './tipos'
import { yeasy, type YCita, type YPersona } from './yeasy'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface DatosReserva {
  sede: SedeYeasy
  servicioId: string
  fecha: string
  hora: string
  barbero: string
  nombre: string
  telefono: string
}

const Esquema = z.object({
  sede: z.string(), servicio: z.string(), fecha: z.string(), hora: z.string(), barbero: z.string(),
  nombre: z.string(), prefijo: z.string(), telefono: z.string(), website: z.string().optional(),
})

export function validarPeticion(body: unknown, ahora: Date): DatosReserva | 'trampa' {
  const r = Esquema.safeParse(body)
  if (!r.success) {
    throw new ErrorReserva('DATOS_INVALIDOS', 422, [...new Set(r.error.issues.map(i => String(i.path[0] ?? 'body')))])
  }
  const p = r.data
  if (p.website) return 'trampa'

  const sede = sedePorId(p.sede)
  const nombre = normalizarNombre(p.nombre)
  const telefono = aE164(p.prefijo, p.telefono)
  const campos: string[] = []
  if (!sede) campos.push('sede')
  if (!UUID.test(p.servicio)) campos.push('servicio')
  if (!esFechaReservable(p.fecha, ahora)) campos.push('fecha')
  if (!/^\d{1,2}:\d{2}$/.test(p.hora)) campos.push('hora')
  if (p.barbero !== 'any' && !UUID.test(p.barbero)) campos.push('barbero')
  if (!nombreValido(nombre)) campos.push('nombre')
  if (!telefono) campos.push('telefono')
  if (campos.length || !sede || !telefono) throw new ErrorReserva('DATOS_INVALIDOS', 422, campos)

  return { sede, servicioId: p.servicio, fecha: p.fecha, hora: p.hora, barbero: p.barbero, nombre, telefono }
}

const hash = (partes: string[]) => createHash('sha256').update(JSON.stringify(partes)).digest('hex')

/**
 * Barberos a los que pedir la cita, en un orden fijo para cada petición (reintentar da el mismo alta)
 * pero repartido entre clientes. Nunca se omite staffId: Yeasy podría asignar a un administrador.
 */
function candidatos(d: DatosReserva, personal: YPersona[]): YPersona[] {
  const semilla = [d.sede.commerceUuid, d.servicioId, d.fecha, d.hora, d.telefono]
  return personal
    .filter(p => esPersonalReservable(p) && p.serviceIds.includes(d.servicioId) && (d.barbero === 'any' || p.id === d.barbero))
    .map(p => ({ p, orden: hash([...semilla, p.id]) }))
    .sort((a, b) => a.orden.localeCompare(b.orden))
    .map(x => x.p)
}

/** Alta en Yeasy, que crea o reconoce al cliente por su móvil y le envía la confirmación. */
async function altaCita(d: DatosReserva, staffId: string): Promise<YCita> {
  const body = {
    serviceId: d.servicioId, staffId, date: d.fecha, time: d.hora.padStart(5, '0'),
    customer: { name: d.nombre, phone: d.telefono }, note: 'Reserva desde la web',
  }
  const enviar = (clave: string) => yeasy<YCita>(`/locations/${d.sede.commerceUuid}/bookings`, {
    method: 'POST', body, headers: { 'Idempotency-Key': clave },
  })
  const clave = hash([d.sede.commerceUuid, JSON.stringify(body)])
  const cita = await enviar(clave)
  // La misma clave devuelve la cita original aunque se haya cancelado después.
  return cita.status === 'cancelled' ? enviar(hash([clave, cita.id])) : cita
}

export async function crearReserva(d: DatosReserva): Promise<{ id: string; cita: CitaConfirmada }> {
  const { servicio, personal } = await buscarServicio(d.sede, d.servicioId)

  for (const barber of candidatos(d, personal)) {
    try {
      const cita = await altaCita(d, barber.id)
      return { id: cita.id, cita: {
        sede: d.sede.id, servicio: servicio.nombre, precio: servicio.precio, desde: servicio.desde,
        fecha: d.fecha, hora: d.hora, duracion: servicio.duracion, barbero: (cita.staffName ?? barber.name).trim(),
      } }
    } catch (e) {
      if (!(e instanceof ErrorReserva && e.codigo === 'HUECO_OCUPADO')) throw e
    }
  }
  throw new ErrorReserva('HUECO_OCUPADO', 409)
}
