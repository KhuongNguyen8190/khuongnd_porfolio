import { expect, test } from './fixtures/portfolio.fixture.ts';
import {
  assertNoHorizontalOverflow,
  get3DTelemetry,
  navigateToChapterViaMenu,
  scrollToChapter,
  skipPreloaderIfVisible,
  waitFor3DReady,
  waitForPreloaderDone,
  waitForScrollStable,
} from './fixtures/helpers.ts';
import { EXPECTED_REPO_NAMES } from './fixtures/mockData.ts';

test.describe('Tier 3 — Pairwise Combinatorial Testing (16 Runs across Planes A–D)', () => {
  // ---------------------------------------------------------------------------
  // Plane A: Language (en, vi) x RoleLens (all, devops, fullstack, ops) x NavMode (scroll, click)
  // ---------------------------------------------------------------------------
  const PLANE_A_RUNS = [
    {
      id: 'T3-A1',
      lang: 'en' as const,
      lens: 'all' as const,
      lensBtn: /Full Overview/i,
      navMode: 'scroll' as const,
      expectedHero: /Junior Full-Stack Developer & DevOps Engineer/i,
    },
    {
      id: 'T3-A2',
      lang: 'en' as const,
      lens: 'devops' as const,
      lensBtn: /DevOps & Cloud Savings/i,
      navMode: 'click' as const,
      expectedHero: /Lean Linux Infrastructure, HA/i,
    },
    {
      id: 'T3-A3',
      lang: 'en' as const,
      lens: 'fullstack' as const,
      lensBtn: /Full-Stack Web & POS/i,
      navMode: 'scroll' as const,
      expectedHero: /Full-Stack Web & POS Developer/i,
    },
    {
      id: 'T3-A4',
      lang: 'en' as const,
      lens: 'ops' as const,
      lensBtn: /Ops, CSKH & Automation/i,
      navMode: 'click' as const,
      expectedHero: /Technical Operations, CSKH Automation/i,
    },
    {
      id: 'T3-A5',
      lang: 'vi' as const,
      lens: 'all' as const,
      lensBtn: /Tổng quan Hợp tác/i,
      navMode: 'click' as const,
      expectedHero: /Junior Developer & DevOps/i,
    },
    {
      id: 'T3-A6',
      lang: 'vi' as const,
      lens: 'devops' as const,
      lensBtn: /DevOps & Tiết kiệm Cloud/i,
      navMode: 'scroll' as const,
      expectedHero: /Tư Vấn Hạ Tầng Linux HA/i,
    },
    {
      id: 'T3-A7',
      lang: 'vi' as const,
      lens: 'fullstack' as const,
      lensBtn: /Web & POS Full-Stack/i,
      navMode: 'click' as const,
      expectedHero: /Lập Trình Viên Full-Stack/i,
    },
    {
      id: 'T3-A8',
      lang: 'vi' as const,
      lens: 'ops' as const,
      lensBtn: /Vận hành, CSKH & Tự động hóa/i,
      navMode: 'scroll' as const,
      expectedHero: /Vận Hành Hệ Thống, Tự Động Hóa CSKH/i,
    },
  ];

  for (const run of PLANE_A_RUNS) {
    test(`${run.id} [Plane A]: lang=${run.lang} x lens=${run.lens} x navMode=${run.navMode}`, async ({
      page,
      isMobile,
    }) => {
      await page.goto('/');
      await skipPreloaderIfVisible(page);
      await waitFor3DReady(page);

      if (run.lang === 'vi') {
        await page
          .getByRole('group', { name: /Switch language/i })
          .getByRole('button', { name: /^vi$/i })
          .click();
        await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
      }

      await page
        .getByRole('group', {
          name: /Client Need \/ Perspective|Nhu cầu dự án của bạn/i,
        })
        .getByRole('button', { name: run.lensBtn })
        .click();

      await expect(page.locator('#prologue')).toContainText(run.expectedHero);

      for (const target of ['battleground', 'skills', 'projects', 'contact'] as const) {
        if (run.navMode === 'click') {
          await navigateToChapterViaMenu(page, target, isMobile);
        } else {
          await scrollToChapter(page, target);
        }
        const t = await get3DTelemetry(page);
        expect(t?.activeChapter).toBe(target);
      }

      if (run.lang === 'vi') {
        expect(await page.locator('#contact').textContent()).toContain('Địa chỉ');
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Plane B: GitHub API State (live-200, snapshot-403) x Filter x ProjectDialog Tab
  // ---------------------------------------------------------------------------
  const PLANE_B_RUNS = [
    {
      id: 'T3-B1',
      ghStatus: 200 as const,
      filterBtn: /All Projects/i,
      expectedCount: 4,
      projectMatch: 'Gom Hang Order POS',
      targetTab: /Case Study & Repo/i,
      expectedDialogText: /gom_frontend/i,
    },
    {
      id: 'T3-B2',
      ghStatus: 403 as const,
      filterBtn: /Full-Stack & POS/i,
      expectedCount: 3,
      projectMatch: 'KOI Coffee & Beer',
      targetTab: /Live Preview/i,
      expectedDialogText: /admin \| 12345/i,
    },
    {
      id: 'T3-B3',
      ghStatus: 200 as const,
      filterBtn: /MarTech & Lead Gen/i,
      expectedCount: 1,
      projectMatch: 'Realme GT8 Pro',
      targetTab: /Live Preview/i,
      expectedDialogText: /Mobile 390px/i,
    },
    {
      id: 'T3-B4',
      ghStatus: 403 as const,
      filterBtn: /All Projects/i,
      expectedCount: 4,
      projectMatch: 'TN Clothes',
      targetTab: /Case Study & Repo/i,
      expectedDialogText: /clothe_shop_backend/i,
    },
  ];

  for (const run of PLANE_B_RUNS) {
    test.describe(`${run.id} [Plane B]`, () => {
      test.use({
        allowConsoleErrorPatterns:
          run.ghStatus === 403
            ? [
                /Failed to load resource: the server responded with a status of 403/i,
              ]
            : [],
      });

      test(`${run.id}: ghStatus=${run.ghStatus} x filter=${run.filterBtn.source} x tab=${run.targetTab.source}`, async ({
        page,
      }) => {
        if (run.ghStatus === 403) {
          await page.route(
            'https://api.github.com/users/KhuongNguyen8190**',
            (route) =>
              route.fulfill({
                status: 403,
                contentType: 'application/json',
                body: '{"message":"rate limit"}',
              }),
          );
        }

        await page.goto('/');
        await skipPreloaderIfVisible(page);
        await scrollToChapter(page, 'projects');

        const ch4 = page.locator('#projects');
        await expect(ch4.getByRole('status')).toContainText(
          run.ghStatus === 200 ? /Live GitHub API/i : /Verified Snapshot/i,
        );

        await ch4
          .getByRole('group', { name: /Filter projects/i })
          .getByRole('button', { name: run.filterBtn })
          .click();
        await expect(ch4.locator('article')).toHaveCount(run.expectedCount);

        const card = ch4
          .locator('article')
          .filter({ hasText: run.projectMatch });
        await card
          .getByRole('button', { name: /Case Study & Architecture/i })
          .click();

        const dialog = page.locator('dialog[open]');
        await expect(dialog).toBeVisible();
        await dialog.getByRole('tab', { name: run.targetTab }).click();
        await expect(dialog).toContainText(run.expectedDialogText);
        await page.keyboard.press('Escape');
        await expect(page.locator('dialog[open]')).toHaveCount(0);

        if (run.id === 'T3-B4') {
          await ch4.getByText(/Show All 7 GitHub Repositories Index/i).click();
          for (const repo of EXPECTED_REPO_NAMES) {
            await expect(ch4).toContainText(repo);
          }
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Plane C: AIOps Simulator Phase x Ch3 Scroll Visibility x Desktop Pointer Move
  // ---------------------------------------------------------------------------
  test('T3-C1 [Plane C]: Simulator idle -> resolved x Ch3 skill-constellation x active desktop pointer parallax', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);
    await scrollToChapter(page, 'skills');

    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene)
      .toBe('skill-constellation');

    const before = await get3DTelemetry(page);
    if (!isMobile) {
      await page.mouse.move(220, 320);
      await page.mouse.move(1180, 640, { steps: 10 });
      await expect
        .poll(async () => (await get3DTelemetry(page))?.pointerApplied ?? 0)
        .toBeGreaterThan(before?.pointerApplied ?? 0);
    }

    const ch3 = page.locator('#skills');
    await ch3
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();
    await expect(ch3.getByText(/Isolated Root Cause/i)).toBeVisible({
      timeout: 8_000,
    });
    await expect(ch3).toContainText('-95%');
  });

  test('T3-C2 [Plane C]: Simulator resolved -> scroll away to #projects -> return & Reset Simulation', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    await ch3
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();
    await expect(ch3.getByText(/Isolated Root Cause/i)).toBeVisible({
      timeout: 8_000,
    });

    await scrollToChapter(page, 'projects');
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene)
      .toBe('none');

    await scrollToChapter(page, 'skills');
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene)
      .toBe('skill-constellation');

    await ch3.getByRole('button', { name: /Reset Simulation/i }).click();
    await expect(
      ch3.getByRole('button', { name: /Simulate Production Incident/i }),
    ).toBeEnabled();
  });

  // ---------------------------------------------------------------------------
  // Plane D: Reduced Motion x Viewport (1440x900, 390x844) x Preloader (skip, wait)
  // ---------------------------------------------------------------------------
  const PLANE_D_RUNS = [
    {
      id: 'T3-D1',
      reducedMotion: 'reduce' as const,
      viewport: { width: 1440, height: 900 },
      preloader: 'skip' as const,
    },
    {
      id: 'T3-D2',
      reducedMotion: 'reduce' as const,
      viewport: { width: 390, height: 844 },
      preloader: 'wait' as const,
    },
    {
      id: 'T3-D3',
      reducedMotion: 'no-preference' as const,
      viewport: { width: 390, height: 844 },
      preloader: 'skip' as const,
    },
    {
      id: 'T3-D4',
      reducedMotion: 'no-preference' as const,
      viewport: { width: 1440, height: 900 },
      preloader: 'wait' as const,
    },
  ];

  for (const run of PLANE_D_RUNS) {
    test(`${run.id} [Plane D]: reducedMotion=${run.reducedMotion} x ${run.viewport.width}x${run.viewport.height} x preloader=${run.preloader}`, async ({
      page,
    }) => {
      await page.setViewportSize(run.viewport);
      await page.emulateMedia({ reducedMotion: run.reducedMotion });
      await page.goto('/');

      if (run.preloader === 'skip') {
        await skipPreloaderIfVisible(page);
      } else {
        await waitForPreloaderDone(page);
      }

      const telemetry = await waitFor3DReady(page);
      expect(telemetry.initialized).toBe(true);
      expect(telemetry.contextLost).toBe(false);

      await scrollToChapter(page, 'battleground');
      await waitForScrollStable(page);
      await assertNoHorizontalOverflow(page, run.id);

      await scrollToChapter(page, 'contact');
      await assertNoHorizontalOverflow(page, `${run.id}-contact`);
    });
  }
});
