import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aHuecosPublicos, fotoCloudinary } from '../api/_lib/huecos'
import { GET } from '../api/reservas/huecos'
import { fetchFalso } from './helpers/fetch-falso'
import { AHORA, CARLOS, DISPONIBILIDAD_Y, PERSONAL_Y, SERVICIOS_Y, SVC_CORTE, SVC_SANMIL, WUILL } from './helpers/datos'

describe('aHuecosPublicos', () => {
  it('quita al administrador y las horas que solo tenía él, y reparte por franjas', () => {
    expect(aHuecosPublicos('2026-10-01', DISPONIBILIDAD_Y, PERSONAL_Y)).toEqual({
      fecha: '2026-10-01',
      barberos: [
        { id: WUILL, nombre: 'Wuilliams', foto: 'https://res.cloudinary.com/df0dan3od/image/upload/c_fill,g_face,w_200,h_200,q_80/v1/employees/w.jpg' },
        { id: CARLOS, nombre: 'Carlos', foto: null },
      ],
      huecos: [
        { hora: '10:00', franja: 'manana', barberos: [CARLOS] },
        { hora: '17:30', franja: 'tarde', barberos: [WUILL, CARLOS] },
        { hora: '21:00', franja: 'noche', barberos: [WUILL] },
      ],
    })
  })

  it('sin huecos no aparece ningún barber', () => {
    expect(aHuecosPublicos('2026-10-01', { slots: [] }, PERSONAL_Y)).toEqual({ fecha: '2026-10-01', barberos: [], huecos: [] })
  })

  it('las fotos solo se transforman si son de Cloudinary', () => {
    expect(fotoCloudinary('')).toBeNull()
    expect(fotoCloudinary('https://otro.com/a.jpg')).toBe('https://otro.com/a.jpg')
  })
})

describe('GET /api/reservas/huecos', () => {
  beforeEach(() => { vi.stubEnv('YEASY_API_KEY', 'k'); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA) })
  afterEach(() => { vi.useRealTimers() })

  const url = (q: string) => new Request(`http://x/api/reservas/huecos?${q}`)
  const rutas = () => fetchFalso({
    'GET /locations/.+/services': () => SERVICIOS_Y,
    'GET /locations/.+/staff': () => PERSONAL_Y,
    'GET /locations/.+/availability': u => ({ ...DISPONIBILIDAD_Y, pedido: u.search }),
  })

  it('pide la disponibilidad del servicio y la fecha', async () => {
    const llamadas = rutas()
    const fetchEspia = vi.mocked(fetch)
    const r = await GET(url(`sede=guzman-el-bueno&servicio=${SVC_CORTE.id}&fecha=2026-10-01`))
    expect(r.status).toBe(200)
    expect(r.headers.get('Cache-Control')).toBe('public, s-maxage=5')
    expect((await r.json()).huecos).toHaveLength(3)
    expect(llamadas.some(l => l.ruta.endsWith('/availability'))).toBe(true)
    const pedida = fetchEspia.mock.calls.map(c => String(c[0])).find(u => u.includes('/availability'))!
    expect(pedida).toContain(`serviceId=${SVC_CORTE.id}&date=2026-10-01`)
  })

  it('fecha fuera del rango de 7 días → 422', async () => {
    const llamadas = fetchFalso({})
    const r = await GET(url(`sede=guzman-el-bueno&servicio=${SVC_CORTE.id}&fecha=2026-10-08`))
    expect(await r.json()).toEqual({ error: 'DATOS_INVALIDOS', campos: ['fecha'] })
    expect(llamadas).toHaveLength(0)
  })

  it('un servicio oculto no se puede consultar → 422 servicio', async () => {
    rutas()
    const r = await GET(url(`sede=guzman-el-bueno&servicio=${SVC_SANMIL.id}&fecha=2026-10-01`))
    expect(await r.json()).toEqual({ error: 'DATOS_INVALIDOS', campos: ['servicio'] })
  })
})
