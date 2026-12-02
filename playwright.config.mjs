import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  testMatch: ['e2e/**/*.spec.js', 'api/**/*.spec.js'],
  timeout: 30000,
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'node tests/servidor-local.mjs',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
