import { chromium, defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const CHROMIUM_WEBGL_ARGS: string[] = [
  '--enable-webgl',
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--no-sandbox',
];

const useChromeChannel = !fs.existsSync(chromium.executablePath());
const hasPlaywrightFfmpeg = (() => {
  try {
    const browsersJsonPath = path.resolve(
      process.cwd(),
      'node_modules/playwright-core/browsers.json',
    );
    const browsersData = JSON.parse(
      fs.readFileSync(browsersJsonPath, 'utf8'),
    ) as { browsers?: Array<{ name?: string; revision?: string }> };
    const ffmpegRev = browsersData.browsers?.find(
      (b) => b.name === 'ffmpeg',
    )?.revision;
    if (!ffmpegRev) {
      return false;
    }
    const msPlaywrightDir = path.resolve(
      chromium.executablePath(),
      '..',
      '..',
      '..',
    );
    return fs.existsSync(path.join(msPlaywrightDir, `ffmpeg-${ffmpegRev}`));
  } catch {
    return false;
  }
})();

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 2,
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: hasPlaywrightFfmpeg ? 'retain-on-failure' : 'off',
    actionTimeout: 10_000,
    navigationTimeout: 20_000,
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
        hasTouch: false,
        launchOptions: {
          channel: useChromeChannel ? 'chrome' : undefined,
          args: CHROMIUM_WEBGL_ARGS,
        },
      },
    },
    {
      name: 'mobile-chromium',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        launchOptions: {
          channel: useChromeChannel ? 'chrome' : undefined,
          args: CHROMIUM_WEBGL_ARGS,
        },
      },
    },
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
