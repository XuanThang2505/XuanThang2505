import { expect, test } from '@playwright/test'
import { openHome, shot, watchErrors } from './helpers'

test('PLAY menu: planet games first, the ocean last as a bonus', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await page.getByTestId('door-play').click()
  const cards = page.locator('button', { hasText: /Planet games|Cosmo's mission|Rocket lab|Splash's ocean/ })
  await expect(cards).toHaveCount(4)
  await expect(cards.first()).toContainText('Planet games')
  await expect(cards.last()).toContainText("Splash's ocean")
  await expect(cards.last()).toContainText('BONUS')
  await shot(page, 'play-menu')
  await cards.first().click()
  await expect(page.getByText('Build the Solar System')).toBeVisible()
  expect(errors).toEqual([])
})
