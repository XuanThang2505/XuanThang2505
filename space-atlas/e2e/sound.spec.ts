import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openHome, openSpace, watchErrors } from './helpers'

/**
 * Sound that never drops out, and is set by a parent:
 *  - a "ghost" engine (iOS: says running, clock stopped, nothing comes out) is rebuilt at the next tap
 *  - sound is on by default; the parents' corner has an on/off switch and a volume slider
 *  - what the child uses is counted on the iPad and shown to the parent
 */
type Log = { text: string; via: string }[]

async function trackEngines(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __speechLog: Log; __ctxs: AudioContext[]; __ghostRecovery: boolean }
    w.__speechLog = []
    // the ghost-engine cure runs only on iPhone / iPad: switch it on here (this is Chromium)
    w.__ghostRecovery = true
    w.__ctxs = []
    const Orig = window.AudioContext
    window.AudioContext = class extends Orig {
      constructor(o?: AudioContextOptions) {
        super(o)
        w.__ctxs.push(this)
      }
    } as typeof AudioContext
    const s = JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}')
    localStorage.setItem('space-atlas-settings', JSON.stringify({ ...s, music: false }))
  })
}
const last = (page: Page, text: string) =>
  page.evaluate((t) => [...(window as unknown as { __speechLog: Log }).__speechLog].reverse().find((l) => l.text === t)?.via, text)

async function openParents(page: Page) {
  const lock = page.getByTestId('lock').first()
  const b = (await lock.boundingBox())!
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(2300)
  await page.mouse.up()
  const gate = page.getByTestId('parent-gate')
  await expect(gate).toBeVisible()
  await page.getByTestId(`gate-${await gate.getAttribute('data-answer')}`).click()
  await expect(page.getByTestId('parent-panel')).toBeVisible()
}

test('a frozen ("ghost") sound engine is replaced at the next tap, so the clip is heard', async ({ page }) => {
  await trackEngines(page)
  await openHome(page)
  await openSpace(page)
  await page.waitForTimeout(5000) // the engine has been playing for a while (its clock moved)
  const before = await page.evaluate(() => (window as unknown as { __ctxs: AudioContext[] }).__ctxs.length)
  // iOS after a call / Siri: the engine says "running" but its clock has stopped
  await page.evaluate(() => {
    for (const c of (window as unknown as { __ctxs: AudioContext[] }).__ctxs) {
      const t = c.currentTime
      Object.defineProperty(c, 'currentTime', { get: () => t })
    }
  })
  await page.waitForTimeout(7000) // the 2-second check must see the frozen clock twice in a row
  // first tap: a gentle nudge (suspend + resume) – here it cannot help, the clock stays frozen
  await page.getByTestId('dock-venus').click()
  await page.waitForTimeout(9000) // three more checks: one to see the clock again, two to see it frozen
  // next tap: the engine is replaced, and the word is heard from the new one
  await page.getByTestId('dock-mars').click()
  await expect.poll(() => last(page, 'MARS!'), { timeout: 30_000 }).toBe('clip')
  const after = await page.evaluate(() => (window as unknown as { __ctxs: AudioContext[] }).__ctxs.length)
  expect(after).toBeGreaterThan(before)
})

test('a device whose sound clock never starts (no speaker) is never rebuilt', async ({ page }) => {
  await trackEngines(page)
  await page.addInitScript(() => {
    Object.defineProperty(AudioContext.prototype, 'currentTime', { get: () => 0 })
  })
  await openHome(page)
  await page.getByTestId('door-play').click()
  await page.waitForTimeout(7000)
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('back').click()
    await page.getByTestId('door-play').click()
  }
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => (window as unknown as { __ctxs: AudioContext[] }).__ctxs.length)).toBe(1)
})

test('sound is on by default; parents can switch it off or set the volume', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await expect(page.getByTestId('muted-chip')).toHaveCount(0)
  await openParents(page)
  const box = page.getByTestId('sound-box')
  await expect(box).toContainText('Đang bật')
  await page.getByTestId('volume').fill('50')
  await expect(box).toContainText('50%')
  await box.getByRole('button').first().click() // the 🔊 Âm thanh switch
  await expect(page.getByTestId('volume')).toBeDisabled()
  let s = await page.evaluate(() => JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}'))
  expect(s).toMatchObject({ sound: false, volume: 50 })
  await page.getByRole('button', { name: /Xong/ }).click()
  await expect(page.getByTestId('muted-chip')).toBeVisible()
  // stays the same after a restart
  await page.reload()
  await page.getByRole('button', { name: /TAP TO FLY/ }).click({ force: true })
  await expect(page.getByTestId('muted-chip')).toBeVisible()
  await openParents(page)
  await page.getByTestId('sound-box').getByRole('button').first().click()
  s = await page.evaluate(() => JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}'))
  expect(s).toMatchObject({ sound: true, volume: 50 })
  expect(errors).toEqual([])
})

test('the parents see which parts the child uses, and which were never opened', async ({ page }) => {
  await openHome(page)
  await page.getByTestId('door-stars').click()
  await page.getByTestId('sky-view').click()
  await expect(page.getByTestId('sky-canvas')).toBeVisible()
  await page.getByTestId('back').first().click()
  await page.getByTestId('back').first().click()
  await page.getByTestId('door-play').click()
  await page.getByTestId('game-rocket').click()
  await page.waitForTimeout(500)
  await page.getByTestId('back').first().click()
  await page.getByTestId('back').first().click()
  const u = await page.evaluate(() => JSON.parse(localStorage.getItem('space-atlas-usage') ?? '{}'))
  expect(u.items['stars:view'].opens).toBe(1)
  expect(u.items['play:rocket'].opens).toBe(1)
  await openParents(page)
  const report = page.getByTestId('usage')
  await expect(report).toContainText('Bầu trời thật')
  await expect(report).toContainText('Rocket lab')
  await expect(report).toContainText('Chưa mở lần nào')
})
