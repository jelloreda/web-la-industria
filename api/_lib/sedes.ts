import type { SedeId } from './tipos'

export interface SedeYeasy {
  id: SedeId
  commerceUuid: string
  /** Si existe, la web solo muestra los servicios de esta categoría de Yeasy y los de `extras`. */
  soloCategoria?: string
  extras?: string[]
  /** Administradores (por nombre de pila) que sí salen en «El equipo». No afecta a las reservas. */
  adminsVisibles?: string[]
}

const SEDES: Record<SedeId, SedeYeasy> = {
  'guzman-el-bueno': { id: 'guzman-el-bueno', commerceUuid: '6f554a4a-15ea-4752-9ea5-985791a6c972' },
  arguelles: {
    id: 'arguelles',
    commerceUuid: 'c14b04a8-a151-41e4-b042-0f8c5c678b42',
    adminsVisibles: ['Sanmil'],
    soloCategoria: 'Servicios para chicos',
    extras: [
      'faad9982-d736-4188-8d45-257cf950063b', // Limpieza facial + corte
      '705310ac-5e2d-483e-97bb-175a11d90cc4', // Limpieza facial + corte y barba
    ],
  },
}

export function sedePorId(id: string | null): SedeYeasy | null {
  return id && Object.prototype.hasOwnProperty.call(SEDES, id) ? SEDES[id as SedeId] : null
}
