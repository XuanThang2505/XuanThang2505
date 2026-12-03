import { expect, test, type Page } from '@playwright/test'

/** Screenshots go to e2e/shots/<project>-<name>.png: the picture proof attached to each PR. */
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `e2e/shots/${test.info().project.name}-${name}.png` })
}

test('opens home and the 3D Solar System', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  // on CI, show the app's own warnings and how long each step took
  const t0 = Date.now()
  const log = (m: string) => process.env.CI && console.log(`[${test.info().project.name} +${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`)
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && log(`console ${m.type()}: ${m.text().slice(0, 300)}`))

  await page.goto('./')
  const start = page.getByRole('button', { name: /TAP TO FLY/ })
  await expect(start).toBeVisible({ timeout: 15_000 })
  log('welcome shown')
  await shot(page, 'welcome')

  // the button gently "breathes" (scale animation), so it is never "stable" for Playwright
  await start.click({ force: true })
  await expect(page.getByTestId('home')).toBeVisible({ timeout: 15_000 })
  for (const d of ['space', 'stars', 'play', 'me']) await expect(page.getByTestId(`door-${d}`)).toBeVisible()
  log('home shown')
  await shot(page, 'home')

  await page.getByTestId('door-space').click()
  // the 3D scene is the big WebGL canvas (other small canvases, e.g. background stars, may exist)
  await page.waitForFunction(
    () => [...document.querySelectorAll('canvas')].some((c) => c.clientWidth > 300 && c.clientHeight > 300 && !!c.getContext('webgl2')),
    undefined,
    { timeout: 45_000 },
  )
  // let the camera finish flying in
  await page.waitForTimeout(4000)
  log('space shown')
  await shot(page, 'space')

  expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([])
})
