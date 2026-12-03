import { expect, test } from '@playwright/test'
import { writeFileSync } from 'node:fs'
import { openHome, openSpace, shot, watchErrors } from './helpers'

/**
 * `?fps=1` shows the frame-rate probe. CI draws WebGL in software, so its fps says nothing about
 * the iPad: this test only checks that the probe reports, and that going in and out of the 3D
 * scene does not pile up GPU textures (a leak would make the iPad slower every visit).
 */
test('fps probe reports and textures do not pile up', async ({ page }) => {
  test.slow()
  const errors = watchErrors(page)
  await openHome(page, '?fps=1')
  const counts: number[] = []
  for (let visit = 0; visit < 3; visit++) {
    await openSpace(page)
    await page.evaluate(() => (window.__atlasFps = undefined))
    await page.waitForFunction(() => !!window.__atlasFps, undefined, { timeout: 30_000 })
    await page.waitForTimeout(3000)
    const s = await page.evaluate(() => window.__atlasFps!)
    counts.push(s.textures)
    if (visit === 0) {
      await expect(page.getByTestId('fps-probe')).toBeVisible()
      await shot(page, 'fps-probe')
    }
    await page.getByTestId('dock-home').click()
    await expect(page.getByTestId('home')).toBeVisible({ timeout: 15_000 })
  }
  writeFileSync(`e2e/shots/${test.info().project.name}-perf.json`, JSON.stringify({ texturesPerVisit: counts }))
  // each visit builds a fresh scene: the last visit may not hold more textures than the first
  expect(counts[2]).toBeLessThanOrEqual(counts[0] + 2)
  expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([])
})
