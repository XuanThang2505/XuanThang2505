import { type Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { openHome, openParentPanel, shot, watchErrors } from './helpers'

const saved = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key)
const upload = (page: Page, body: string) =>
  page.getByTestId('backup-file').setInputFiles({ name: 'space-atlas.json', mimeType: 'application/json', buffer: Buffer.from(body) })
/** The family's recordings live in IndexedDB. */
const putVoice = (page: Page, key: string, text: string) =>
  page.evaluate(
    ([k, t]) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('space-atlas-vi', 1)
        r.onupgradeneeded = () => r.result.createObjectStore('clips')
        r.onerror = () => rej(r.error)
        r.onsuccess = () => {
          const tx = r.result.transaction('clips', 'readwrite')
          tx.objectStore('clips').put(new Blob([t], { type: 'audio/mp4' }), k)
          tx.oncomplete = () => (r.result.close(), res())
        }
      }),
    [key, text],
  )
const readVoice = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<Record<string, string>>((res, rej) => {
        const r = indexedDB.open('space-atlas-vi', 1)
        r.onupgradeneeded = () => r.result.createObjectStore('clips')
        r.onerror = () => rej(r.error)
        r.onsuccess = () => {
          const s = r.result.transaction('clips').objectStore('clips')
          const keys = s.getAllKeys()
          const all = s.getAll()
          all.onsuccess = async () => {
            const out: Record<string, string> = {}
            for (let i = 0; i < all.result.length; i++) out[String(keys.result[i])] = `${all.result[i].type}|${await all.result[i].text()}`
            r.result.close()
            res(out)
          }
        }
      }),
  )

test('backup: a file saved on one device brings everything back on another', async ({ page, browser, baseURL }) => {
  const errors = watchErrors(page)
  await page.addInitScript(() => {
    if (localStorage.getItem('space-atlas-stars')) return
    localStorage.setItem('space-atlas-version', '2')
    localStorage.setItem('space-atlas-settings', JSON.stringify({ onboarded: true, volume: 70, vietnameseVoice: false, music: false }))
    localStorage.setItem('space-atlas-stars', '45')
    localStorage.setItem('space-atlas-journey', JSON.stringify({ visited: ['mars'], words: ['mars:RED'] }))
    localStorage.setItem('space-atlas-me', JSON.stringify({ photo: 'data:image/jpeg;base64,AAAA', name: 'Astro' }))
  })
  await openHome(page)
  await putVoice(page, 'sao-hoa', 'giong-cua-me')
  await openParentPanel(page)
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('backup-save').click()])
  expect(file.suggestedFilename()).toMatch(/^space-atlas-\d{4}-\d\d-\d\d\.json$/)
  const path = await file.path()

  // a different iPad: other data already on it, which the backup replaces
  const other = await (await browser.newContext({ baseURL, viewport: page.viewportSize(), serviceWorkers: 'block' })).newPage()
  await openHome(other)
  await other.evaluate(() => localStorage.setItem('space-atlas-passport', JSON.stringify({ stamps: ['venus'] })))
  await openParentPanel(other)
  await other.getByTestId('backup-file').setInputFiles(path)
  await expect(other.getByTestId('backup-found')).toContainText('45 ⭐, ảnh của bé, 1 câu thu âm')
  await other.getByTestId('backup').scrollIntoViewIfNeeded()
  await shot(other, 'backup-restore')
  await Promise.all([other.waitForEvent('load'), other.getByTestId('backup-restore').click()])
  await expect(other.getByRole('button', { name: /TAP TO FLY/ })).toBeVisible({ timeout: 15_000 })
  expect(await saved(other, 'space-atlas-stars')).toBe('45')
  expect(JSON.parse((await saved(other, 'space-atlas-settings'))!)).toMatchObject({ volume: 70, vietnameseVoice: false })
  expect(JSON.parse((await saved(other, 'space-atlas-journey'))!)).toMatchObject({ visited: ['mars'], words: ['mars:RED'] })
  expect(JSON.parse((await saved(other, 'space-atlas-me'))!)).toMatchObject({ name: 'Astro' })
  expect(await saved(other, 'space-atlas-passport')).toBeNull()
  expect(await readVoice(other)).toEqual({ 'sao-hoa': 'audio/mp4|giong-cua-me' })
  await other.context().close()
  expect(errors).toEqual([])
})

test('backup: a wrong file changes nothing, a file from an older version is upgraded', async ({ page }) => {
  const errors = watchErrors(page)
  await openHome(page)
  await page.evaluate(() => localStorage.setItem('space-atlas-stars', '7'))
  await openParentPanel(page)
  const box = page.getByTestId('backup-msg')
  const make = (more: object) => JSON.stringify({ app: 'space-atlas', kind: 'backup', version: 1, storage: 1, savedAt: '2026-12-01T00:00:00Z', data: {}, voice: [], ...more })

  await upload(page, 'hello')
  await expect(box).toContainText('không phải bản sao lưu')
  await upload(page, make({ data: { 'space-atlas-stars': '{broken' } }))
  await expect(box).toContainText('không phải bản sao lưu')
  await upload(page, make({ storage: 999 }))
  await expect(box).toContainText('phiên bản mới hơn')
  await expect(page.getByTestId('backup-found')).toHaveCount(0)
  expect(await saved(page, 'space-atlas-stars')).toBe('7')

  // version 1 had Vietnamese off by default; the 1 → 2 step switches it on after the restore
  await upload(page, make({ data: { 'space-atlas-stars': '12', 'space-atlas-settings': JSON.stringify({ onboarded: true, vietnameseVoice: false, volume: 60 }), 'not-ours': '1' } }))
  await Promise.all([page.waitForEvent('load'), page.getByTestId('backup-restore').click()])
  await expect(page.getByRole('button', { name: /TAP TO FLY/ })).toBeVisible({ timeout: 15_000 })
  expect(await saved(page, 'space-atlas-stars')).toBe('12')
  expect(await saved(page, 'space-atlas-version')).toBe('2')
  expect(JSON.parse((await saved(page, 'space-atlas-settings'))!)).toMatchObject({ vietnameseVoice: true, volume: 60 })
  expect(await saved(page, 'not-ours')).toBeNull()
  expect(errors).toEqual([])
})
