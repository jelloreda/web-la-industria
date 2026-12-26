import type { YDisponibilidad, YPersona, YServicio } from '../../api/_lib/yeasy'

export const COMMERCE_G = '6f554a4a-15ea-4752-9ea5-985791a6c972'
export const COMMERCE_A = 'c14b04a8-a151-41e4-b042-0f8c5c678b42'
/** Jueves 1 oct 2026, 09:00 en Madrid */
export const AHORA = new Date('2026-10-01T07:00:00Z')

const svc = (id: string, name: string, amountCents: number, durationMinutes: number, order: number, category: string | null = null): YServicio =>
  ({ id, name, durationMinutes, price: { amountCents }, variablePrice: false, category, order })

export const SVC_CORTE = svc('5029b0af-bd81-424d-bb85-8043fae859ea', 'Corte y Degradado a Maquina', 1600, 30, 0)
export const SVC_TIJERA = svc('88a96e08-1721-413d-855d-e8349ffb4d6a', 'Corte Tijera y Barba desde ', 2700, 60, 4)
export const SVC_NUEVO = svc('00000000-0000-4000-8000-000000000001', 'corte  niño+cejas(rápido)', 1050, 20, 5)
/** Solo lo hace el administrador */
export const SVC_SANMIL = svc('00000000-0000-4000-8000-000000000002', 'Corte con Sanmil', 1800, 40, 6)
/** Desordenados a propósito */
export const SERVICIOS_Y: YServicio[] = [SVC_SANMIL, SVC_TIJERA, SVC_CORTE, SVC_NUEVO]

export const A_CORTE = svc('5a3b79f1-a977-44a6-b2ad-a491ed56d405', 'Corte y Degradado a Maquina', 1600, 30, 4, 'Servicios para chicos')
export const A_LIMPIEZA = svc('faad9982-d736-4188-8d45-257cf950063b', 'Limpieza Facial + Corte de pelo', 3000, 60, 17, 'Otros Servicios Extra Chicos')
export const A_TINTE = svc('00000000-0000-4000-8000-000000000003', 'Tinte', 2500, 40, 33, 'Servicio Para Chicas')
export const A_KERATINA = svc('00000000-0000-4000-8000-000000000004', 'Keratina chicos', 6500, 120, 31, 'Otros Servicios Extra Chicos')

export const CARLOS = '62db04ed-4eea-4b2e-8aff-f1e85a0e7cff'
export const WUILL = 'b08264da-ff25-43b1-83bf-c66b8c9670c0'
export const ADMIN = '5edbd80e-37e9-41ae-8c93-abab62be1d18'

const TODOS = [SVC_CORTE.id, SVC_TIJERA.id, SVC_NUEVO.id, A_CORTE.id, A_LIMPIEZA.id, A_TINTE.id, A_KERATINA.id]
export const PERSONAL_Y: YPersona[] = [
  { id: WUILL, name: 'Wuilliams', position: 'Barbero', imageUrl: 'https://res.cloudinary.com/df0dan3od/image/upload/v1/employees/w.jpg', serviceIds: TODOS },
  { id: CARLOS, name: 'Carlos ', position: null, imageUrl: null, serviceIds: TODOS },
  { id: ADMIN, name: 'Sanmil', position: 'Administrador ', imageUrl: null, serviceIds: [...TODOS, SVC_SANMIL.id] },
]

/** Disponibilidad del jueves 1 oct 2026 */
export const DISPONIBILIDAD_Y: YDisponibilidad = {
  slots: [
    { time: '10:00', staffIds: [CARLOS, ADMIN] },
    { time: '11:00', staffIds: [ADMIN] },
    { time: '17:30', staffIds: [WUILL, CARLOS] },
    { time: '21:00', staffIds: [WUILL] },
  ],
}
