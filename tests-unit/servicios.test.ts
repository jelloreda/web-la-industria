import { describe, expect, it, vi } from 'vitest'
import { sedePorId } from '../api/_lib/sedes'
import { buscarServicio, limpiarNombre, serviciosVisibles } from '../api/_lib/servicios'
import { GET } from '../api/reservas/servicios'
import { fetchFalso } from './helpers/fetch-falso'
import { A_CORTE, A_KERATINA, A_LIMPIEZA, A_TINTE, PERSONAL_Y, SERVICIOS_Y, SVC_CORTE, SVC_SANMIL } from './helpers/datos'

const GUZMAN = sedePorId('guzman-el-bueno')!
const ARGUELLES = sedePorId('arguelles')!
const rutas = () => fetchFalso({
  'GET /locations/.+/services': () => SERVICIOS_Y,
  'GET /locations/.+/staff': () => PERSONAL_Y,
})
const clave = () => vi.stubEnv('YEASY_API_KEY', 'k')

describe('servicios', () => {
  it('limpia nombres sin entrada en el mapa', () => {
    expect(limpiarNombre('corte  niño+cejas(rápido)')).toBe('Corte niño + cejas (rápido)')
    expect(limpiarNombre('Corte Tijera y Barba desde ')).toBe('Corte Tijera y Barba')
  })

  it('ordena, limpia, detecta "desde" y oculta lo que solo hace un administrador', () => {
    expect(serviciosVisibles(GUZMAN, SERVICIOS_Y, PERSONAL_Y)).toEqual([
      { id: SVC_CORTE.id, nombre: 'Corte y degradado a máquina', precio: 16, desde: false, duracion: 30 },
      { id: '88a96e08-1721-413d-855d-e8349ffb4d6a', nombre: 'Corte a tijera y barba', precio: 27, desde: true, duracion: 60 },
      { id: '00000000-0000-4000-8000-000000000001', nombre: 'Corte niño + cejas (rápido)', precio: 10.5, desde: false, duracion: 20 },
    ])
  })

  it('Argüelles: solo «Servicios para chicos» y las limpiezas faciales', () => {
    const lista = [A_TINTE, A_CORTE, A_KERATINA, A_LIMPIEZA]
    expect(serviciosVisibles(ARGUELLES, lista, PERSONAL_Y).map(s => s.id)).toEqual([A_CORTE.id, A_LIMPIEZA.id])
  })

  it('buscarServicio rechaza ids desconocidos y servicios ocultos', async () => {
    clave(); rutas()
    await expect(buscarServicio(GUZMAN, SVC_CORTE.id)).resolves.toMatchObject({ servicio: { id: SVC_CORTE.id } })
    await expect(buscarServicio(GUZMAN, SVC_SANMIL.id)).rejects.toMatchObject({ codigo: 'DATOS_INVALIDOS', campos: ['servicio'] })
    await expect(buscarServicio(GUZMAN, 'nope')).rejects.toMatchObject({ status: 422 })
  })
})

describe('GET /api/reservas/servicios', () => {
  it('devuelve los servicios de la sede con caché pública', async () => {
    clave(); const llamadas = rutas()
    const r = await GET(new Request('http://x/api/reservas/servicios?sede=guzman-el-bueno'))
    expect(r.status).toBe(200)
    expect(r.headers.get('Cache-Control')).toBe('public, s-maxage=300, stale-while-revalidate=600')
    expect((await r.json()).servicios).toHaveLength(3)
    expect(llamadas.map(l => l.ruta).sort()).toEqual([`/locations/${GUZMAN.commerceUuid}/services`, `/locations/${GUZMAN.commerceUuid}/staff`])
  })

  it('sede desconocida → 422 sin llamar a Yeasy', async () => {
    const llamadas = fetchFalso({})
    const r = await GET(new Request('http://x/api/reservas/servicios?sede=madrid'))
    expect(r.status).toBe(422)
    expect(await r.json()).toEqual({ error: 'DATOS_INVALIDOS', campos: ['sede'] })
    expect(llamadas).toHaveLength(0)
  })

  it('Yeasy caído → 503', async () => {
    clave(); vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchFalso({ 'GET /locations/.+': () => new Response('', { status: 502 }) })
    const r = await GET(new Request('http://x/api/reservas/servicios?sede=arguelles'))
    expect(r.status).toBe(503)
  })
})
