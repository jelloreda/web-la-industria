import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { crearReserva, validarPeticion } from '../api/_lib/reservas'
import { POST } from '../api/reservas/index'
import { fetchFalso, type Manejador } from './helpers/fetch-falso'
import { ADMIN, AHORA, CARLOS, PERSONAL_Y, SERVICIOS_Y, SVC_CORTE, SVC_SANMIL, WUILL } from './helpers/datos'

const nombreDe = (id: string) => PERSONAL_Y.find(p => p.id === id)!.name.trim()

/** Yeasy de mentira: recuerda cada Idempotency-Key y no deja reservar dos veces al mismo barber. */
function rutas(extra: Record<string, Manejador> = {}, ocupados: string[] = []) {
  const porClave = new Map<string, unknown>()
  return fetchFalso({
    'GET /locations/.+/services': () => SERVICIOS_Y,
    'GET /locations/.+/staff': () => PERSONAL_Y,
    'POST /locations/.+/bookings': (_u, cuerpo, headers) => {
      const previa = porClave.get(headers['Idempotency-Key'])
      if (previa) return previa
      const { staffId } = cuerpo as { staffId: string }
      if (ocupados.includes(staffId)) return new Response('', { status: 409 })
      ocupados.push(staffId)
      const cita = { id: 'cita-1', status: 'booked', staffName: nombreDe(staffId) }
      porClave.set(headers['Idempotency-Key'], cita)
      return cita
    },
    ...extra,
  })
}
const altas = (l: ReturnType<typeof rutas>) => l.filter(x => x.metodo === 'POST')

const peticion = (cambios: Record<string, unknown> = {}) => ({
  sede: 'guzman-el-bueno', servicio: SVC_CORTE.id, fecha: '2026-10-01', hora: '17:30', barbero: 'any',
  nombre: 'luis PÉREZ', prefijo: '+34', telefono: '612 345 678', website: '', ...cambios,
})

beforeEach(() => {
  vi.stubEnv('YEASY_API_KEY', 'k')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'info').mockImplementation(() => {})
})

describe('validarPeticion', () => {
  it('normaliza nombre y teléfono', () => {
    const d = validarPeticion(peticion(), AHORA)
    expect(d).toMatchObject({ nombre: 'Luis Pérez', telefono: '+34612345678', fecha: '2026-10-01', hora: '17:30', barbero: 'any' })
  })

  it('el campo trampa relleno se ignora en silencio', () => {
    expect(validarPeticion(peticion({ website: 'http://spam' }), AHORA)).toBe('trampa')
  })

  it('reúne todos los campos inválidos', () => {
    expect(() => validarPeticion(peticion({ sede: 'x', fecha: '2026-10-09', hora: '5pm', nombre: 'Luis', telefono: '123', barbero: 'pepe' }), AHORA))
      .toThrow(expect.objectContaining({ codigo: 'DATOS_INVALIDOS', status: 422, campos: ['sede', 'fecha', 'hora', 'barbero', 'nombre', 'telefono'] }))
    expect(() => validarPeticion({ sede: 1 }, AHORA)).toThrow(expect.objectContaining({ status: 422 }))
  })
})

describe('crearReserva', () => {
  const datos = (cambios: Record<string, unknown> = {}) => validarPeticion(peticion(cambios), AHORA) as Exclude<ReturnType<typeof validarPeticion>, 'trampa'>

  it('barber concreto: envía el alta a la API oficial y devuelve la cita', async () => {
    const llamadas = rutas()
    const { cita } = await crearReserva(datos({ barbero: CARLOS }))
    expect(cita).toEqual({ sede: 'guzman-el-bueno', servicio: 'Corte y degradado a máquina', precio: 16, desde: false, fecha: '2026-10-01', hora: '17:30', duracion: 30, barbero: 'Carlos' })
    expect(altas(llamadas)).toHaveLength(1)
    expect(altas(llamadas)[0].cuerpo).toEqual({
      serviceId: SVC_CORTE.id, staffId: CARLOS, date: '2026-10-01', time: '17:30',
      customer: { name: 'Luis Pérez', phone: '+34612345678' }, note: 'Reserva desde la web',
    })
    expect(altas(llamadas)[0].headers['Idempotency-Key']).toMatch(/^[0-9a-f]{64}$/)
  })

  it('la hora de un dígito se manda como HH:MM', async () => {
    const llamadas = rutas()
    await crearReserva(datos({ hora: '9:30' }))
    expect(altas(llamadas)[0].cuerpo).toMatchObject({ time: '09:30' })
  })

  it('"cualquiera" nunca pide al administrador y prueba con otro si el primero está ocupado', async () => {
    for (const ocupado of [WUILL, CARLOS]) {
      const llamadas = rutas({}, [ocupado])
      const { cita } = await crearReserva(datos())
      expect(cita.barbero).toBe(ocupado === WUILL ? 'Carlos' : 'Wuilliams')
      expect(altas(llamadas).map(l => (l.cuerpo as { staffId: string }).staffId)).not.toContain(ADMIN)
    }
  })

  it('todos ocupados → HUECO_OCUPADO', async () => {
    rutas({}, [WUILL, CARLOS])
    await expect(crearReserva(datos())).rejects.toMatchObject({ codigo: 'HUECO_OCUPADO', status: 409 })
  })

  it('reintento de una reserva ya creada: devuelve la misma cita', async () => {
    rutas()
    const primera = await crearReserva(datos())
    await expect(crearReserva(datos())).resolves.toEqual(primera)
  })

  it('si la clave devuelve una cita cancelada, pide otra con clave nueva', async () => {
    const claves: string[] = []
    rutas({ 'POST /locations/.+/bookings': (_u, _c, h) => {
      claves.push(h['Idempotency-Key'])
      return { id: 'x', status: claves.length === 1 ? 'cancelled' : 'booked', staffName: 'Carlos' }
    } })
    await crearReserva(datos({ barbero: CARLOS }))
    expect(claves).toHaveLength(2)
    expect(claves[1]).not.toBe(claves[0])
  })

  it('un fallo que no es 409 no prueba con otro barber', async () => {
    const llamadas = rutas({ 'POST /locations/.+/bookings': () => new Response('', { status: 500 }) })
    await expect(crearReserva(datos())).rejects.toMatchObject({ codigo: 'AGENDA_NO_DISPONIBLE', status: 503 })
    expect(altas(llamadas)).toHaveLength(1)
  })

  it('no deja reservar un servicio oculto ni con el administrador', async () => {
    const llamadas = rutas()
    await expect(crearReserva(datos({ servicio: SVC_SANMIL.id }))).rejects.toMatchObject({ campos: ['servicio'] })
    await expect(crearReserva(datos({ barbero: ADMIN }))).rejects.toMatchObject({ codigo: 'HUECO_OCUPADO' })
    expect(altas(llamadas)).toHaveLength(0)
  })
})

describe('POST /api/reservas', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(AHORA) })
  afterEach(() => { vi.useRealTimers() })

  const req = (body: unknown) => new Request('http://x/api/reservas', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })

  it('201 con la cita', async () => {
    rutas()
    const r = await POST(req(peticion()))
    expect(r.status).toBe(201)
    expect((await r.json()).cita.hora).toBe('17:30')
  })

  it('notifies the booking once it exists, and a failing notice does not break it', async () => {
    vi.stubEnv('BOOKING_NOTIFY_URL', 'https://example.test/hook')
    vi.stubEnv('BOOKING_NOTIFY_SECRET', 's')
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const calls = rutas({ 'POST /hook': () => new Response('', { status: 500 }) })
    const r = await POST(req(peticion({ barbero: CARLOS })))
    expect(r.status).toBe(201)
    expect(calls.find(c => c.ruta === '/hook')?.cuerpo).toEqual({
      bookingId: 'cita-1', location: 'guzman-el-bueno', date: '2026-10-01', time: '17:30',
      barber: 'Carlos', name: 'Luis Pérez', phone: '+34612345678',
    })
  })

  it('sends no notice when the booking fails', async () => {
    vi.stubEnv('BOOKING_NOTIFY_URL', 'https://example.test/hook')
    vi.stubEnv('BOOKING_NOTIFY_SECRET', 's')
    const calls = rutas({}, [WUILL, CARLOS])
    await POST(req(peticion()))
    expect(calls.some(c => c.ruta === '/hook')).toBe(false)
  })

  it('campo trampa relleno → 201 sin llamar a Yeasy', async () => {
    const llamadas = fetchFalso({})
    const r = await POST(req(peticion({ website: 'http://spam' })))
    expect(r.status).toBe(201)
    expect(llamadas).toHaveLength(0)
  })

  it('JSON roto → 422', async () => {
    const r = await POST(req('{no json'))
    expect(r.status).toBe(422)
  })

  it('409 HUECO_OCUPADO se propaga', async () => {
    rutas({}, [WUILL, CARLOS])
    const r = await POST(req(peticion()))
    expect(r.status).toBe(409)
    expect(await r.json()).toEqual({ error: 'HUECO_OCUPADO' })
  })

  it('el log no incluye el teléfono completo ni el nombre', async () => {
    rutas()
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    await POST(req(peticion()))
    const texto = info.mock.calls.flat().join(' ')
    expect(texto).not.toContain('612345678')
    expect(texto).not.toContain('Luis')
  })
})
