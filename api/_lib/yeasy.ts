import { ErrorReserva } from './errores'

// API oficial de Yeasy (spec en /ext/v1/openapi.json). La clave YEASY_API_KEY solo necesita
// catalog:read, availability:read y bookings:write.
const BASE = 'https://api.yeasy.io/ext/v1'
const TIMEOUT_MS = 10_000

export interface YServicio {
  id: string; name: string; durationMinutes: number; price: { amountCents: number }
  variablePrice?: boolean; category?: string | null; order: number
}
export interface YPersona { id: string; name: string; position?: string | null; imageUrl?: string | null; serviceIds: string[] }
export interface YDisponibilidad { slots: Array<{ time: string; staffIds: string[] }> }
export interface YCita { id: string; status?: string; staffName?: string | null }

interface Opciones {
  method?: 'GET' | 'POST'
  body?: unknown
  query?: Record<string, string>
  headers?: Record<string, string>
}

export async function yeasy<T>(ruta: string, { method = 'GET', body, query, headers }: Opciones = {}): Promise<T> {
  const clave = process.env.YEASY_API_KEY
  if (!clave) {
    console.error('[yeasy] falta YEASY_API_KEY')
    throw new ErrorReserva('AGENDA_NO_DISPONIBLE', 503)
  }
  const url = `${BASE}${ruta}${query ? `?${new URLSearchParams(query)}` : ''}`

  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers: { 'X-Api-Key': clave, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    console.error('[yeasy] sin respuesta', method, ruta)
    throw new ErrorReserva('AGENDA_NO_DISPONIBLE', 503)
  }
  if (res.status === 409) throw new ErrorReserva('HUECO_OCUPADO', 409)
  if (!res.ok) {
    console.error('[yeasy] respuesta', res.status, method, ruta)
    throw new ErrorReserva('AGENDA_NO_DISPONIBLE', 503)
  }
  try {
    return (await res.json()) as T
  } catch {
    console.error('[yeasy] cuerpo no JSON', method, ruta)
    throw new ErrorReserva('AGENDA_NO_DISPONIBLE', 503)
  }
}
