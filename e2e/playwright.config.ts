import { defineConfig, devices } from '@playwright/test';

// Exercise the deployed SSR paths in CI without the Next development overlay
// covering touch targets. Local runs can still reuse a running dev server.
const production = !!process.env.CI || process.env.PUBGOLF_E2E_PRODUCTION === '1';
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:8080';
const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:3000';

function portFor(address: string): string {
  const url = new URL(address);
  return url.port || (url.protocol === 'https:' ? '443' : '80');
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: process.env.CI ? 'github' : 'html',

  use: {
    baseURL: FRONTEND_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],

  webServer: [
    {
      command: 'cd ../apps/backend && DATABASE_PATH=build/e2e.db go run ./cmd/pubgolf',
      env: {
        ...process.env,
        PORT: portFor(BACKEND_URL),
        ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS ?? new URL(FRONTEND_URL).origin,
      },
      url: `${BACKEND_URL}/actuator/health`,
      timeout: 120000,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: production
        ? 'cd ../apps/frontend && bun run build && cp -R public .next/standalone/ && cp -R .next/static .next/standalone/.next/ && node .next/standalone/server.js'
        : 'cd ../apps/frontend && bun run dev',
      env: {
        ...process.env,
        PORT: portFor(FRONTEND_URL),
        HOSTNAME: new URL(FRONTEND_URL).hostname,
        API_SERVER_URL: BACKEND_URL,
        NEXT_PUBLIC_API_URL: BACKEND_URL,
        PUBGOLF_E2E: '1',
      },
      url: FRONTEND_URL,
      stdout: 'pipe',
      timeout: production ? 240000 : 60000,
      reuseExistingServer: !production,
    },
  ],
});
