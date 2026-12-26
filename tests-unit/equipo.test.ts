import { describe, expect, it, vi } from 'vitest'
import { sedePorId } from '../api/_lib/sedes'
import { GET } from '../api/reservas/equipo'
import { CARLOS, PERSONAL_Y, WUILL } from './helpers/datos'
import { fetchFalso } from './helpers/fetch-falso'

const GUZMAN = sedePorId('guzman-el-bueno')!
const pedir = (sede: string) => GET(new Request(`http://x/api/reservas/equipo?sede=${sede}`))
const clave = () => vi.stubEnv('YEASY_API_KEY', 'k')

describe('GET /api/reservas/equipo', () => {
  it('devuelve el equipo sin administradores, con la foto recortada y caché pública', async () => {
    clave()
    const llamadas = fetchFalso({ 'GET /locations/.+/staff': () => PERSONAL_Y })
    const r = await pedir('guzman-el-bueno')
    expect(r.status).toBe(200)
    expect(r.headers.get('Cache-Control')).toBe('public, s-maxage=300, stale-while-revalidate=600')
    expect(await r.json()).toEqual({
      equipo: [
        { id: WUILL, nombre: 'Wuilliams', foto: 'https://res.cloudinary.com/df0dan3od/image/upload/c_fill,g_face,w_480,h_480,q_80/v1/employees/w.jpg' },
        { id: CARLOS, nombre: 'Carlos', foto: null },
      ],
    })
    expect(llamadas.map(l => l.ruta)).toEqual([`/locations/${GUZMAN.commerceUuid}/staff`])
  })

  it('Argüelles enseña a Sanmil aunque sea administrador, pero a ningún otro', async () => {
    clave()
    const otro = { id: 'x', name: 'Jefa', position: 'Administrador', imageUrl: null, serviceIds: [] }
    fetchFalso({ 'GET /locations/.+/staff': () => [...PERSONAL_Y, otro] })
    const { equipo } = await (await pedir('arguelles')).json()
    expect(equipo.map((p: { nombre: string }) => p.nombre)).toEqual(['Wuilliams', 'Carlos', 'Sanmil'])
  })

  it('sede desconocida → 422 sin llamar a Yeasy', async () => {
    const llamadas = fetchFalso({})
    const r = await pedir('madrid')
    expect(r.status).toBe(422)
    expect(llamadas).toHaveLength(0)
  })

  it('Yeasy caído → 503', async () => {
    clave(); vi.spyOn(console, 'error').mockImplementation(() => {})
    fetchFalso({ 'GET /locations/.+': () => new Response('', { status: 502 }) })
    expect((await pedir('arguelles')).status).toBe(503)
  })
})
