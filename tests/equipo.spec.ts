import { test, expect, type Page } from '@playwright/test'

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
const FOTO = 'https://res.cloudinary.com/demo/image/upload/v1/employees/ana.png'
const ROTA = 'https://res.cloudinary.com/demo/image/upload/v1/employees/rota.png'

async function mockEquipo(page: Page, porSede: Record<string, { status?: number; json: unknown }>) {
  await page.route('https://res.cloudinary.com/**', r =>
    r.request().url() === FOTO ? r.fulfill({ contentType: 'image/png', body: PIXEL }) : r.fulfill({ status: 404 }))
  await page.route('**/api/reservas/equipo**', r =>
    r.fulfill(porSede[new URL(r.request().url()).searchParams.get('sede')!]))
  await page.goto('/')
}

test.describe('el equipo', () => {
  test('pinta los barberos y fotos de Yeasy; inicial si no hay foto o no carga', async ({ page }) => {
    await mockEquipo(page, {
      'guzman-el-bueno': { json: { equipo: [
        { id: '1', nombre: 'Ana', foto: FOTO },
        { id: '2', nombre: 'Berto', foto: null },
        { id: '3', nombre: 'Ciro', foto: ROTA },
      ] } },
      arguelles: { json: { equipo: [{ id: '4', nombre: 'Dario', foto: null }] } },
    })
    const equipo = page.locator('#equipo')
    await equipo.scrollIntoViewIfNeeded()
    await expect(equipo.getByRole('img', { name: 'Ana' })).toHaveAttribute('src', FOTO)
    await expect(equipo.getByText('Dario', { exact: true })).toBeVisible()
    await expect(equipo.getByText('B', { exact: true })).toBeVisible()
    await equipo.getByText('Ciro', { exact: true }).scrollIntoViewIfNeeded()
    await expect(equipo.getByText('C', { exact: true })).toBeVisible()
    await expect(equipo.getByText('Sanmil')).toHaveCount(0)
  })

  test('si una sede falla o llega vacía, deja la lista escrita en la web', async ({ page }) => {
    await mockEquipo(page, {
      'guzman-el-bueno': { status: 503, json: { error: 'AGENDA_NO_DISPONIBLE' } },
      arguelles: { json: { equipo: [] } },
    })
    const equipo = page.locator('#equipo')
    await expect(equipo.getByText('Sanmil', { exact: true })).toHaveCount(2)
    await expect(equipo.getByText('Cristian', { exact: true })).toBeVisible()
  })
})
