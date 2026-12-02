import { defineConfig } from '@playwright/test';

// Pruebas contra la copia de prueba en Google (IA falsa, sin mails). Se corren a mano, no en GitHub Actions.
export default defineConfig({
  testDir: 'tests/api',
  timeout: 90000,
  workers: 1,
});
