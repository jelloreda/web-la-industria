import { errorJson, json, manejarError } from '../_lib/http'
import { fotoCloudinary } from '../_lib/huecos'
import { sedePorId } from '../_lib/sedes'
import { esPersonalReservable } from '../_lib/servicios'
import { yeasy, type YPersona } from '../_lib/yeasy'

export async function GET(request: Request): Promise<Response> {
  const sede = sedePorId(new URL(request.url).searchParams.get('sede'))
  if (!sede) return errorJson('DATOS_INVALIDOS', 422, ['sede'])
  try {
    const personal = await yeasy<YPersona[]>(`/locations/${sede.commerceUuid}/staff`)
    const equipo = personal
      .filter(p => esPersonalReservable(p) || sede.adminsVisibles?.includes(p.name.trim().split(' ')[0]))
      .map(p => ({ id: p.id, nombre: p.name.trim(), foto: fotoCloudinary(p.imageUrl, 480) }))
    return json({ equipo }, 200, 'public, s-maxage=300, stale-while-revalidate=600')
  } catch (e) {
    return manejarError(e)
  }
}
