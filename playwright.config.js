const { defineConfig } = require('@playwright/test');
const baseURL = process.env.SITE_URL || 'http://127.0.0.1:41972/seoulindies/';

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60000,
  workers: 3,
  reporter: 'list',
  use: { baseURL, locale: 'ko-KR', reducedMotion: 'reduce', screenshot: 'only-on-failure' },
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
    name: browserName, use: { browserName },
  })),
  webServer: process.env.SITE_URL ? undefined : {
    command: 'npm run build && python3 scripts/serve_tests.py 41972',
    url: baseURL,
    stderr: 'ignore',
  },
});
