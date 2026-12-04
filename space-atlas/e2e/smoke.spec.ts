import { expect, test } from './fixtures'
import { openHome, openSpace, shot, skipParentIntro, watchErrors } from './helpers'

test('opens home and the 3D Solar System', async ({ page }) => {
  const errors = watchErrors(page)
  await skipParentIntro(page)
  await page.goto('./')
  await expect(page.getByRole('button', { name: /TAP TO FLY/ })).toBeVisible({ timeout: 15_000 })
  await shot(page, 'welcome')

  await openHome(page)
  for (const d of ['space', 'stars', 'play', 'me']) await expect(page.getByTestId(`door-${d}`)).toBeVisible()
  await shot(page, 'home')

  await openSpace(page)
  // let the camera finish flying in
  await page.waitForTimeout(4000)
  await shot(page, 'space')

  // no planet name is half hidden: every name tag shown is fully on top (the others wait, hidden).
  // Tags are checked 4 times a second while the planets move, so allow a moment to catch up.
  const covered = () => page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-label]')]
      .filter((el) => el.style.opacity !== '0' && el.getBoundingClientRect().width > 0)
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return [0.15, 0.5, 0.85].some((fx) => {
          const top = document.elementFromPoint(r.left + r.width * fx, r.top + r.height / 2)
          return !!top && !el.contains(top) && !top.contains(el) && top.tagName !== 'CANVAS'
        })
      })
      .map((el) => el.dataset.label),
  )
  await expect.poll(covered, { message: 'name tags under a panel', timeout: 3000 }).toEqual([])

  expect(errors, `page errors: ${errors.join(' | ')}`).toEqual([])
})
