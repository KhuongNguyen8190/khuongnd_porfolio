import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { GITHUB_PROFILE_MOCK, GITHUB_REPOS_7_MOCK } from './fixtures/mockData.ts';

const SCREENSHOT_DIR =
  'C:/Users/ASUS/.gemini/antigravity/brain/56299011-92ee-46cc-8af8-ba6ff762e218/scratch/qa';

const AVATAR_FILE_PATH = path.resolve(process.cwd(), 'public/images/avatar.jpg');
const AVATAR_BUFFER = fs.existsSync(AVATAR_FILE_PATH)
  ? fs.readFileSync(AVATAR_FILE_PATH)
  : Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
      'base64',
    );

function screenshotPath(filename: string): string {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  return path.join(SCREENSHOT_DIR, filename);
}

async function setupDeterministicRoutes(page: Page): Promise<void> {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/css; charset=utf-8',
      body: '/* stubbed offline google fonts */',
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
}

async function waitForStartReadyAndEnter(
  page: Page,
  captureBootPath?: string,
): Promise<void> {
  const startBtn = page.locator('[data-testid="boot-preloader"] button').first();
  await expect(startBtn).toBeVisible({ timeout: 15_000 });
  await expect(startBtn).toBeEnabled({ timeout: 30_000 });

  await expect
    .poll(
      () =>
        page.evaluate(() =>
          Boolean(
            (window as Window & { __HERO_CAR_READY__?: boolean }).__HERO_CAR_READY__,
          ),
        ),
      { timeout: 10_000, intervals: [200, 350] },
    )
    .toBe(true);

  if (captureBootPath) {
    await page.screenshot({ path: screenshotPath(captureBootPath), animations: 'allow' });
  }

  // Sample root backgrounds during Start dismissal to guarantee zero white flash
  await page.evaluate(() => {
    const samples: Array<{ htmlBg: string; bodyBg: string }> = [];
    (window as Window & { __WHITE_FLASH_CHECK__?: typeof samples }).__WHITE_FLASH_CHECK__ =
      samples;
    let count = 0;
    const sample = () => {
      samples.push({
        htmlBg: getComputedStyle(document.documentElement).backgroundColor,
        bodyBg: getComputedStyle(document.body).backgroundColor,
      });
      count += 1;
      if (count < 16) window.requestAnimationFrame(sample);
    };
    window.requestAnimationFrame(sample);
  });

  await startBtn.click();

  await expect(page.locator('[data-testid="boot-preloader"]')).toHaveCount(0, {
    timeout: 20_000,
  });
  await page.waitForTimeout(250);

  const flashSamples = await page.evaluate(
    () =>
      (
        window as Window & {
          __WHITE_FLASH_CHECK__?: Array<{ htmlBg: string; bodyBg: string }>;
        }
      ).__WHITE_FLASH_CHECK__ ?? [],
  );
  for (const s of flashSamples) {
    expect(s.htmlBg).not.toBe('rgb(255, 255, 255)');
    expect(s.bodyBg).not.toBe('rgb(255, 255, 255)');
  }
}

async function seekActAndWait(
  page: Page,
  actIndex: number,
  localProgress: number,
): Promise<void> {
  await page.evaluate(
    ({ idx, lp }) => {
      const w = window as Window & {
        __PORTFOLIO_TIMELINE__?: {
          seekActLocal: (a: number, l: number, immediate?: boolean) => void;
        };
      };
      w.__PORTFOLIO_TIMELINE__?.seekActLocal(idx, lp, true);
    },
    { idx: actIndex, lp: localProgress },
  );
  // Allow 3D stage smoothing + DOM rAF choreographer to settle completely
  await page.waitForTimeout(1000);
}

test.use({ channel: 'chrome', trace: 'off', video: 'off' });

test.describe('Refined Original 5-Act 3D Experience & Extended Scroll', () => {
  test.setTimeout(150_000);

  test('01 · Office HQ Start Gate, Zero White Flash, Settled Dwell & Extended Scroll Span', async ({
    page,
    isMobile,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await setupDeterministicRoutes(page);
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    const prefix = isMobile ? 'mobile' : 'desktop';
    await waitForStartReadyAndEnter(page, `${prefix}-00-boot-office-hq.png`);

    // Verify Prologue (Ferrari SF90) at Settled Dwell (0.70): visible=1, Battleground invisible
    await seekActAndWait(page, 0, 0.7);
    const prologueState = await page.evaluate(() => {
      const hosts = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter-id]'));
      return hosts.map((h) => ({
        id: h.dataset.chapterId,
        opacity: getComputedStyle(h).opacity,
        visibility: getComputedStyle(h).visibility,
      }));
    });
    expect(prologueState[0]).toEqual({ id: 'prologue', opacity: '1', visibility: 'visible' });
    expect(prologueState[1]?.opacity).toBe('0');
    await page.screenshot({
      path: screenshotPath(`${prefix}-01-hero-ferrari-dwell.png`),
      animations: 'allow',
    });

    // Verify Act 02 Battleground NOC Desktop Establishing Shot (0.08): full desk visible BEFORE zoom
    await seekActAndWait(page, 1, 0.08);
    await page.screenshot({
      path: screenshotPath(`${prefix}-02a-noc-establishing.png`),
      animations: 'allow',
    });

    // Verify Act 02 Battleground Settled Dwell (0.78): all 3 pillars visible & Act 03 still hidden
    await seekActAndWait(page, 1, 0.78);
    const bgState = await page.evaluate(() => {
      const h1 = document.querySelector<HTMLElement>('[data-chapter-id="battleground"]');
      const h2 = document.querySelector<HTMLElement>('[data-chapter-id="skills"]');
      return {
        bgOpacity: h1 ? getComputedStyle(h1).opacity : '',
        skillsOpacity: h2 ? getComputedStyle(h2).opacity : '',
      };
    });
    expect(bgState.bgOpacity).toBe('1');
    expect(bgState.skillsOpacity).toBe('0');
    await page.screenshot({
      path: screenshotPath(`${prefix}-02b-noc-dwell.png`),
      animations: 'allow',
    });

    // Verify Act 03 Skills Rocket Launch (0.14) and Layer-7 AI Dwell (0.84)
    await seekActAndWait(page, 2, 0.14);
    await page.screenshot({
      path: screenshotPath(`${prefix}-03a-rocket-liftoff.png`),
      animations: 'allow',
    });

    await seekActAndWait(page, 2, 0.84);
    const skillsText = await page.evaluate(() => document.body.innerText);
    expect(skillsText.toLowerCase()).not.toContain('tiktok');
    expect(skillsText).toMatch(/dưới 1 phút|<1m/i);
    expect(skillsText).toMatch(/Hỗ Trợ AI Coding|AI Coding Workflow/i);
    await page.screenshot({
      path: screenshotPath(`${prefix}-03b-skills-ai-dwell.png`),
      animations: 'allow',
    });

    // Verify Act 04 Projects Airliner/Cruise Ship Dwell (0.88) & Act 05 strictly hidden
    await seekActAndWait(page, 3, 0.88);
    const projState = await page.evaluate(() => {
      const pHost = document.querySelector<HTMLElement>('[data-chapter-id="projects"]');
      const cHost = document.querySelector<HTMLElement>('[data-chapter-id="contact"]');
      return {
        projOpacity: pHost ? getComputedStyle(pHost).opacity : '',
        contactOpacity: cHost ? getComputedStyle(cHost).opacity : '',
      };
    });
    expect(projState.projOpacity).toBe('1');
    expect(projState.contactOpacity).toBe('0');
    await page.screenshot({
      path: screenshotPath(`${prefix}-04-projects-cruise-dwell.png`),
      animations: 'allow',
    });

    // Verify Act 05 Contact Chess + Sofa Lounge Settled Dwell (0.90)
    await seekActAndWait(page, 4, 0.9);
    await page.screenshot({
      path: screenshotPath(`${prefix}-05-contact-sofa-dwell.png`),
      animations: 'allow',
    });

    // Verify extended scroll span (~24000px wheel travel): 1200px wheel advances cleanly by ~0.05 globalProgress
    await seekActAndWait(page, 0, 0.0);
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(450);
    const afterWheel = await page.evaluate(() => {
      const w = window as Window & {
        __PORTFOLIO_TIMELINE__?: { getState: () => { targetGlobalProgress: number } };
      };
      return w.__PORTFOLIO_TIMELINE__?.getState().targetGlobalProgress ?? 0;
    });
    expect(afterWheel).toBeCloseTo(0.05, 2);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
