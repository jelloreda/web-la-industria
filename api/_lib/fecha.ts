const TZ = 'Europe/Madrid'
export const DIAS_RESERVABLES = 7

export function fechaMadrid(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

export function sumarDias(fecha: string, n: number): string {
  const [y, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export function rangoReservable(ahora: Date): string[] {
  const hoy = fechaMadrid(ahora)
  return Array.from({ length: DIAS_RESERVABLES }, (_, i) => sumarDias(hoy, i))
}

export function esFechaReservable(fecha: string, ahora: Date): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && rangoReservable(ahora).includes(fecha)
}
