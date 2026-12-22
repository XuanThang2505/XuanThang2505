import { expect, test } from './fixtures'
import { openHome, openSpace, watchErrors } from './helpers'

/**
 * By default every word is said in English first, then its Vietnamese meaning (a little quieter
 * and a touch quicker). The browser on the test machine has no voices, so a Vietnamese voice is
 * stood in for one that records what it was asked to say.
 */
type Spoken = { text: string; lang: string; rate: number; volume: number; voice: string }
test('default voice: English first, then the Vietnamese meaning, quieter', async ({ page }) => {
  const errors = watchErrors(page)
  await page.addInitScript(() => {
    const w = window as unknown as { __speechLog: unknown[]; __spoken: Spoken[] }
    w.__speechLog = []
    w.__spoken = []
    const vi = { name: 'Linh (Enhanced)', lang: 'vi-VN', voiceURI: 'com.apple.voice.enhanced.vi-VN.Linh', localService: true, default: false }
    const compact = { name: 'Linh', lang: 'vi-VN', voiceURI: 'com.apple.voice.compact.vi-VN.Linh', localService: true, default: false }
    const synth = window.speechSynthesis
    // a plain stand-in for the utterance, so the voice above can be set on it
    class FakeUtterance {
      text: string
      voice: unknown = null
      lang = ''
      rate = 1
      pitch = 1
      volume = 1
      onend: ((e: Event) => void) | null = null
      onerror: ((e: Event) => void) | null = null
      constructor(text: string) {
        this.text = text
      }
    }
    ;(window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = FakeUtterance
    Object.defineProperty(synth, 'getVoices', { value: () => [compact, vi] })
    Object.defineProperty(synth, 'speak', {
      value: (u: FakeUtterance) => {
        if (u.text.trim()) w.__spoken.push({ text: u.text, lang: u.lang, rate: u.rate, volume: u.volume, voice: (u.voice as { name?: string } | null)?.name ?? '' })
        setTimeout(() => u.onend?.(new Event('end')), 300)
      },
    })
  })
  await openHome(page)
  await openSpace(page)
  await page.getByTestId('dock-mars').click()
  // "MARS!" from the recorded clip, then "Sao Hỏa" with the Vietnamese voice
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __speechLog: { text: string; via: string }[] }).__speechLog.map((l) => `${l.via}:${l.text}`)), { timeout: 30_000 })
    .toEqual(expect.arrayContaining(['clip:MARS!', 'synth:Sao Hỏa']))
  const log = await page.evaluate(() => (window as unknown as { __speechLog: { text: string }[] }).__speechLog.map((l) => l.text))
  expect(log.indexOf('MARS!')).toBeLessThan(log.lastIndexOf('Sao Hỏa'))
  const spoken = await page.evaluate(() => (window as unknown as { __spoken: Spoken[] }).__spoken.find((s) => s.text === 'Sao Hỏa'))
  // the better (Enhanced) version of the voice, a touch quicker, quieter than the English
  expect(spoken).toMatchObject({ voice: 'Linh (Enhanced)', rate: 1.08 })
  expect(spoken!.volume).toBeCloseTo(0.7, 2)
  expect(errors).toEqual([])
})

test('a device without a Vietnamese voice says only the English (never Vietnamese in an English voice)', async ({ page }) => {
  const errors = watchErrors(page)
  await page.addInitScript(() => {
    ;(window as unknown as { __speechLog: unknown[] }).__speechLog = []
  })
  await openHome(page)
  await openSpace(page)
  await page.getByTestId('dock-mars').click()
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __speechLog: { text: string }[] }).__speechLog.map((l) => l.text)), { timeout: 30_000 })
    .toContain('MARS!')
  await page.waitForTimeout(3000)
  const log = await page.evaluate(() => (window as unknown as { __speechLog: { text: string }[] }).__speechLog.map((l) => l.text))
  expect(log).not.toContain('Sao Hỏa')
  expect(errors).toEqual([])
})
