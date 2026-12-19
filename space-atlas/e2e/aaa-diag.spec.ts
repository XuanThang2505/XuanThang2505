import { test } from './fixtures'
import { openHome } from './helpers'

// TEMPORARY: measures the home ↔ PLAY ↔ ME round trip on the CI machine, with and without sound
for (const variant of ['normal', 'no-webaudio', 'no-speech'] as const) {
  test(`diag ${variant}`, async ({ page }) => {
    test.setTimeout(300_000)
    await page.addInitScript((v) => {
      if (v === 'no-webaudio') {
        ;(window as unknown as { AudioContext?: unknown }).AudioContext = undefined
        ;(window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext = undefined
      }
      if (v === 'no-speech') Object.defineProperty(window, 'speechSynthesis', { value: undefined })
      const w = window as unknown as { __long: number }
      w.__long = 0
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__long += e.duration))).observe({ entryTypes: ['longtask'] })
    }, variant)
    const t0 = Date.now()
    const lap = async (n: string) => console.log(`DIAG ${variant} ${n} ${Date.now() - t0}ms long=${Math.round(await page.evaluate(() => (window as unknown as { __long: number }).__long))}`)
    await openHome(page)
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
  })
}
