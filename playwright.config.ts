import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4387', reducedMotion: 'reduce' },
  webServer: [
    {
      command: 'node scripts/astro.mjs preview --host 127.0.0.1 --port 4387',
      url: 'http://127.0.0.1:4387',
      reuseExistingServer: false,
    },
    {
      command:
        'node node_modules/vite/bin/vite.js studio --host 127.0.0.1 --port 5197 --strictPort',
      url: 'http://127.0.0.1:5197',
      reuseExistingServer: false,
    },
  ],
})
