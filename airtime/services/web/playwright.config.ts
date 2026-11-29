import { defineConfig } from '@playwright/test'

// Visits every page of the mock build (pnpm build:mock) at desktop and phone sizes.
const port = Number(process.env.E2E_PORT ?? 18080)

export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 180_000,
  reporter: 'line',
  use: { baseURL: `http://127.0.0.1:${port}`, colorScheme: 'light' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: `pnpm exec vite preview --outDir dist-mock --port ${port} --strictPort`,
    env: { VITE_MOCK: '1' },
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
})
