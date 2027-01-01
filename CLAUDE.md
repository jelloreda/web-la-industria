# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

All app commands run from the `app/` directory:

```bash
cd app
npm run dev        # Start Vite dev server with HMR
npm run build      # Type-check + production build
npm run preview    # Preview production build locally
```

E2E tests run from the root:

```bash
npx playwright test           # Run all tests (headless)
npx playwright test --ui      # Interactive test runner
```

Unit tests (server logic + booking client logic) and API type-check run from the root:

```bash
npm test                 # vitest (tests-unit/)
npm run typecheck:api    # tsc over api/
vercel dev               # web + /api functions together on :3000 (Vite dev proxies /api there)
```

## Architecture

**La Industria** is a single-page barber shop landing site that builds to a single self-contained `index.html` (no separate assets). The Vite config uses `vite-plugin-singlefile` to inline all assets and outputs to the parent directory.

### Source layout (`app/src/`)

- `components/Privacy.tsx` — Privacy policy at `/privacidad` (rewrite in `vercel.json`, picked by pathname in `main.tsx`). Company data lives in `lib/legal.ts`. Update the page when the booking data flow or its providers change.
- `App.tsx` — Composes Nav → Hero → Team → Booking → Contact inside `BookingProvider`. There is no Services section: services and prices live inside the booking flow.
- `components/` — One file per section, plus `magicui/` (Particles, Typewriter, ShimmerButton, BorderBeam, Marquee) and `ui/` (shadcn Card, Button, Sheet)
- `lib/brand.ts` — Single source of truth for brand data. `LOCATIONS` holds both sedes (Guzmán el Bueno, Argüelles), each with its own Yeasy booking URL, address, phone/WhatsApp, hours, map links and barbers.
- `components/booking/` — In-site booking flow (Radix Dialog panel: sede → servicio → día/barber/hora → datos → confirmación). Any "Reservar" CTA calls `useBooking().open(sedeId?)`. State in `estado.ts` (reducer); API calls in `lib/booking-api.ts`. `BOOKING_MODE` in `lib/brand.ts` switches back to plain Yeasy links (`'yeasy'`) as a kill switch.
- `lib/utils.ts` — `cn()` helper (clsx + tailwind-merge)

### Booking API (`api/`, repo root)

Vercel Functions on top of the **official Yeasy API** (`https://api.yeasy.io/ext/v1`, spec at `/ext/v1/openapi.json`, header `X-Api-Key`). `api/_lib/` is shared code (not routed).

| Endpoint | Does |
|---|---|
| `GET /api/reservas/servicios?sede=` | Services at least one non-admin barber performs, clean names (map in `_lib/servicios.ts`). Argüelles only shows the category "Servicios para chicos" plus the two facials (`_lib/sedes.ts`) |
| `GET /api/reservas/equipo?sede=` | Barbers (name + photo) for the "El equipo" section, admins removed (except `adminsVisibles` in `_lib/sedes.ts`: Sanmil in Argüelles). The section falls back to `barbers` in `lib/brand.ts` |
| `GET /api/reservas/huecos?sede=&servicio=&fecha=` | Free times of one day. Admin staff are removed |
| `POST /api/reservas` | Validates and books with an `Idempotency-Key`. Yeasy creates or recognises the customer by mobile and sends the confirmation. `staffId` is always sent (otherwise Yeasy could assign an admin); on 409 the next free barber is tried |

Env var (Vercel, Preview + Production): `YEASY_API_KEY`, a key with only the `catalog:read`, `availability:read` and `bookings:write` scopes. Plan limits: 10 requests/s, 100,000/month.

After a booking, `api/_lib/notify.ts` (`notifyBookingConfirmed`) posts it to `BOOKING_NOTIFY_URL` with the secret `BOOKING_NOTIFY_SECRET` (today: n8n, which sends the WhatsApp confirmation; project `openwa`). It runs after the response (`waitUntil`), never throws and does nothing if the variables are missing. Changing provider only changes that function.

The web used Yeasy's internal API until Dec 2026 (TLS fingerprint filtering, a Python `curl_cffi` proxy, an admin token). Don't go back to it. Design: `docs/superpowers/specs/2026-12-26-reserva-api-oficial-design.md`.

### Styling

Custom Tailwind color tokens (defined in `tailwind.config.ts`):

| Token | Hex | Usage |
|-------|-----|-------|
| `carbon` | `#414040` | Primary background |
| `dark2` | `#333231` | Alternating sections |
| `gray-stone` | `#7F7F7D` | Secondary text |
| `arena` | `#A4A4A4` | Support text |
| `cream` | `#E9E4DB` | Light accent |
| `cream-bg` | `#F0ECE5` | Light surfaces |

Fonts (defined in `tailwind.config.ts` + `src/index.css`):

| Tailwind class | Font | Source | Usage |
|----------------|------|--------|-------|
| `font-coolvetica` | Coolvetica Rg | Local `.otf` at `app/src/assets/fonts/coolvetica/` | Títulos y subtítulos (h1, h2, h3) |
| `font-work-sans` | Work Sans Variable | `@fontsource-variable/work-sans` | Cuerpo, etiquetas, botones, nav |

Path alias `@/` maps to `app/src/`.

### Testing

Playwright tests in `tests/` run against the built `index.html` served on `127.0.0.1:4173` (python http.server) with `/api/reservas/*` mocked (`tests/mocks/reservas.ts`); they cover the page and the full booking flow. Vitest covers `api/_lib` and the booking client logic. Rebuild `index.html` before the e2e (`cd app && npm run build`). CI runs on GitHub Actions (`push` to main and PRs).

### Section background colors

Sections alternate between `bg-carbon` and `bg-dark2`:

| Section | Background |
|---------|-----------|
| Hero | `carbon` |
| Team | `dark2` |
| Booking | `carbon` |
| Contact | `dark2` |
| Footer | `carbon` |

### Deployment

The Vercel project root is the repo root, so Vercel reads the top-level `vercel.json` (not `app/vercel.json` — there is no such file). It defines the build command (`cd app && npm install && npm run build`), install command (`npm install` at the root, since the `api/` functions need `zod` and `libphonenumber-js` from the root `package.json`), output directory (`.`, where `index.html` lands), a redirect rule that stops any `.ts` source files under `/api/` (handlers and shared code) being served as static files, and security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) applied to all routes.

`app/public/` holds static files served as-is (favicon, OG image, `robots.txt`, `sitemap.xml`) — Vite copies this directory into the build output alongside the generated `index.html`.

`.vercelignore` (repo root) keeps non-runtime files out of the deployment, because the output directory is the repo root and anything deployed would be served as a static file: `docs/`, `scripts/`, `tests/`, `tests-unit/`, `.superpowers/`, `screenshots/`, `playwright-report/`, `test-results/`, `.claude/`, `*.md`, `playwright.config.ts`, `vitest.config.mts`. `app/`, `api/`, `package.json`, `package-lock.json`, `tsconfig.json` and `vercel.json` must stay (the build and functions need them). `vercel.json` pins functions to `regions: ["cdg1"]` (near Yeasy/Madrid).

Rollback of the in-site booking: `BOOKING_MODE = 'yeasy'` in `app/src/lib/brand.ts` only changes the UI (links back to Yeasy). A full rollback also means removing `YEASY_API_KEY` in Vercel so `/api/reservas` answers 503.

### Design spec

Full section-by-section design decisions (copy, layout, animations, constraints) are documented in `docs/superpowers/specs/2026-03-30-la-industria-landing-design.md`. All copy is in Spanish.
