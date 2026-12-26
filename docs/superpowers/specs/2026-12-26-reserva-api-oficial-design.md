# Reserva web sobre la API oficial de Yeasy

Fecha: 2026-12-26 · Estado: aprobado en la conversación

## Intención

`/api/reservas/*` responde 503: la web no puede reservar. Se sustituye la API interna de Yeasy (con proxy de huella
TLS y token de administrador) por la API oficial `https://api.yeasy.io/ext/v1`.

## Objetivos y no objetivos

- La web se ve y se comporta igual. El contrato de `/api/reservas/*` (`api/_lib/tipos.ts`) no cambia.
- No objetivos: cancelar o mover citas desde la web, cambios de diseño, usar el MCP desde la web.

## Enfoques considerados

1. **API REST oficial** (elegido): documentada, con claves por permisos, sin filtro TLS.
2. MCP oficial desde las funciones: pensado para asistentes; añade JSON-RPC sin ganar nada.
3. Reparar el proxy actual: volvería a romperse con cada cambio de filtrado de Yeasy.

## Decisiones

- Clave `YEASY_API_KEY` (cabecera `X-Api-Key`) solo con `catalog:read`, `availability:read`, `bookings:write`.
- Argüelles muestra la categoría «Servicios para chicos» y las dos limpiezas faciales. Guzmán, todo.
- El personal con puesto de administrador sigue oculto.
- Un servicio que ningún barbero visible hace no se muestra (hoy: los «con Sanmil»).
- «Cualquiera»: la web elige al azar entre los visibles libres y envía `staffId`; si lo omitiera, Yeasy podría
  asignar a un administrador.
- Cliente y confirmación los gestiona Yeasy: solo se envían nombre y móvil. Se envía una nota «Reserva desde la web».
- `Idempotency-Key`: hash de sede, servicio, fecha, hora, teléfono, nombre y barbero pedido. Así un reintento
  devuelve la misma cita. `staffId` elegido al azar rompería la igualdad del cuerpo (422): se elige de forma
  determinista a partir del mismo hash.
- 409 de Yeasy → `HUECO_OCUPADO`. Cualquier otro fallo → `AGENDA_NO_DISPONIBLE`.
- Desaparecen `api/yeasy_proxy.py`, `requirements.txt`, `tests-py/`, `scripts/yeasy-sonda.mjs`, la gestión de
  clientes y las variables `YEASY_API_TOKEN` y `YEASY_PROXY_SECRET`.

## Restricciones

Plan de la clave: 10 peticiones/s y 100.000 al mes; se mantiene la caché actual (servicios 5 min, huecos 5 s).
