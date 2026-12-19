import { chromium } from '@playwright/test'
import { test } from './fixtures'

// TEMPORARY: the CI runner stalls ~100 s with no busy main thread. Same flow, several browser setups.
const BASE = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
const SETUPS: Record<string, string[]> = {
  current: [...BASE, '--disable-gpu-compositing'],
  noDisableCompositing: BASE,
  disableGpu: [...BASE, '--disable-gpu-compositing', '--disable-gpu'],
  noSwiftshader: ['--autoplay-policy=no-user-gesture-required', '--disable-gpu-compositing'],
}
for (const [name, args] of Object.entries(SETUPS)) {
  test(`diag ${name}`, async () => {
    test.skip(test.info().project.name !== 'ipad-landscape')
    test.setTimeout(300_000)
    const b = await chromium.launch({ args })
    const ctx = await b.newContext({ viewport: { width: 1194, height: 834 }, hasTouch: true, serviceWorkers: 'block', storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'space-atlas-settings', value: JSON.stringify({ saver: true, music: false, onboarded: true }) }] }] } })
    const page = await ctx.newPage()
    await page.addInitScript(() => {
      const w = window as unknown as { __frames: number }
      w.__frames = 0
      const f = () => (w.__frames++, requestAnimationFrame(f))
      requestAnimationFrame(f)
    })
    const t0 = Date.now()
    const lap = async (n: string) => console.log(`DIAG ${name} ${n} ${Date.now() - t0}ms frames=${await page.evaluate(() => (window as unknown as { __frames: number }).__frames)}`)
    await page.goto('http://localhost:4173/')
    await page.getByRole('button', { name: /TAP TO FLY/ }).click({ force: true })
    await page.getByTestId('home').waitFor()
    await lap('home')
    for (let i = 0; i < 2; i++) {
      await page.getByTestId('door-play').click()
      await page.getByText('Planet games').first().waitFor()
      await lap('play' + i)
      await page.getByTestId('back').click()
      await page.getByTestId('door-me').click()
      await page.getByText('Me in space').waitFor({ timeout: 200_000 })
      await lap('me' + i)
      await page.getByTestId('back').click()
      await page.getByTestId('door-space').waitFor()
      await lap('home' + i)
    }
    await b.close()
  })
}
