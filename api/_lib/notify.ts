import type { SedeId } from './tipos'

/** What a confirmed booking needs for the customer to be told about it. */
export interface BookingNotice {
  bookingId: string
  location: SedeId
  date: string
  time: string
  barber: string
  name: string
  phone: string
}

const TIMEOUT_MS = 3_000

/**
 * The only place that knows how the confirmation is delivered: swap this body to change provider.
 * Never throws and logs no personal data: the booking already exists and must not be affected.
 */
export async function notifyBookingConfirmed(booking: BookingNotice): Promise<void> {
  const url = process.env.BOOKING_NOTIFY_URL
  const secret = process.env.BOOKING_NOTIFY_SECRET
  if (!url || !secret) return

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': secret },
      body: JSON.stringify(booking),
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) console.warn('[notify] failed', booking.bookingId, res.status)
  } catch {
    console.warn('[notify] failed', booking.bookingId, 'no response')
  }
}
