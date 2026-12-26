import { expect, test, type Page } from '@playwright/test'
import { mockReservas } from './mocks/reservas'

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test.beforeEach(async ({ page }) => {
  // Jueves 1 de octubre de 2026, 09:00 en Madrid
  await page.clock.setFixedTime(new Date('2026-10-01T07:00:00Z'))
  await mockReservas(page)
  await page.goto('/')
})

/** Textos visibles dentro de `raiz` por debajo del contraste WCAG AA. */
function textosIlegibles(page: Page, raiz: string) {
  return page.locator(raiz).first().evaluate(el => {
    const rgba = (c: string) => {
      const n = c.match(/[\d.]+/g)!.map(Number)
      return { r: n[0], g: n[1], b: n[2], a: n[3] ?? 1 }
    }
    const lum = ({ r, g, b }: { r: number; g: number; b: number }) => {
      const [x, y, z] = [r, g, b].map(v => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * x + 0.7152 * y + 0.0722 * z
    }
    const fondo = (n: Element | null): ReturnType<typeof rgba> => {
      for (; n; n = n.parentElement) {
        const c = rgba(getComputedStyle(n).backgroundColor)
        if (c.a >= 0.8) return c
      }
      return rgba('rgb(51, 50, 49)')
    }
    const malos = new Set<string>()
    for (const n of [el, ...el.querySelectorAll('*')]) {
      const texto = [...n.childNodes].filter(h => h.nodeType === 3).map(h => h.textContent!.trim()).join('')
      if (!texto || n.closest('[aria-hidden="true"], :disabled, option') || !n.checkVisibility()) continue
      const s = getComputedStyle(n)
      const f = fondo(n)
      const t = rgba(s.color)
      const mezcla = { r: t.r * t.a + f.r * (1 - t.a), g: t.g * t.a + f.g * (1 - t.a), b: t.b * t.a + f.b * (1 - t.a) }
      const [claro, oscuro] = [lum(mezcla), lum(f)].sort((a, b) => b - a)
      const ratio = (claro + 0.05) / (oscuro + 0.05)
      const px = parseFloat(s.fontSize)
      const grande = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700)
      if (ratio < (grande ? 3 : 4.5)) malos.add(`${texto.slice(0, 30)} (${ratio.toFixed(2)})`)
    }
    return [...malos]
  })
}

test('los textos de la página cumplen el contraste AA', async ({ page }) => {
  expect(await textosIlegibles(page, '#root')).toEqual([])
})

test('los textos del panel de reserva cumplen el contraste AA', async ({ page }) => {
  const panel = '[data-testid="booking-panel"]'
  await page.getByTestId('cta-reservar-guzman-el-bueno').click()
  await page.getByRole('button', { name: /Corte y degradado/ }).waitFor()
  expect(await textosIlegibles(page, panel)).toEqual([])
  await page.getByRole('button', { name: /Corte y degradado/ }).click()
  await page.getByRole('button', { name: '17:30' }).click()
  expect(await textosIlegibles(page, panel)).toEqual([])
  await page.getByRole('button', { name: 'Continuar' }).click()
  expect(await textosIlegibles(page, panel)).toEqual([])
})

test('con "reducir movimiento" no hay animaciones y el titular sale entero', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tu corte, tu estilo.', { timeout: 300 })
  const activas = await page.evaluate(() =>
    document.getAnimations().filter(a => a.playState === 'running' && Number(a.effect!.getTiming().duration) > 1).length)
  expect(activas).toBe(0)
})
