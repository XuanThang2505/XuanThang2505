import { type Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openHome, openSpace, shot, watchErrors } from './helpers'

/** Planet names as the 3D scene's labels show them. */
const NAME: Record<string, string> = {
  mercury: 'MERCURY', venus: 'VENUS', earth: 'EARTH', mars: 'MARS',
  jupiter: 'JUPITER', saturn: 'SATURN', uranus: 'URANUS', neptune: 'NEPTUNE',
}

/** Taps a planet's name label in the 3D scene (labels drift with the orbit, so no mouse aim). */
async function tapPlanet(page: Page, id: string) {
  await page.getByRole('button', { name: NAME[id], exact: true }).dispatchEvent('click')
}

async function openPicker(page: Page) {
  await expect(page.getByTestId('ex-games')).toBeVisible({ timeout: 20_000 })
  await page.getByTestId('ex-games').click()
  await expect(page.getByTestId('game-picker')).toBeVisible()
}

test('Solar System screen: one PLAY button, extras behind MORE', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await openSpace(page)
  await expect(page.getByTestId('ex-games')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByTestId('ex-age')).toHaveCount(0)
  await page.getByTestId('ex-more').click()
  await expect(page.getByTestId('ex-age')).toBeVisible()
  await page.getByTestId('ex-more').click()
  await expect(page.getByTestId('ex-age')).toHaveCount(0)
  await openPicker(page)
  await shot(page, 'game-picker')
  await page.getByTestId('picker-close').click()
  await expect(page.getByTestId('game-picker')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Find it! round: wrong tap is forgiven, five right taps finish', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await openSpace(page)
  await openPicker(page)
  await page.getByTestId('pick-find').click()
  const game = page.getByTestId('find-it')
  await expect(page.getByTestId('find-question')).toBeVisible()
  // the planet dock is hidden while playing, so taps can only go to the 3D scene
  await expect(page.getByTestId('dock')).toHaveCount(0)
  await shot(page, 'find-it')

  const first = (await game.getAttribute('data-target'))!
  const wrong = Object.keys(NAME).find((k) => k !== first)!
  await tapPlanet(page, wrong)
  await expect(game).toHaveAttribute('data-target', first)
  await expect(page.locator('[data-testid="find-progress"] .bg-amber-400')).toHaveCount(0)

  for (let i = 0; i < 5; i++) {
    const target = (await game.getAttribute('data-target'))!
    await tapPlanet(page, target)
    await expect(page.locator('[data-testid="find-progress"] .bg-amber-400')).toHaveCount(i + 1 < 5 ? i + 1 : 0)
  }
  await expect(page.getByTestId('find-done')).toBeVisible()
  await shot(page, 'find-done')

  await page.getByTestId('mode-exit').click()
  await expect(page.getByTestId('dock')).toBeVisible()
  expect(errors).toEqual([])
})
