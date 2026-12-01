import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { GITHUB_PROFILE_MOCK, GITHUB_REPOS_7_MOCK } from './mockData.ts';

const AVATAR_FILE_PATH = path.resolve(process.cwd(), 'public/images/avatar.jpg');
const AVATAR_BUFFER = fs.existsSync(AVATAR_FILE_PATH)
  ? fs.readFileSync(AVATAR_FILE_PATH)
  : Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    );

export interface PortfolioTestOptions {
  allowConsoleErrorPatterns: RegExp[];
  allowPageErrorPatterns: RegExp[];
  allowContextLoss: boolean;
}

export const test = base.extend<PortfolioTestOptions>({
  allowConsoleErrorPatterns: [[], { option: true }],
  allowPageErrorPatterns: [[], { option: true }],
  allowContextLoss: [false, { option: true }],

  page: async (
    { page, allowConsoleErrorPatterns, allowPageErrorPatterns, allowContextLoss },
    provide,
  ) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err.message || String(err));
    });

    // Offline-safe stubs for Google Fonts & GitHub avatars
    await page.route('https://fonts.googleapis.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'text/css; charset=utf-8',
        body: '/* mocked offline font css */',
      }),
    );

    await page.route('https://fonts.gstatic.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'font/woff2',
        body: Buffer.alloc(0),
      }),
    );

    await page.route('https://avatars.githubusercontent.com/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'image/jpeg',
        body: AVATAR_BUFFER,
      }),
    );

    // Deterministic default GitHub API interception (tests may override with page.route)
    await page.route('https://api.github.com/users/KhuongNguyen8190**', (route) => {
      const url = route.request().url();
      if (url.includes('/repos')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify(GITHUB_REPOS_7_MOCK),
        });
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify(GITHUB_PROFILE_MOCK),
      });
    });

    await provide(page);

    const unexpectedPageErrors = pageErrors.filter(
      (msg) => !allowPageErrorPatterns.some((pattern) => pattern.test(msg)),
    );
    expect(
      unexpectedPageErrors,
      `Unexpected uncaught page errors: ${unexpectedPageErrors.join(' | ')}`,
    ).toEqual([]);

    const unexpectedConsoleErrors = consoleErrors.filter(
      (msg) => !allowConsoleErrorPatterns.some((pattern) => pattern.test(msg)),
    );
    expect(
      unexpectedConsoleErrors,
      `Unexpected console.error messages: ${unexpectedConsoleErrors.join(' | ')}`,
    ).toEqual([]);

    if (!allowContextLoss) {
      const telemetryContextLost = await page
        .evaluate(
          () =>
            (
              window as unknown as {
                __PORTFOLIO_3D__?: { contextLost?: boolean };
              }
            ).__PORTFOLIO_3D__?.contextLost ?? false,
        )
        .catch(() => false);
      expect(
        telemetryContextLost,
        'WebGL context must not be lost during normal test execution',
      ).toBe(false);
    }
  },
});

export { expect };
