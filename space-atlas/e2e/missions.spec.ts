import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openHome, openSpace, shot, watchErrors } from './helpers'

/** 🚀 MISSIONS on the Solar System screen: blast off, fly my ship, land on the Moon, galaxy ride, inside the Earth. */
type Log = { text: string; via: string }[]
const said = (page: Page) => page.evaluate(() => ((window as unknown as { __speechLog?: Log }).__speechLog ?? []).map((l) => l.text))

async function openMissions(page: Page) {
  await page.addInitScript(() => {
    ;(window as unknown as { __speechLog: Log }).__speechLog = []
  })
  await openHome(page)
  await openSpace(page)
  await page.getByTestId('ex-missions').click()
  await expect(page.getByTestId('mission-launch')).toBeVisible()
}

test('missions: five cards from the Solar System screen', async ({ page }) => {
  const errors = watchErrors(page)
  await openMissions(page)
  await expect(page.locator('[data-testid^="mission-"]')).toHaveCount(5)
  await shot(page, 'missions')
  await page.getByTestId('back').click()
  await expect(page.getByTestId('ex-missions')).toBeVisible()
  expect(errors).toEqual([])
})

test('blast off: countdown, boost to space, orbit over Vietnam', async ({ page }) => {
  test.setTimeout(240_000)
  const errors = watchErrors(page)
  await openMissions(page)
  await page.getByTestId('mission-launch').click()
  await expect(page.getByTestId('launch-go')).toBeVisible()
  await shot(page, 'launch-pad')
  await page.getByTestId('launch-go').click()
  // the countdown takes 9 s; on a slow machine a number can come and go between two checks,
  // so wait for what follows it: the BOOST button (the spoken "Ten!" is checked at the end)
  const boost = page.getByTestId('launch-boost')
  await expect(boost).toBeVisible({ timeout: 45_000 })
  // hold BOOST all the way up
  await boost.dispatchEvent('pointerdown')
  await expect.poll(async () => parseFloat((await page.getByTestId('launch-km').innerText()) || '0'), { timeout: 60_000 }).toBeGreaterThan(5)
  await shot(page, 'launch-clouds')
  await expect.poll(async () => parseFloat(await page.getByTestId('launch-km').innerText()), { timeout: 90_000 }).toBeGreaterThan(150)
  await shot(page, 'launch-space')
  await expect(page.getByTestId('launch-done')).toBeVisible({ timeout: 90_000 })
  await expect(page.getByTestId('launch-vietnam')).toBeVisible()
  await page.waitForTimeout(1500)
  await shot(page, 'launch-orbit')
  // the countdown started, and every milestone line is said in turn (none cut off)
  expect(await said(page)).toContain('Ten!')
  await expect.poll(() => said(page), { timeout: 60_000 }).toEqual(expect.arrayContaining(['This is space! It starts one hundred kilometers up.', 'There is Vietnam, our home!']))
  // straight on to the pilot mission
  await page.getByTestId('launch-pilot').click()
  await expect(page.getByTestId('pilot-pick')).toBeVisible()
  expect(errors).toEqual([])
})

test('fly my ship: hold GO and WARP to Mars, then land', async ({ page }) => {
  test.setTimeout(240_000)
  const errors = watchErrors(page)
  await openMissions(page)
  await page.getByTestId('mission-pilot').click()
  // all eight destinations, nearest first
  await expect(page.locator('[data-testid^="trip-"]')).toHaveCount(8)
  await expect(page.getByTestId('trip-mercury')).toContainText('77 triệu km')
  await expect(page.getByTestId('trip-uranus')).toContainText('2,6 tỉ km')
  await shot(page, 'pilot-pick')
  await page.getByTestId('trip-mars').click()
  await expect(page.getByTestId('pilot')).toBeVisible()
  const go = (await page.getByTestId('pilot-go').boundingBox())!
  await page.mouse.move(go.x + go.width / 2, go.y + go.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(3000)
  await shot(page, 'pilot-go')
  await page.mouse.up()
  await page.getByTestId('pilot-warp').click()
  await page.waitForTimeout(1500)
  await shot(page, 'pilot-warp')
  await expect(page.getByTestId('pilot')).toHaveAttribute('data-arrived', 'yes', { timeout: 120_000 })
  await expect(page.getByTestId('pilot-done')).toContainText('63 năm')
  await shot(page, 'pilot-arrived')
  await page.getByTestId('pilot-land').click()
  // the Mars surface world opens
  await expect(page.getByTestId('pilot')).toHaveCount(0)
  await page.waitForTimeout(1500)
  await shot(page, 'pilot-landed')
  expect(errors).toEqual([])
})

test('land on the Moon: too fast bounces (never a crash), then a soft touchdown, flag, walk', async ({ page }) => {
  test.setTimeout(180_000)
  const errors = watchErrors(page)
  await openMissions(page)
  await page.getByTestId('mission-moon').click()
  const scene = page.getByTestId('moon-landing')
  await expect(page.getByTestId('moon-go')).toBeVisible()
  await shot(page, 'moon-ready')
  await page.getByTestId('moon-go').click()
  await expect(page.getByTestId('moon-thrust')).toBeVisible()
  // a short burst of THRUST: the rocket slows down
  const thrust = page.getByTestId('moon-thrust')
  await thrust.dispatchEvent('pointerdown')
  await page.waitForTimeout(1200)
  await shot(page, 'moon-thrust')
  await thrust.dispatchEvent('pointerup')
  // no more help from the test: it comes down too fast and bounces ("Bump!"), and after two
  // bumps the engine helps by itself, so it always ends with a soft touchdown
  await expect.poll(() => said(page), { timeout: 90_000 }).toContain('Bump! A bit too fast. Try again, softer!')
  await expect(scene).toHaveAttribute('data-phase', 'landed', { timeout: 120_000 })
  await expect(page.getByTestId('moon-alt')).toContainText('0 m')
  await page.getByTestId('moon-flag').click()
  await expect(page.getByTestId('moon-flag-up')).toBeVisible()
  await expect(page.getByTestId('moon-done')).toBeVisible()
  await page.waitForTimeout(800)
  await shot(page, 'moon-flag')
  await expect.poll(() => said(page), { timeout: 30_000 }).toContain('Our flag is on the Moon!')
  // walk on the Moon: the Moon world opens
  await page.getByTestId('moon-walk').click()
  await expect(scene).toHaveCount(0)
  await expect(page.getByTestId('surface')).toBeVisible({ timeout: 20_000 })
  expect(errors).toEqual([])
})

test('galaxy ride and inside the Earth', async ({ page }) => {
  const errors = watchErrors(page)
  await openMissions(page)
  await page.getByTestId('mission-galaxy').click()
  await expect(page.getByTestId('galaxy')).toBeVisible()
  await page.waitForTimeout(4000)
  await page.getByTestId('galaxy-fast').click()
  await page.waitForTimeout(2500)
  await shot(page, 'galaxy')
  await page.getByTestId('back').click()
  await page.getByTestId('mission-inside').click()
  await expect(page.getByTestId('inside-earth')).toBeVisible()
  await page.waitForTimeout(2500)
  await page.getByTestId('layer-inner').click()
  await expect(page.getByTestId('layer-inner')).toContainText('Mặt Trời')
  await page.waitForTimeout(1000)
  await shot(page, 'inside-earth')
  await page.getByTestId('earth-tab-sky').click()
  await page.getByTestId('sky-layer-space').click()
  await expect(page.getByTestId('sky-layer-space')).toContainText('Vũ trụ')
  await shot(page, 'sky-layers')
  expect(errors).toEqual([])
})
