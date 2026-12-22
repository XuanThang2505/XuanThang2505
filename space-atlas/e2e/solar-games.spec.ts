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
  await expect(page.getByTestId('ex-missions')).toBeVisible()
  await expect(page.getByTestId('ex-builder')).toHaveCount(0)
  await page.getByTestId('ex-more').click()
  await expect(page.getByTestId('ex-builder')).toBeVisible()
  // removed: MY AGE (too abstract at 4–5) and TIME (the "Fast and slow" game does it)
  await expect(page.getByTestId('ex-age')).toHaveCount(0)
  await expect(page.getByTestId('ex-time')).toHaveCount(0)
  await page.getByTestId('ex-more').click()
  await expect(page.getByTestId('ex-builder')).toHaveCount(0)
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

/** Drags a tray piece onto a spot, in small steps like a finger. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  for (let i = 1; i <= 8; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 8, from.y + ((to.y - from.y) * i) / 8)
  await page.mouse.up()
}
/** CI log only: how long the page takes to draw a frame right now, and since when the test runs. */
async function note(page: Page, what: string) {
  if (!process.env.CI) return
  const ms = await page.evaluate(
    () => new Promise<number>((done) => { const t0 = performance.now(); let n = 0; const f = () => (++n < 6 ? requestAnimationFrame(f) : done((performance.now() - t0) / 5)); requestAnimationFrame(f) }),
  )
  console.log(`[timing] ${what}: ${Math.round(ms)} ms a frame`)
}
/**
 * Drags a tray planet onto its own spot and waits until the game shows it placed. On CI's software
 * WebGL a frame can take a second, so a piece may still be gliding back to the tray (after the
 * wrong drop) when it is measured: measure again and retry, like a child would.
 */
async function dropHome(page: Page, id: string) {
  const piece = page.locator(`[data-piece="${id}"]`)
  for (let attempt = 1; attempt <= 3; attempt++) {
    // wait until the piece stands still in the tray
    let prev = await center(page, `[data-piece="${id}"]`)
    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(150)
      const now = await center(page, `[data-piece="${id}"]`)
      if (Math.hypot(now.x - prev.x, now.y - prev.y) < 1) break
      prev = now
    }
    const t0 = Date.now()
    await drag(page, prev, await center(page, `[data-slot="${id}"]`))
    if (process.env.CI) console.log(`[timing] drag ${id} (try ${attempt}): ${Date.now() - t0} ms`)
    try {
      await expect(piece).toHaveAttribute('data-placed', 'yes', { timeout: 8_000 })
      return
    } catch (e) {
      if (attempt === 3) throw e
    }
  }
}
async function center(page: Page, selector: string) {
  const b = (await page.locator(selector).first().boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

test('Build the Solar System: level 1 has three planets, a wrong drop floats back', async ({ page }) => {
  // dragging redraws the game on every step: slow in software WebGL on CI
  test.slow(!!process.env.CI)
  const errors = watchErrors(page)
  await openHome(page)
  await openSpace(page)
  await openPicker(page)
  await page.getByTestId('pick-build').click()
  await expect(page.getByTestId('build-level')).toHaveText('★☆☆')
  // wait for the tray pieces to settle
  await page.waitForTimeout(800)
  await note(page, 'build start')
  await shot(page, 'build-start')

  // Mars dropped on Jupiter's home is refused
  await drag(page, await center(page, '[data-piece="mars"]'), await center(page, '[data-slot="jupiter"]'))
  await expect(page.getByTestId('build-next')).toHaveCount(0)

  for (const id of ['earth', 'mars', 'jupiter']) await dropHome(page, id)
  await note(page, 'build after drags')
  await expect(page.getByTestId('build-next')).toBeVisible({ timeout: 20_000 })
  await shot(page, 'build-done')
  await page.getByTestId('build-next').click()
  await expect(page.getByTestId('build-level')).toHaveText('★★☆')

  await page.getByTestId('back').click()
  await expect(page.getByTestId('dock')).toBeVisible()
  expect(errors).toEqual([])
})

test('Fast and slow: the slider speeds up the planets and leaving resets the speed', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await openSpace(page)
  await openPicker(page)
  await page.getByTestId('pick-speed').click()
  const dial = page.getByTestId('speed-dial')
  await expect(dial).toHaveAttribute('data-speed', '1')
  await page.getByTestId('speed-fast').click()
  await expect(dial).toHaveAttribute('data-speed', '25')
  // dragging along the track picks the nearest stop
  const track = (await page.getByTestId('speed-track').boundingBox())!
  await drag(page, { x: track.x + track.width - 2, y: track.y + track.height / 2 }, { x: track.x + track.width * 0.5, y: track.y + track.height / 2 })
  await expect(dial).toHaveAttribute('data-speed', '6')
  await page.getByTestId('speed-fast').click()
  // the year counter: at top speed Earth goes round the Sun in a few seconds
  await expect(page.getByTestId('year-counter')).toContainText(/🌍 [1-9]\d* years?/, { timeout: 30_000 })
  await shot(page, 'speed-fast')
  await page.getByTestId('mode-exit').click()
  await expect(page.getByTestId('dock')).toBeVisible()
  await expect(page.getByTestId('year-counter')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Day and night: spinning the Earth turns the house to night and back to day', async ({ page }) => {
  // dragging redraws the game on every step: slow in software WebGL on CI
  test.slow(!!process.env.CI)
  const errors = watchErrors(page)
  await openHome(page)
  await openSpace(page)
  await openPicker(page)
  await page.getByTestId('pick-daynight').click()
  const sim = page.getByTestId('day-night')
  await expect(sim).toHaveAttribute('data-night', 'no')
  await note(page, 'day and night start')
  await shot(page, 'day')
  // finger on the left edge of the Earth, swept over the top to the right edge: half a turn
  const e = (await page.getByTestId('earth').boundingBox())!
  const c = { x: e.x + e.width / 2, y: e.y + e.height / 2 }
  const r = e.width * 0.4
  await page.mouse.move(c.x - r, c.y)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) {
    const a = Math.PI + (Math.PI * i) / 12
    await page.mouse.move(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r)
  }
  await page.mouse.up()
  await expect(sim).toHaveAttribute('data-night', 'yes')
  await shot(page, 'night')
  // SPIN turns a whole day in 6 seconds: night → day → night (slow CI frames need more room)
  await page.getByTestId('spin').click()
  await expect(sim).toHaveAttribute('data-night', 'no', { timeout: 15_000 })
  await page.getByTestId('mode-exit').click()
  await expect(page.getByTestId('dock')).toBeVisible()
  expect(errors).toEqual([])
})
