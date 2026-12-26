# Reserva sobre la API oficial de Yeasy — plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** `/api/reservas/*` sobre `https://api.yeasy.io/ext/v1`, sin cambiar su contrato.
**Architecture:** `yeasy.ts` (fetch con `X-Api-Key`) → `servicios.ts` / `huecos.ts` / `reservas.ts` → handlers.
**Tech Stack:** Vercel Functions (TypeScript), Vitest.
**Spec:** `docs/superpowers/specs/2026-12-26-reserva-api-oficial-design.md`

## Global Constraints

- `api/_lib/tipos.ts` y la UI no cambian. Variable única: `YEASY_API_KEY`.
- El teléfono y el nombre no se registran en logs.

## Review Focus

- Reintento tras una reserva que sí se creó: devuelve la misma cita, no «hueco ocupado» → tarea 2.
- Repetir una reserva cancelada: no confirma la cita cancelada → tarea 2.
- «Cualquiera» nunca asigna a un administrador → tarea 2.
- Un fallo de Yeasy distinto de 409 no prueba con otro barbero → tarea 2.
- Sin clave configurada no sale ninguna petición → tarea 1.

## Tarea 1: cliente, servicios y huecos

- [ ] Tests (`tests-unit/yeasy|servicios|huecos.test.ts`, helpers) con el formato de la API oficial; verlos fallar.
- [ ] `yeasy<T>(ruta, { method, body, query, headers }): Promise<T>`; 409 → `HUECO_OCUPADO`, resto → 503.
- [ ] `serviciosDeSede(sede)`, `personalDeSede(sede)`, `serviciosVisibles(sede, servicios, personal)`,
  `catalogo(sede)`, `aHuecosPublicos(fecha, disponibilidad, personal)`; franjas: <15 mañana, <21 tarde, resto noche.
- [ ] Tests en verde.

## Tarea 2: crear la reserva

- [ ] Tests de `reservas.test.ts` (Review Focus incluido); verlos fallar.
- [ ] `crearReserva(d)`: candidatos = personal visible que hace el servicio (o el pedido), en orden determinista;
  `POST /locations/{id}/bookings` con `Idempotency-Key`; 409 → siguiente candidato.
- [ ] Tests en verde.

## Tarea 3: limpieza y documentación

- [ ] Borrar proxy, `requirements.txt`, `tests-py/`, sonda, `clientes.ts`, fixtures viejos.
- [ ] `CLAUDE.md`, `.vercelignore`.
- [ ] `npm test`, `npm run typecheck:api`, `npm run build`, `npx playwright test`; prueba de lectura contra Yeasy.
