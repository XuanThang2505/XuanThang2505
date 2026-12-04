import { expect, test } from './fixtures'
import { openHome, shot, watchErrors } from './helpers'

const CARDS = /Planet games|Cosmo's mission|Rocket lab|Splash's ocean/

test('PLAY menu: only space games, planet games first', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await page.getByTestId('door-play').click()
  const cards = page.locator('button', { hasText: CARDS })
  await expect(cards).toHaveCount(3)
  await expect(cards.first()).toContainText('Planet games')
  await expect(page.getByText("Splash's ocean")).toHaveCount(0)
  await shot(page, 'play-menu')
  await page.getByTestId('back').click()
  await page.getByTestId('door-me').click()
  await expect(page.getByText('Me in space')).toBeVisible()
  await expect(page.getByText('Captain Star')).toHaveCount(0)
  await page.getByTestId('back').click()
  await page.getByTestId('door-play').click()
  await cards.first().click()
  await expect(page.getByText('Build the Solar System')).toBeVisible()
  expect(errors).toEqual([])
})

test('PLAY menu: the ocean and Captain Star come back when a parent turns on the extras', async ({ page }) => {
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}')
    localStorage.setItem('space-atlas-settings', JSON.stringify({ ...s, extras: true }))
  })
  await openHome(page)
  await page.getByTestId('door-play').click()
  const cards = page.locator('button', { hasText: CARDS })
  await expect(cards).toHaveCount(4)
  await expect(cards.last()).toContainText("Splash's ocean")
  await page.getByTestId('back').click()
  await page.getByTestId('door-me').click()
  await expect(page.getByText('Captain Star')).toBeVisible()
})
