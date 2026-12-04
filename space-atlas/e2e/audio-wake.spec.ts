import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openHome, openSpace } from './helpers'

/**
 * iOS puts the sound engine to sleep by itself (app switch, lock screen, a call) and lets it wake
 * up only inside a tap. The English clips play through that engine, so they must survive it.
 */
type Log = { text: string; via: string }[]

async function setup(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __speechLog: Log; __ctxs: AudioContext[] }
    w.__speechLog = []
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
  await openHome(page)
  await openSpace(page)
}
const last = (page: Page, text: string) =>
  page.evaluate((t) => [...(window as unknown as { __speechLog: Log }).__speechLog].reverse().find((l) => l.text === t)?.via, text)

test('a tap wakes the sleeping sound engine, so the English clip is heard', async ({ page }) => {
  await setup(page)
  // the engine falls asleep (as after an app switch on the iPad)
  await page.evaluate(() => Promise.all((window as unknown as { __ctxs: AudioContext[] }).__ctxs.map((c) => c.suspend())))
  await page.getByTestId('dock-earth').click()
  await expect.poll(() => last(page, 'EARTH!'), { timeout: 30_000 }).toBe('clip')
})

test('if the engine will not wake up, the word is still spoken by the iPad voice', async ({ page }) => {
  await setup(page)
  // iOS refuses to wake the engine (simulated): every resume is ignored
  await page.evaluate(async () => {
    AudioContext.prototype.resume = () => new Promise(() => {})
    await Promise.all((window as unknown as { __ctxs: AudioContext[] }).__ctxs.map((c) => c.suspend()))
  })
  await page.getByTestId('dock-earth').click()
  await expect.poll(() => last(page, 'EARTH!'), { timeout: 30_000 }).toBe('synth')
})
