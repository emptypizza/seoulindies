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
    command: 'npm run build && python3 -m http.server 41972 --bind 127.0.0.1 --directory _site',
    url: baseURL,
    stderr: 'ignore',
  },
});
