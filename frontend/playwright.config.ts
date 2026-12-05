import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:3100', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL } }],
  // Starts a seeded in-memory API and the production build of the frontend (run `npm run build` first).
  webServer: [
    { command: 'node src/server.js', cwd: '../backend', url: 'http://localhost:4100/health', env: { PORT: '4100', DATABASE_FILE: ':memory:' } },
    { command: 'npx next start -p 3100', url: 'http://localhost:3100/login', env: { API_URL: 'http://localhost:4100' } },
  ],
});
