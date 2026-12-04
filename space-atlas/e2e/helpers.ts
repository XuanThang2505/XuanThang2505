import { expect, test, type Page } from '@playwright/test'

/** Screenshots go to e2e/shots/<project>-<name>.png: the picture proof attached to each PR. */
export async function shot(page: Page, name: string) {
  await page.screenshot({ path: `e2e/shots/${test.info().project.name}-${name}.png` })
}

/** Collects uncaught page errors; check with `expect(errors).toEqual([])` at the end. */
export function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

/** The parent introduction shows only on the very first start; tests skip it unless they test it. */
export async function skipParentIntro(page: Page) {
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}')
    if (!s.onboarded) localStorage.setItem('space-atlas-settings', JSON.stringify({ ...s, onboarded: true }))
  })
}

/** Welcome screen → home with its four doors. */
export async function openHome(page: Page, query = '', { intro = false } = {}) {
  if (!intro) await skipParentIntro(page)
  await page.goto('./' + query)
  const start = page.getByRole('button', { name: /TAP TO FLY/ })
  await expect(start).toBeVisible({ timeout: 15_000 })
  // the button gently "breathes" (scale animation), so it is never "stable" for Playwright
  await start.click({ force: true })
  await expect(page.getByTestId('home')).toBeVisible({ timeout: 15_000 })
}

/** Home → SPACE, waiting until the big WebGL canvas of the 3D scene exists. */
export async function openSpace(page: Page) {
  await page.getByTestId('door-space').click()
  // the 3D scene is the big WebGL canvas (other small canvases, e.g. background stars, may exist)
  await page.waitForFunction(
    () => [...document.querySelectorAll('canvas')].some((c) => c.clientWidth > 300 && c.clientHeight > 300 && !!c.getContext('webgl2')),
    undefined,
    { timeout: 45_000 },
  )
  await expect(page.getByTestId('dock')).toBeVisible({ timeout: 20_000 })
}
