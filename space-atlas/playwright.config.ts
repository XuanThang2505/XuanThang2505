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
  use: {
    baseURL: 'http://localhost:4173/',
    trace: 'off',
    // software WebGL so the 3D scene draws on machines without a GPU
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] },
  },
  // Same screen size and touch as an iPad Pro 11, drawn at 1x: software WebGL at the real 2x
  // pixel density is too slow on CI runners, and the layout does not depend on it.
  projects: [
    { name: 'ipad-landscape', use: { ...devices['iPad Pro 11 landscape'], deviceScaleFactor: 1, browserName: 'chromium' } },
    { name: 'ipad-portrait', use: { ...devices['iPad Pro 11'], deviceScaleFactor: 1, browserName: 'chromium' } },
  ],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
