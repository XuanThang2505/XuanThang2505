import { readFileSync } from 'node:fs'
import { expect, test } from './fixtures'
import { openHome, openSpace } from './helpers'

test('Vietnamese: a clip shipped in /audio/vi is played instead of the iPad voice', async ({ page }) => {
  // pretend the app ships one recorded Vietnamese line: "Trái Đất"
  await page.route('**/audio/vi/manifest.json', (r) => r.fulfill({ json: { voice: 'test', clips: { 'trai-dat': 'trai-dat.mp3' } } }))
  await page.route('**/audio/vi/trai-dat.mp3', (r) => r.fulfill({ body: readFileSync('e2e/assets/tone.mp3'), contentType: 'audio/mpeg' }))
  await page.addInitScript(() => {
    const s = JSON.parse(localStorage.getItem('space-atlas-settings') ?? '{}')
    localStorage.setItem('space-atlas-settings', JSON.stringify({ ...s, vietnameseVoice: true, music: false }))
    ;(window as unknown as { __speechLog: unknown[] }).__speechLog = []
  })
  await openHome(page)
  await openSpace(page)
  await page.getByTestId('dock-earth').click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __speechLog: { text: string; via: string }[] }).__speechLog.find((l) => l.text === 'Trái Đất')?.via), { timeout: 30_000 })
    .toBe('clip')
})
