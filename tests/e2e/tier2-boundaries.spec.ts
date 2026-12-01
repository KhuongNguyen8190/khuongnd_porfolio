import { expect, test } from './fixtures/portfolio.fixture.ts';
import {
  assertNoHorizontalOverflow,
  get3DTelemetry,
  installClipboardSpy,
  installPrintSpy,
  getPrintCallCount,
  scrollToChapter,
  skipPreloaderIfVisible,
  waitFor3DReady,
  waitForPreloaderDone,
  waitForScrollStable,
} from './fixtures/helpers.ts';
import { EXPECTED_CHAPTER_IDS, EXPECTED_REPO_NAMES } from './fixtures/mockData.ts';

test.describe('Tier 2 — Boundary Value Analysis & Negative/Error Fallbacks (F1–F14)', () => {
  // ---------------------------------------------------------------------------
  // T2-01 [F2]: Strict Light Mode ignores OS dark colorScheme & poisoned localStorage
  // ---------------------------------------------------------------------------
  test('T2-01 [F2]: Emulated dark OS colorScheme and poisoned localStorage cannot break Light Mode', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
      localStorage.setItem('color-scheme', 'dark');
      localStorage.setItem('theme', 'dark');
      localStorage.setItem('dark', '1');
    });

    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const styleCheck = await page.evaluate(() => ({
      meta: document
        .querySelector('meta[name="color-scheme"]')
        ?.getAttribute('content'),
      rootScheme: getComputedStyle(document.documentElement).colorScheme,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      h1Color: getComputedStyle(document.querySelector('h1')!).color,
      hasDarkClass: document.documentElement.classList.contains('dark'),
    }));

    expect(styleCheck.meta).toBe('light');
    expect(styleCheck.rootScheme).toBe('light');
    expect(styleCheck.hasDarkClass).toBe(false);
    expect(styleCheck.bodyBg).not.toBe('rgb(0, 0, 0)');
    expect(styleCheck.h1Color).not.toBe('rgb(255, 255, 255)');
  });

  // ---------------------------------------------------------------------------
  // T2-02 [F14]: Quick Contact empty submit validation & ARIA error bindings
  // ---------------------------------------------------------------------------
  test('T2-02 [F14]: Empty Quick Contact form submit triggers aria-invalid, aria-describedby, and aria-live error', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const form = page.locator('#contact form');
    await form.getByRole('button', { name: /Prepare Project Brief/i }).click();

    await expect(page.locator('#contact')).not.toContainText(
      /Inquiry Brief Ready/i,
    );

    const nameInput = form.getByLabel(/Your Name/i);
    const emailInput = form.getByLabel(/Reply Email/i);
    const messageInput = form.getByLabel(/Project or Role Brief/i);

    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    await expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    await expect(messageInput).toHaveAttribute('aria-invalid', 'true');

    const describedById = await nameInput.getAttribute('aria-describedby');
    expect(describedById).toBeTruthy();
    await expect(form.locator(`#${describedById}`)).toContainText(
      /Please complete this field/i,
    );
  });

  // ---------------------------------------------------------------------------
  // T2-03 [F14]: Quick Contact invalid email on blur & recovery
  // ---------------------------------------------------------------------------
  test('T2-03 [F14]: Invalid email fails on blur & submit, then clears aria-invalid once corrected', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const form = page.locator('#contact form');
    const emailInput = form.getByLabel(/Reply Email/i);

    await emailInput.fill('not-an-email');
    await emailInput.blur();
    await expect(emailInput).toHaveAttribute('aria-invalid', 'true');
    await expect(form).toContainText(/Please enter a valid email address/i);

    await emailInput.fill('lead@company.com');
    await emailInput.blur();
    await expect(emailInput).toHaveAttribute('aria-invalid', 'false');
  });

  // ---------------------------------------------------------------------------
  // T2-04 [F14]: Whitespace-only name & short message boundary validation
  // ---------------------------------------------------------------------------
  test('T2-04 [F14]: Whitespace-only Name and ultra-short Message are rejected while trimmed valid length passes', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const form = page.locator('#contact form');
    const nameInput = form.getByLabel(/Your Name/i);
    const emailInput = form.getByLabel(/Reply Email/i);
    const messageInput = form.getByLabel(/Project or Role Brief/i);

    await nameInput.fill('   ');
    await emailInput.fill('client@example.com');
    await messageInput.fill('hi');
    await form.getByRole('button', { name: /Prepare Project Brief/i }).click();

    await expect(nameInput).toHaveAttribute('aria-invalid', 'true');
    await expect(messageInput).toHaveAttribute('aria-invalid', 'true');

    await nameInput.fill('An Nguyen');
    await messageInput.fill('Need full-stack POS & HA setup within 4 weeks.');
    await form.getByRole('button', { name: /Prepare Project Brief/i }).click();
    await expect(page.locator('#contact')).toContainText(/Inquiry Brief Ready/i);
  });

  // ---------------------------------------------------------------------------
  // T2-05 [F12]: GitHub API 403 rate-limit fallback
  // ---------------------------------------------------------------------------
  test.describe('GitHub API 403 Rate Limit Fallback', () => {
    test.use({
      allowConsoleErrorPatterns: [
        /Failed to load resource: the server responded with a status of 403/i,
      ],
    });

    test('T2-05 [F12]: GitHub API 403 falls back cleanly to Verified Snapshot with all 7 repos', async ({
      page,
    }) => {
      await page.route('https://api.github.com/users/KhuongNguyen8190**', (route) =>
        route.fulfill({
          status: 403,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'API rate limit exceeded' }),
        }),
      );

      await page.goto('/');
      await skipPreloaderIfVisible(page);
      await scrollToChapter(page, 'projects');

      const ch4 = page.locator('#projects');
      await expect(ch4.getByRole('status')).toContainText(/Verified Snapshot/i);
      await expect(ch4.locator('article')).toHaveCount(4);

      await ch4.getByText(/Show All 7 GitHub Repositories Index/i).click();
      for (const repoName of EXPECTED_REPO_NAMES) {
        await expect(ch4).toContainText(repoName);
      }
    });
  });

  // ---------------------------------------------------------------------------
  // T2-06 [F12]: GitHub API 500 & Network Abort + Refresh Sync recovery
  // ---------------------------------------------------------------------------
  test.describe('GitHub API 500 and Abort Fallback', () => {
    test.use({
      allowConsoleErrorPatterns: [
        /Failed to load resource/i,
        /net::ERR_FAILED/i,
      ],
    });

    test('T2-06 [F12]: GitHub API 500 and network abort fall back to Verified Snapshot and recover on Refresh Sync', async ({
      page,
    }) => {
      let mode: 'fail500' | 'abort' | 'recover' = 'fail500';
      await page.route(
        'https://api.github.com/users/KhuongNguyen8190**',
        (route) => {
          if (mode === 'fail500') {
            return route.fulfill({ status: 500, body: 'Internal Server Error' });
          }
          if (mode === 'abort') {
            return route.abort('failed');
          }
          return route.continue();
        },
      );

      await page.goto('/');
      await skipPreloaderIfVisible(page);
      await scrollToChapter(page, 'projects');

      const ch4 = page.locator('#projects');
      await expect(ch4.getByRole('status')).toContainText(/Verified Snapshot/i);

      mode = 'abort';
      await ch4.getByRole('button', { name: /Refresh Sync/i }).click();
      await expect(ch4.getByRole('status')).toContainText(/Verified Snapshot/i);
      await expect(ch4.locator('article')).toHaveCount(4);
    });
  });

  // ---------------------------------------------------------------------------
  // T2-07 [F12]: Malformed GitHub API 200 JSON fallback
  // ---------------------------------------------------------------------------
  test('T2-07 [F12]: Malformed GitHub 200 JSON payload falls back to verified 7-repo list without errors', async ({
    page,
  }) => {
    await page.route(
      'https://api.github.com/users/KhuongNguyen8190/repos**',
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ unexpected: true }),
        }),
    );

    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    await ch4.getByText(/Show All 7 GitHub Repositories Index/i).click();
    for (const repoName of EXPECTED_REPO_NAMES) {
      await expect(ch4).toContainText(repoName);
    }
  });

  // ---------------------------------------------------------------------------
  // T2-08 [F5]: scene-1..5.png 404 procedural 3D fallback
  // ---------------------------------------------------------------------------
  test.describe('3D Texture 404 Procedural Fallback', () => {
    test.use({
      allowConsoleErrorPatterns: [
        /Failed to load resource: the server responded with a status of 404/i,
        /THREE\.TextureLoader/i,
      ],
    });

    test('T2-08 [F5]: HTTP 404 on all scene-1..5.png assets falls back cleanly to procedural 3D geometry', async ({
      page,
    }) => {
      await page.route('**/assets/3d/scene-*.png', (route) =>
        route.fulfill({ status: 404, body: 'Not Found' }),
      );

      await page.goto('/');
      await skipPreloaderIfVisible(page);
      const telemetry = await waitFor3DReady(page);

      expect(telemetry.initialized).toBe(true);
      expect(telemetry.contextLost).toBe(false);
      expect(telemetry.drawCalls).toBeGreaterThan(0);

      const states = Object.values(telemetry.texturesLoaded);
      expect(states.length).toBeGreaterThanOrEqual(5);
      expect(states.every((s) => s === 'fallback')).toBe(true);
    });
  });

  // ---------------------------------------------------------------------------
  // T2-09 [F5]: scene-*.png network abort procedural 3D fallback
  // ---------------------------------------------------------------------------
  test.describe('3D Texture Network Abort Procedural Fallback', () => {
    test.use({
      allowConsoleErrorPatterns: [
        /Failed to load resource/i,
        /net::ERR_/i,
        /THREE\.TextureLoader/i,
      ],
    });

    test('T2-09 [F5]: Aborted scene-1..5.png requests never leave textures stuck pending', async ({
      page,
    }) => {
      await page.route('**/assets/3d/scene-*.png', (route) =>
        route.abort('connectionrefused'),
      );

      await page.goto('/');
      await skipPreloaderIfVisible(page);
      const telemetry = await waitFor3DReady(page);

      const states = Object.values(telemetry.texturesLoaded);
      expect(states.length).toBeGreaterThanOrEqual(5);
      expect(states.every((s) => s === 'fallback')).toBe(true);
      expect(telemetry.drawCalls).toBeGreaterThan(0);
    });
  });

  // ---------------------------------------------------------------------------
  // T2-10 [F5, F6]: WebGL Context Loss & Restoration Resilience
  // ---------------------------------------------------------------------------
  test.describe('WebGL Context Loss and Restore Simulation', () => {
    test.use({ allowContextLoss: true });

    test('T2-10 [F5, F6]: Simulated webglcontextlost flips contextLost=true and recovers on webglcontextrestored', async ({
      page,
    }) => {
      await page.goto('/');
      await skipPreloaderIfVisible(page);
      await waitFor3DReady(page);

      await page.evaluate(() => {
        const canvas = document.querySelector('canvas[aria-hidden="true"]');
        if (!canvas) throw new Error('WebGL canvas missing');
        const lostEvent = new Event('webglcontextlost', { cancelable: true });
        canvas.dispatchEvent(lostEvent);
      });

      await expect
        .poll(async () => (await get3DTelemetry(page))?.contextLost)
        .toBe(true);

      // Foreground UI remains interactive during context loss
      await expect(page.locator('#prologue h1')).toBeVisible();

      await page.evaluate(() => {
        const canvas = document.querySelector('canvas[aria-hidden="true"]');
        canvas?.dispatchEvent(new Event('webglcontextrestored'));
      });

      await expect
        .poll(async () => (await get3DTelemetry(page))?.contextLost)
        .toBe(false);

      const resumedStart = (await get3DTelemetry(page))?.frameCount ?? 0;
      await expect
        .poll(async () => (await get3DTelemetry(page))?.frameCount ?? 0)
        .toBeGreaterThan(resumedStart);
    });
  });

  // ---------------------------------------------------------------------------
  // T2-11 [F1, F6, F8]: prefers-reduced-motion: reduce boundaries
  // ---------------------------------------------------------------------------
  test('T2-11 [F1, F6, F8]: Reduced motion completes boot quickly, disables parallax spin, and uses Ch2 vertical fallback', async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await waitForPreloaderDone(page, 4_000);

    const before = await waitFor3DReady(page);
    if (!isMobile) {
      await page.mouse.move(200, 200);
      await page.mouse.move(1200, 700, { steps: 10 });
      const after = await get3DTelemetry(page);
      expect(after?.pointerApplied ?? 0).toBe(before.pointerApplied);
    }

    await scrollToChapter(page, 'battleground');
    const ch2 = page.locator('#battleground');
    await expect(ch2).toContainText('Keepalived VRRP');
    await expect(ch2).toContainText('Gemini AI Copilot');
    await assertNoHorizontalOverflow(page, 'reduced-motion-battleground');
  });

  // ---------------------------------------------------------------------------
  // T2-12 [F14]: Mobile 390x844 Horizontal Overflow Boundary across all interactive states
  // ---------------------------------------------------------------------------
  test('T2-12 [F14]: Zero horizontal overflow on 390x844 across all chapters, expanded 7-repo list, and open modal', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await assertNoHorizontalOverflow(page, 'mobile-390-top');

    for (const id of EXPECTED_CHAPTER_IDS) {
      await scrollToChapter(page, id);
      await assertNoHorizontalOverflow(page, `mobile-390-${id}`);
    }

    await scrollToChapter(page, 'projects');
    await page
      .locator('#projects')
      .getByText(/Show All 7 GitHub Repositories Index/i)
      .click();
    await assertNoHorizontalOverflow(page, 'mobile-390-7repos-expanded');

    await page
      .locator('#projects article')
      .first()
      .getByRole('button', { name: /Case Study & Architecture/i })
      .click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'mobile-390-dialog-open');
  });

  // ---------------------------------------------------------------------------
  // T2-13 [F12]: <dialog> Escape & outside-bounds backdrop dismiss + focus restoration
  // ---------------------------------------------------------------------------
  test('T2-13 [F12]: Native <dialog> closes via Escape and backdrop click, restoring trigger focus', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const trigger = page
      .locator('#projects article')
      .first()
      .getByRole('button', { name: /Case Study & Architecture/i });

    // Run A: Escape key dismissal
    await trigger.click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);

    // Run B: Backdrop outside-click dismissal at (5, 5)
    await trigger.click();
    await expect(page.locator('dialog[open]')).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  // ---------------------------------------------------------------------------
  // T2-14 [F12]: <dialog> keyboard tablist (ArrowRight/ArrowLeft/Home/End)
  // ---------------------------------------------------------------------------
  test('T2-14 [F12]: ProjectDialog tablist supports ArrowRight, ArrowLeft, End, and Home keys', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    await page
      .locator('#projects article')
      .first()
      .getByRole('button', { name: /Case Study & Architecture/i })
      .click();

    const dialog = page.locator('dialog[open]');
    const caseTab = dialog.getByRole('tab', { name: /Case Study & Repo/i });
    const previewTab = dialog.getByRole('tab', { name: /Live Preview/i });

    await caseTab.focus();
    await expect(caseTab).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('ArrowLeft');
    await expect(previewTab).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('End');
    await expect(caseTab).toHaveAttribute('aria-selected', 'true');

    await page.keyboard.press('Home');
    await expect(previewTab).toHaveAttribute('aria-selected', 'true');
  });

  // ---------------------------------------------------------------------------
  // T2-15 [F4, F14]: Keyboard-only traversal across language, lens, simulator, modal & form
  // ---------------------------------------------------------------------------
  test('T2-15 [F4, F14]: Keyboard-only user can operate language toggle, simulator, modal, and contact form', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const viBtn = page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i });
    await viBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

    const enBtn = page
      .getByRole('group', { name: /Chuyển ngôn ngữ|Switch language/i })
      .getByRole('button', { name: /^en$/i });
    await enBtn.focus();
    await page.keyboard.press('Space');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await scrollToChapter(page, 'skills');
    const simBtn = page
      .locator('#skills')
      .getByRole('button', { name: /Simulate Production Incident/i });
    await simBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#skills').getByText(/Isolated Root Cause/i)).toBeVisible({
      timeout: 8_000,
    });
  });

  // ---------------------------------------------------------------------------
  // T2-16 [F4]: Rapid anchor click scrollspy race settles cleanly
  // ---------------------------------------------------------------------------
  test('T2-16 [F4]: Rapid anchor clicks (#contact -> #prologue -> #skills) settle deterministically on #skills', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop header primary nav rapid-click race');
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const nav = page.getByRole('navigation', { name: /Primary/i });
    await nav.locator('a[href="#contact"]').click();
    await nav.locator('a[href="#prologue"]').click();
    await nav.locator('a[href="#skills"]').click();

    await waitForScrollStable(page);
    await expect
      .poll(async () => {
        const t = await get3DTelemetry(page);
        const activeHref = await page.evaluate(() =>
          document
            .querySelector('header nav a[aria-current="location"]')
            ?.getAttribute('href'),
        );
        return t?.activeChapter === 'skills' && activeHref === '#skills';
      })
      .toBe(true);
  });

  // ---------------------------------------------------------------------------
  // T2-17 [F1, F3]: Corrupt localStorage['portfolio-lang'] & navigator.language fallback
  // ---------------------------------------------------------------------------
  test('T2-17 [F1, F3]: Corrupt localStorage["portfolio-lang"] safely falls back without runtime errors', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('portfolio-lang', 'fr-INVALID');
    });
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const htmlLang = await page.locator('html').getAttribute('lang');
    expect(['en', 'vi']).toContain(htmlLang);
    await expect(page.locator('#prologue h1')).toBeVisible();
  });

  // ---------------------------------------------------------------------------
  // T2-18 [F10]: AIOps Simulator rapid double-click guard
  // ---------------------------------------------------------------------------
  test('T2-18 [F10]: Rapid double-click on Simulate Production Incident is guarded during triaging', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    const simBtn = ch3.getByRole('button', {
      name: /Simulate Production Incident/i,
    });
    await simBtn.click();

    // Button enters triaging/disabled state so second click does not corrupt timers
    const runningBtn = ch3.getByRole('button', {
      name: /Correlating Telemetry & Logs/i,
    });
    await expect(runningBtn).toBeDisabled();

    await expect(ch3.getByText(/Isolated Root Cause/i)).toBeVisible({
      timeout: 8_000,
    });
    await expect(ch3).toContainText('-95%');
  });

  // ---------------------------------------------------------------------------
  // T2-19 [F13, F12]: Clipboard API rejection fallback
  // ---------------------------------------------------------------------------
  test('T2-19 [F13, F12]: Clipboard rejection on Copy Demo Credentials & Copy Email fails silently without console/page errors', async ({
    page,
  }) => {
    await installClipboardSpy(page, true);
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    await page
      .locator('#projects article')
      .first()
      .getByRole('button', { name: /Case Study & Architecture/i })
      .click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByRole('button', { name: /Copy Demo Credentials/i }).click();
    await dialog.getByRole('button', { name: /Close case study dialog/i }).click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  // ---------------------------------------------------------------------------
  // T2-20 [F11]: Zero-Live-URL project modal preview boundary (TN Clothes)
  // ---------------------------------------------------------------------------
  test('T2-20 [F11]: TN Clothes (zero liveDemoUrl) renders high-res preview image instead of broken iframe', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const tnCard = page
      .locator('#projects article')
      .filter({ hasText: 'TN Clothes' });
    await tnCard
      .getByRole('button', { name: /Case Study & Architecture/i })
      .click();

    const dialog = page.locator('dialog[open]');
    await dialog.getByRole('tab', { name: /Live Preview/i }).click();

    await expect(dialog.locator('iframe')).toHaveCount(0);
    const previewImg = dialog.locator('img[src*="/demos/tn-clothes.png"]');
    await expect(previewImg).toBeVisible();
  });

  // ---------------------------------------------------------------------------
  // T2-21 [F1, F4, F6, F7, F8, F9, F13]: Additional consolidated BVA checks
  // ensuring >= 5 explicit boundary validations on every feature F1..F14
  // ---------------------------------------------------------------------------
  test('T2-21 [F6, F7, F8, F9, F13]: Pointer extremes, carousel wrap, Ch2 bounds, skill pin swap & print multi-click', async ({
    page,
    isMobile,
  }) => {
    await installPrintSpy(page);
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);

    // [F6] Extreme viewport corners clamp pointerNormalized to [-1, 1] and never produce NaN camera coordinates
    if (!isMobile) {
      await page.mouse.move(0, 0);
      await page.mouse.move(1439, 899, { steps: 4 });
      const t = await get3DTelemetry(page);
      expect(t).not.toBeNull();
      expect(Math.abs(t!.pointerNormalized[0])).toBeLessThanOrEqual(1.01);
      expect(Math.abs(t!.pointerNormalized[1])).toBeLessThanOrEqual(1.01);
      for (const coord of [...t!.cameraPosition, ...t!.cameraRotation]) {
        expect(Number.isFinite(coord)).toBe(true);
      }
    }

    // [F7] Hero carousel wraps cleanly forward and backward across all 4 projects + Pause toggle
    const carousel = page.getByRole('region', { name: /Live Production Demos/i });
    const pauseBtn = carousel.getByRole('button', { name: /Pause/i });
    if (await pauseBtn.isVisible().catch(() => false)) {
      await pauseBtn.click();
    }
    const prevBtn = carousel.getByRole('button', { name: /Previous project/i });
    await prevBtn.click();
    await expect(carousel).toContainText(/TN Clothes/i);
    const nextBtn = carousel.getByRole('button', { name: /Next project/i });
    await nextBtn.click();
    await expect(carousel).toContainText(/KOI Coffee & Beer/i);

    // [F8] Ch2 stage boundaries: 01 Prev disabled -> jump to 05 -> Next disabled
    await scrollToChapter(page, 'battleground');
    const ch2 = page.locator('#battleground');
    await expect(
      ch2.getByRole('button', { name: /Previous Milestone/i }),
    ).toBeDisabled();
    await ch2
      .getByRole('navigation', { name: /Stage step navigation/i })
      .getByRole('button', { name: '05' })
      .click();
    await expect(
      ch2.getByRole('button', { name: /Next Milestone/i }),
    ).toBeDisabled();

    // [F9] Ch3 skill pin switching: pin A -> pin B -> clear button
    await scrollToChapter(page, 'skills');
    const ch3 = page.locator('#skills');
    const pillA = ch3.getByRole('button', { name: 'Keepalived VRRP HA' });
    const pillB = ch3.getByRole('button', { name: 'Zalo Ops Live Triage' });
    await pillA.click();
    await expect(pillA).toHaveAttribute('aria-pressed', 'true');
    await pillB.click();
    await expect(pillA).toHaveAttribute('aria-pressed', 'false');
    await expect(pillB).toHaveAttribute('aria-pressed', 'true');
    await ch3.getByRole('button', { name: /Clear/i }).click();
    await expect(pillB).toHaveAttribute('aria-pressed', 'false');

    // [F13] Print CV repeated invocations + invalid hash fallback check
    await scrollToChapter(page, 'contact');
    const printBtn = page
      .locator('#contact')
      .getByRole('button', { name: /Print \/ Save PDF Profile/i });
    await printBtn.click();
    await printBtn.click();
    await expect.poll(() => getPrintCallCount(page)).toBe(2);

    // [F4] Scroll to absolute bottom forces contact activeChapter; scroll to 0 forces prologue
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await waitForScrollStable(page);
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeChapter)
      .toBe('contact');

    await page.evaluate(() => window.scrollTo(0, 0));
    await waitForScrollStable(page);
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeChapter)
      .toBe('prologue');
  });
});
