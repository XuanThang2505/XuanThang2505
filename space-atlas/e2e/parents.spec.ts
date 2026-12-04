import { type Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openHome, watchErrors } from './helpers'

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
async function passGate(page: Page) {
  const gate = page.getByTestId('parent-gate')
  await expect(gate).toBeVisible()
  await page.getByTestId(`gate-${await gate.getAttribute('data-answer')}`).click()
}

test('first start: a short introduction for the parent, then the welcome screen', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('./')
  await expect(page.getByTestId('parent-intro')).toBeVisible({ timeout: 15_000 })
  await page.getByTestId('parent-intro-next').click()
  await page.getByTestId('parent-intro-next').click()
  await page.getByTestId('intro-limit-20').click()
  await page.getByTestId('parent-intro-next').click()
  await expect(page.getByTestId('parent-intro')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /TAP TO FLY/ })).toBeVisible()
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}'))
  expect(s).toMatchObject({ onboarded: true, dailyMinutes: 20 })
  // only once
  await page.reload()
  await expect(page.getByRole('button', { name: /TAP TO FLY/ })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('parent-intro')).toHaveCount(0)
  expect(errors).toEqual([])
})

test("daily play time: when today's time is used up Cosmo says goodbye; a parent can add time", async ({ page }) => {
  const errors = watchErrors(page)
  const day = todayIso()
  await page.addInitScript((d) => {
    localStorage.setItem('space-atlas-settings', JSON.stringify({ onboarded: true, dailyMinutes: 15, music: false }))
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem('space-atlas-playtime', JSON.stringify({ day: d, seconds: 15 * 60, extraMinutes: 0 }))
    }
  }, day)
  await openHome(page)
  await expect(page.getByTestId('time-up')).toBeVisible()
  await page.getByTestId('time-up-parent').click()
  await passGate(page)
  await page.getByTestId('time-up-add-10').click()
  await expect(page.getByTestId('time-up')).toHaveCount(0)
  const p = await page.evaluate(() => JSON.parse(localStorage.getItem('space-atlas-playtime') ?? '{}'))
  expect(p).toMatchObject({ day, extraMinutes: 10 })
  expect(errors).toEqual([])
})

test('parent settings show what the child has learned', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('space-atlas-journey', JSON.stringify({ visited: ['mars'], words: ['mars:RED'] }))
  })
  await openHome(page)
  const lock = page.getByTestId('lock').first()
  const b = (await lock.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(2300)
  await page.mouse.up()
  await passGate(page)
  const learned = page.getByTestId('learned')
  await expect(learned).toContainText('MARS')
  await expect(learned).toContainText('RED')
  await expect(learned).toContainText('2/32')
})
