import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { mockReservas } from './mocks/reservas'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test.beforeEach(async ({ page }) => {
  // En Vercel, vercel.json reescribe /privacidad a index.html.
  await page.context().route('**/privacidad', route =>
    route.fulfill({ contentType: 'text/html', body: readFileSync('index.html', 'utf8') }))
  await mockReservas(page)
})

test('el pie enlaza a la política de privacidad', async ({ page }) => {
  await page.goto('/')
  await page.locator('footer').getByRole('link', { name: 'Privacidad' }).click()
  await expect(page).toHaveURL(/\/privacidad$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Política de privacidad' })).toBeVisible()
  await expect(page).toHaveTitle(/Política de privacidad/)
})

test('la política cubre los datos de la reserva', async ({ page }) => {
  await page.goto('/privacidad')
  const main = page.getByRole('main')
  for (const texto of ['WhatsApp', 'Yeasy', 'Vercel', '6.1.b', 'Agencia Española de Protección de Datos']) {
    await expect(main).toContainText(texto)
  }
  for (const dato of ['B22737167', 'B05685532', 'laindustriabarber25@gmail.com']) {
    await expect(main).toContainText(dato)
  }
  await expect(main).not.toContainText('PENDIENTE')
})

test('el formulario de reserva enlaza a la política sin perder la reserva', async ({ page }) => {
  // Jueves 1 de octubre de 2026, 09:00 en Madrid
  await page.clock.setFixedTime(new Date('2026-10-01T07:00:00Z'))
  await page.goto('/')
  await page.getByTestId('cta-reservar-guzman-el-bueno').click()
  await page.getByRole('button', { name: /Corte y degradado a máquina/ }).click()
  const panel = page.getByTestId('booking-panel')
  await panel.getByRole('button', { name: '17:30' }).click()
  await panel.getByRole('button', { name: 'Continuar' }).click()
  const [nueva] = await Promise.all([
    page.waitForEvent('popup'),
    panel.getByRole('link', { name: 'Política de privacidad' }).click(),
  ])
  await expect(nueva.getByRole('heading', { level: 1, name: 'Política de privacidad' })).toBeVisible()
  await expect(panel.getByRole('heading', { name: 'Tus datos' })).toBeVisible()
})
