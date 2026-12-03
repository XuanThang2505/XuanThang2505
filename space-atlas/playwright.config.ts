import { defineConfig, devices } from '@playwright/test'

/**
 * Smoke tests on the iPad screen sizes the app is made for.
 * Run `npm run build` first: the tests open the built app with `vite preview`.
 */
export default defineConfig({
  testDir: './e2e',
  outputDir: './e2e/results',
  // GitHub runners draw WebGL in software on 2 CPUs: one test at a time, with room to spare
  timeout: process.env.CI ? 120_000 : 60_000,
  workers: process.env.CI ? 1 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'e2e/report' }]] : 'list',
  globalTimeout: process.env.CI ? 18 * 60_000 : undefined,
  use: {
    baseURL: 'http://localhost:4173/',
    // On CI the app starts in battery-saver mode (the parents' setting: 1x resolution, no glow,
    // 24 fps) with music off, so software WebGL keeps up. On the iPad nothing changes.
    storageState: process.env.CI
      ? {
          cookies: [],
          origins: [
            {
              origin: 'http://localhost:4173',
              localStorage: [{ name: 'space-atlas-settings', value: JSON.stringify({ saver: true, music: false }) }],
            },
          ],
        }
      : undefined,
    trace: 'off',
    // The service worker saves the whole app (13 MB) for offline use on first start. That is for
    // the iPad, not for the tests: it made every test wait on GitHub's slower disks.
    serviceWorkers: 'block',
    // Software WebGL so the 3D scene draws on machines without a GPU. The page itself is composited
    // on the CPU: on GitHub's runners, compositing through the software GPU stalled every click
    // and screenshot for up to a minute even on the 2D home screen.
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing', '--autoplay-policy=no-user-gesture-required'],
    },
  },
  // Same screen size and touch as an iPad Pro 11, drawn at 1x: software WebGL at the real 2x
  // pixel density is too slow on CI runners, and the layout does not depend on it.
  projects: [
    { name: 'ipad-landscape', use: { ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1, browserName: 'chromium' } },
    // On CI the upright iPad only opens the app and the 3D scene: the games are the same in both
    // directions, and running them twice in software WebGL doubles a 10-minute job.
    {
      name: 'ipad-portrait',
      use: { ...devices['iPad Pro 11'], deviceScaleFactor: 1, browserName: 'chromium' },
      ...(process.env.CI ? { testMatch: /smoke\.spec\.ts/ } : {}),
    },
  ],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
