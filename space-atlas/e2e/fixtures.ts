import { test as base, expect } from '@playwright/test'

/**
 * Every test gets its own fresh browser. On GitHub's runners WebGL runs in software, and a
 * browser that already drew one 3D scene stayed busy long after its page closed, so the next
 * test's taps hung. A new browser per test costs about half a second.
 */
export const test = base.extend({
  context: async ({ playwright, browserName, launchOptions, viewport, deviceScaleFactor, isMobile, hasTouch, userAgent, storageState, serviceWorkers, baseURL }, use) => {
    const browser = await playwright[browserName].launch(launchOptions)
    const context = await browser.newContext({ viewport, deviceScaleFactor, isMobile, hasTouch, userAgent, storageState, serviceWorkers, baseURL })
    await use(context)
    await context.close()
    await browser.close()
  },
})
export { expect }
