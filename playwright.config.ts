import { defineConfig, devices } from '@playwright/test';

// End-to-end tests run against the production build, service worker included.
export default defineConfig({
  testDir: './e2e',
  // "github" turns failures into annotations on the CI run.
  reporter: [['list'], ['github']],
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:4173' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
  },
});
