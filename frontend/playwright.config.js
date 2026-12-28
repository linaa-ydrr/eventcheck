import { defineConfig, devices } from '@playwright/test';

// Lancer d'abord l'API (port 8000) et le frontend (port 5173), sur une base de développement.
export default defineConfig({
  testDir: './e2e',
  use: { baseURL: 'http://localhost:5173', locale: 'fr-FR', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'mobile',
      // PW_CHANNEL=chrome utilise le Chrome déjà installé sur l'ordinateur.
      use: { ...devices['Pixel 7'], channel: process.env.PW_CHANNEL },
    },
  ],
});
