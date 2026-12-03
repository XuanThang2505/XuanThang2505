import { expect, test } from '@playwright/test'
import { openHome, openSpace, shot, watchErrors } from './helpers'

test('opens home and the 3D Solar System', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('./')
  await expect(page.getByRole('button', { name: /TAP TO FLY/ })).toBeVisible({ timeout: 15_000 })
  await shot(page, 'welcome')

  await openHome(page)
  for (const d of ['space', 'stars', 'play', 'me']) await expect(page.getByTestId(`door-${d}`)).toBeVisible()
  await shot(page, 'home')

  await openSpace(page)
  // let the camera finish flying in
  await page.waitForTimeout(4000)
  await shot(page, 'space')

  expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([])
})
