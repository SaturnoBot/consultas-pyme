import { defineConfig } from '@playwright/test';

// Pruebas de la página, con el servidor de Apps Script simulado. Son las que corre GitHub Actions.
// Las del servidor real van aparte: playwright.api.config.mjs (npm run test:api).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30000,
  use: { baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'node tests/servidor-local.mjs',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
