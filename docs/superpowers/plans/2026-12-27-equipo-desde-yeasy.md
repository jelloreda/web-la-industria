# El equipo desde Yeasy — plan

> Ejecución: en la misma sesión (el usuario pidió montarlo directamente).

**Spec:** `docs/superpowers/specs/2026-12-27-equipo-desde-yeasy-design.md`

**Foco de revisión:** lista vacía → nombres de `brand.ts`; foto que no carga → inicial; una sede falla y la otra no; dos barberos con el mismo nombre (clave por id); nombre largo en móvil.

### Tarea 1: `GET /api/reservas/equipo`
- Crear `api/reservas/equipo.ts`; tipo `RespuestaEquipo { equipo: BarberoPublico[] }` en `api/_lib/tipos.ts`.
- `fotoCloudinary(url, lado = 200)` en `api/_lib/huecos.ts`; el equipo usa 480.
- Tests en `tests-unit/equipo.test.ts`: sin administradores, foto recortada, caché pública, 422 sin sede, 503 con Yeasy caído.

### Tarea 2: sección «El equipo»
- `api.equipo(sede)` en `app/src/lib/booking-api.ts`; `Team.tsx` pinta la respuesta y cae a `l.barbers`.
- E2E en `tests/equipo.spec.ts`: foto y nombre de la API; lista fija si falla o llega vacía; inicial si la foto no carga.
- Actualizar la tabla de la API en `CLAUDE.md`.
