import { vi } from 'vitest'

export type Manejador = (url: URL, cuerpo: unknown, headers: Record<string, string>) => unknown
export interface Llamada { metodo: string; ruta: string; cuerpo: unknown; headers: Record<string, string> }

/**
 * Sustituye fetch. Las claves son regex sobre "MÉTODO /ruta" (sin el prefijo /ext/v1),
 * p. ej. 'GET /locations/.+/services'. Si el manejador devuelve un Response se usa tal cual.
 */
export function fetchFalso(rutas: Record<string, Manejador>): Llamada[] {
  const llamadas: Llamada[] = []
  vi.stubGlobal('fetch', vi.fn(async (entrada: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(entrada))
    const metodo = init.method ?? 'GET'
    const ruta = url.pathname.replace(/^\/ext\/v1/, '')
    const headers = init.headers as Record<string, string>
    const cuerpo = init.body ? JSON.parse(String(init.body)) : undefined
    llamadas.push({ metodo, ruta, cuerpo, headers })
    const manejador = Object.entries(rutas).find(([patron]) => new RegExp(`^${patron}$`).test(`${metodo} ${ruta}`))?.[1]
    if (!manejador) return new Response('no encontrado', { status: 404 })
    const r = manejador(url, cuerpo, headers)
    return r instanceof Response ? r : new Response(JSON.stringify(r), { status: 200 })
  }))
  return llamadas
}
