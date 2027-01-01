import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notifyBookingConfirmed, type BookingNotice } from '../api/_lib/notify'

const booking: BookingNotice = {
  bookingId: 'booking-1', location: 'arguelles', date: '2026-10-01', time: '17:30',
  barber: 'Luz', name: 'Luis Pérez', phone: '+34612345678',
}
const stub = (impl: () => Promise<Response>) => {
  const f = vi.fn((_url: string, _init: RequestInit) => impl())
  vi.stubGlobal('fetch', f)
  return f
}
let warn: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  vi.stubEnv('BOOKING_NOTIFY_URL', 'https://example.test/hook')
  vi.stubEnv('BOOKING_NOTIFY_SECRET', 's3cret')
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('notifyBookingConfirmed', () => {
  it('posts only the booking fields, with the secret in a header', async () => {
    const f = stub(async () => new Response('', { status: 201 }))
    await notifyBookingConfirmed(booking)
    expect(f).toHaveBeenCalledOnce()
    const [url, init] = f.mock.calls[0]
    expect(url).toBe('https://example.test/hook')
    expect(init.headers).toMatchObject({ 'X-Webhook-Secret': 's3cret' })
    expect(init.redirect).toBe('error')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(JSON.parse(String(init.body))).toEqual(booking)
    expect(warn).not.toHaveBeenCalled()
  })

  it('does nothing when it is not configured', async () => {
    vi.stubEnv('BOOKING_NOTIFY_URL', '')
    const f = stub(async () => new Response(''))
    await notifyBookingConfirmed(booking)
    expect(f).not.toHaveBeenCalled()
  })

  it.each([
    ['an error status', async () => new Response('', { status: 500 })],
    ['a network failure', async () => { throw new Error('Luis Pérez +34612345678') }],
  ])('never throws and logs no personal data on %s', async (_label, impl) => {
    stub(impl)
    await expect(notifyBookingConfirmed(booking)).resolves.toBeUndefined()
    const log = warn.mock.calls.flat().join(' ')
    expect(log).toContain('booking-1')
    expect(log).not.toContain('612345678')
    expect(log).not.toContain('Luis')
  })
})
