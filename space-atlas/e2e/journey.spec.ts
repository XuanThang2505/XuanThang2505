import { expect, test } from './fixtures'
import { openHome, openSpace, shot, watchErrors } from './helpers'

test('space passport: visiting, the three words and landing finish a planet', async ({ page }) => {
  test.slow(!!process.env.CI)
  const errors = watchErrors(page)
  // Mars already visited and its words heard; only the landing is missing
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('space-atlas-journey', JSON.stringify({ visited: ['mars', 'earth'], words: ['mars:RED', 'mars:ROCKET', 'mars:DUST'] }))
  })
  await openHome(page)
  await openSpace(page)

  // passport before landing: Mars has 2 of 3 steps
  await page.getByTestId('ex-more').click()
  await page.getByTestId('ex-passport').click()
  await expect(page.getByTestId('passport')).toBeVisible()
  await expect(page.getByTestId('passport-mars')).toHaveAttribute('data-done', 'no')
  await expect(page.getByTestId('step-words-mars')).toHaveAttribute('data-ok', 'yes')
  await expect(page.getByTestId('step-land-mars')).toHaveAttribute('data-ok', 'no')
  await expect(page.getByTestId('step-visit-venus')).toHaveAttribute('data-ok', 'no')
  await expect(page.getByTestId('passport-done')).toHaveText('0')
  await shot(page, 'passport-before')
  await page.getByTestId('back').click()

  // fly to Mars and land
  await page.getByTestId('dock-mars').click()
  await page.getByTestId('ex-land').click({ timeout: 30_000 })
  await expect(page.getByTestId('surface')).toBeVisible({ timeout: 20_000 })
  // the stamp comes after the hello on the planet; landing gives a star, finishing Mars one more
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('space-atlas-passport') ?? '{}').stamps ?? []), { timeout: 30_000 })
    .toContain('mars')
  await expect.poll(() => page.evaluate(() => Number(localStorage.getItem('space-atlas-stars'))), { timeout: 5_000 }).toBe(2)

  await page.goto('./')
  await openHome(page)
  await openSpace(page)
  await page.getByTestId('ex-more').click()
  await page.getByTestId('ex-passport').click()
  await expect(page.getByTestId('passport-mars')).toHaveAttribute('data-done', 'yes')
  await expect(page.getByTestId('passport-done')).toHaveText('1')
  await shot(page, 'passport-after')
  expect(errors).toEqual([])
})
