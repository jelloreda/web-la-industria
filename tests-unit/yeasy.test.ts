import { beforeEach, describe, expect, it, vi } from 'vitest'
import { yeasy } from '../api/_lib/yeasy'
import { sedePorId } from '../api/_lib/sedes'
import { fetchFalso } from './helpers/fetch-falso'

describe('yeasy', () => {
  beforeEach(() => {
    vi.stubEnv('YEASY_API_KEY', 'clave-de-prueba')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('manda la clave en X-Api-Key, la query y el body', async () => {
    const llamadas = fetchFalso({ 'POST /x': (url, cuerpo) => ({ q: url.searchParams.get('a'), cuerpo }) })
    await expect(yeasy('/x', { method: 'POST', body: { n: 1 }, query: { a: 'b' } })).resolves.toEqual({ q: 'b', cuerpo: { n: 1 } })
    expect(llamadas[0].headers['X-Api-Key']).toBe('clave-de-prueba')
  })

  it('409 → HUECO_OCUPADO; otros errores, red o cuerpo ilegible → AGENDA_NO_DISPONIBLE', async () => {
    fetchFalso({
      'GET /ocupado': () => new Response('', { status: 409 }),
      'GET /sin-permiso': () => new Response('', { status: 401 }),
      'GET /roto': () => new Response('<html>', { status: 200 }),
    })
    await expect(yeasy('/ocupado')).rejects.toMatchObject({ codigo: 'HUECO_OCUPADO', status: 409 })
    await expect(yeasy('/sin-permiso')).rejects.toMatchObject({ codigo: 'AGENDA_NO_DISPONIBLE', status: 503 })
    await expect(yeasy('/roto')).rejects.toMatchObject({ codigo: 'AGENDA_NO_DISPONIBLE', status: 503 })
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network') }))
    await expect(yeasy('/x')).rejects.toMatchObject({ codigo: 'AGENDA_NO_DISPONIBLE' })
  })

  it('sin clave no sale ninguna petición', async () => {
    vi.stubEnv('YEASY_API_KEY', '')
    const llamadas = fetchFalso({})
    await expect(yeasy('/x')).rejects.toMatchObject({ codigo: 'AGENDA_NO_DISPONIBLE' })
    expect(llamadas).toHaveLength(0)
  })
})

describe('sedes', () => {
  it('resuelve solo las dos sedes conocidas', () => {
    expect(sedePorId('arguelles')?.commerceUuid).toBe('c14b04a8-a151-41e4-b042-0f8c5c678b42')
    expect(sedePorId('guzman-el-bueno')?.commerceUuid).toBe('6f554a4a-15ea-4752-9ea5-985791a6c972')
    expect(sedePorId('otra')).toBeNull()
    expect(sedePorId(null)).toBeNull()
    expect(sedePorId('toString')).toBeNull()
  })
})
