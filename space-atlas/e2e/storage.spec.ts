import { expect, test } from './fixtures'
import { openHome, watchErrors } from './helpers'

test('progress saved by an older version survives the update', async ({ page }) => {
  const errors = watchErrors(page)
  // what an iPad had before saved data carried a version number
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('space-atlas-stars', '7')
    localStorage.setItem('space-atlas-story', JSON.stringify({ done: 3, seenHello: true }))
    localStorage.setItem('space-atlas-me', JSON.stringify({ name: 'Lio', suit: 'hero' }))
  })
  await openHome(page)
  const saved = await page.evaluate(() => ({
    version: localStorage.getItem('space-atlas-version'),
    stars: localStorage.getItem('space-atlas-stars'),
    story: JSON.parse(localStorage.getItem('space-atlas-story') ?? '{}'),
    me: JSON.parse(localStorage.getItem('space-atlas-me') ?? '{}'),
  }))
  expect(saved.version).toBe('1')
  expect(saved.stars).toBe('7')
  expect(saved.story).toMatchObject({ done: 3, seenHello: true })
  expect(saved.me).toMatchObject({ name: 'Lio', suit: 'hero' })
  await expect(page.getByTestId('home')).toContainText('7')
  expect(errors).toEqual([])
})
