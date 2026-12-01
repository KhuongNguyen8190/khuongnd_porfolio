import { expect, test } from './fixtures/portfolio.fixture.ts';
import {
  assertNoHorizontalOverflow,
  get3DTelemetry,
  getCopiedClipboardText,
  getPrintCallCount,
  installClipboardSpy,
  installPrintSpy,
  navigateToChapterViaMenu,
  scrollToChapter,
  skipPreloaderIfVisible,
  waitFor3DReady,
  waitForPreloaderDone,
  waitForScrollStable,
} from './fixtures/helpers.ts';
import {
  EXCLUDED_REPO_NAMES,
  EXPECTED_REPO_NAMES,
  R4_FORBIDDEN_REGEX,
} from './fixtures/mockData.ts';

test.describe('Tier 4 — Real-World Hiring & Freelance Client Journeys (T4-01..T4-08)', () => {
  test('T4-01: Desktop DevOps Hiring Lead full evaluation (EN)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop 1440x900 DevOps hiring lead journey');
    await installClipboardSpy(page);
    await page.goto('/');
    await waitForPreloaderDone(page);
    await waitFor3DReady(page);

    await expect(page.getByRole('banner')).toContainText(
      'Junior Developer / DevOps',
    );
    await expect(
      page.getByRole('button', { name: /theme|dark mode/i }),
    ).toHaveCount(0);

    await page
      .getByRole('group', { name: /Client Need \/ Perspective/i })
      .getByRole('button', { name: /DevOps & Cloud Savings/i })
      .click();
    await expect(page.locator('#prologue')).toContainText('29+');
    await expect(page.locator('#prologue')).toContainText('99.9%');
    await expect(page.locator('#prologue')).toContainText('87,000+');
    await expect(page.locator('#prologue')).toContainText('16,700 → 0');

    await navigateToChapterViaMenu(page, 'battleground', false);
    const ch2 = page.locator('#battleground');
    await expect(ch2).toContainText('05/2026 – 11/2026');
    await expect(ch2).toContainText('192.168.2.200');
    await expect(ch2).toContainText('CVE-2026-109618/19');

    await navigateToChapterViaMenu(page, 'skills', false);
    await page
      .locator('#skills')
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();
    await expect(
      page.locator('#skills').getByText(/Isolated Root Cause/i),
    ).toBeVisible({ timeout: 8_000 });
    await expect(page.locator('#skills')).toContainText(/<\s*10s/i);

    await navigateToChapterViaMenu(page, 'contact', false);
    await expect(page.locator('#contact')).toContainText('UIT');
    await expect(page.locator('#contact')).toContainText('2025 – 2027');
    await expect(page.locator('#contact')).toContainText('GPA 8.0/10');
    await page
      .locator('#contact')
      .getByRole('button', { name: /Copy Email to Send Offer/i })
      .click();
    await expect.poll(() => getCopiedClipboardText(page)).toBe(
      'ngkhg8190@gmail.com',
    );
  });

  test('T4-02: Desktop Freelance POS / Web Client inspection & inquiry (VI)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop 1440x900 VI freelance POS client journey');
    await installClipboardSpy(page);
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    expect(await page.evaluate(() => document.body.innerText)).not.toMatch(
      R4_FORBIDDEN_REGEX,
    );

    await page
      .getByRole('group', { name: /Nhu cầu dự án của bạn/i })
      .getByRole('button', { name: /Web & POS Full-Stack/i })
      .click();

    await navigateToChapterViaMenu(page, 'projects', false);
    const ch4 = page.locator('#projects');
    await ch4
      .getByRole('group', { name: /Lọc dự án/i })
      .getByRole('button', { name: /Hệ thống Full-Stack & POS/i })
      .click();
    await expect(ch4.locator('article')).toHaveCount(3);

    const koiCard = ch4
      .locator('article')
      .filter({ hasText: 'KOI Coffee & Beer' });
    const koiLiveLink = koiCard.locator('a[target="_blank"]').first();
    await expect(koiLiveLink).toHaveAttribute('rel', /noopener/);

    await koiCard
      .getByRole('button', { name: /Xem Chi Tiết Kiến Trúc/i })
      .click();
    const dialog = page.locator('dialog[open]');
    await dialog.getByRole('button', { name: /Sao Chép Tài Khoản/i }).click();
    await expect.poll(() => getCopiedClipboardText(page)).toContain(
      'admin | 12345',
    );
    await dialog.getByRole('tab', { name: /Xem Trước Trực Tiếp/i }).click();
    await dialog.getByRole('button', { name: /Di động 390px/i }).click();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);

    await navigateToChapterViaMenu(page, 'contact', false);
    expect(await page.locator('#contact').textContent()).toContain('Địa chỉ');
    const form = page.locator('#contact form');
    await form.getByLabel(/Tên của bạn/i).fill('Chị Lan - Chuỗi F&B');
    await form.getByLabel(/Email phản hồi/i).fill('lan@fbshop.vn');
    await form.getByLabel(/Hạng mục quan tâm/i).selectOption('fullstack');
    await form
      .getByLabel(/Mô tả ngắn yêu cầu/i)
      .fill('Cần xây dựng POS đồng bộ bếp thời gian thực và VietQR.');
    await form.getByRole('button', { name: /Chuẩn bị Nội dung Liên hệ/i }).click();
    await expect(page.locator('#contact')).toContainText(
      /Đã Sẵn Sàng Gửi Yêu Cầu/i,
    );
  });

  test('T4-03: Mobile 390x844 Recruiter rapid screening across drawer, timeline, 7 repos & contact', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Mobile 390x844 recruiter rapid screening');
    await page.goto('/');
    await waitForPreloaderDone(page);
    await assertNoHorizontalOverflow(page, 't4-03-start');

    await navigateToChapterViaMenu(page, 'battleground', true);
    await expect(page.locator('#battleground')).toContainText('05/2026 – 11/2026');
    await assertNoHorizontalOverflow(page, 't4-03-battleground');

    await navigateToChapterViaMenu(page, 'projects', true);
    const ch4 = page.locator('#projects');
    await expect(ch4).toContainText('Gom Hang Order POS');
    await ch4.getByText(/Show All 7 GitHub Repositories Index/i).click();
    for (const repo of EXPECTED_REPO_NAMES) {
      await expect(ch4).toContainText(repo);
    }
    for (const excluded of EXCLUDED_REPO_NAMES) {
      await expect(ch4).not.toContainText(excluded);
    }
    await assertNoHorizontalOverflow(page, 't4-03-projects');

    await navigateToChapterViaMenu(page, 'contact', true);
    await expect(
      page.locator('#contact a[href="tel:0587792049"]'),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page, 't4-03-contact');
  });

  test.describe('T4-04: Network-Degraded / Air-Gapped Audit', () => {
    test.use({
      allowConsoleErrorPatterns: [
        /Failed to load resource/i,
        /THREE\.TextureLoader/i,
      ],
    });

    test('T4-04: Degraded GitHub 500 + scene-2.png 404 renders Verified Snapshot & procedural 3D cleanly', async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, 'Desktop network-degraded audit');
      await page.route(
        'https://api.github.com/users/KhuongNguyen8190**',
        (route) => route.fulfill({ status: 500, body: 'GitHub Outage' }),
      );
      await page.route('**/assets/3d/scene-2.png', (route) =>
        route.fulfill({ status: 404, body: 'Missing texture' }),
      );

      await page.goto('/');
      await skipPreloaderIfVisible(page);
      const t = await waitFor3DReady(page);
      expect(Object.values(t.texturesLoaded)).toContain('fallback');

      await scrollToChapter(page, 'battleground');
      await scrollToChapter(page, 'projects');
      await expect(page.locator('#projects').getByRole('status')).toContainText(
        /Verified Snapshot/i,
      );
      await page
        .locator('#projects')
        .getByText(/Show All 7 GitHub Repositories Index/i)
        .click();
      for (const repo of EXPECTED_REPO_NAMES) {
        await expect(page.locator('#projects')).toContainText(repo);
      }
    });
  });

  test('T4-05: Desktop 3D Scrollytelling & Cursor Reactivity Verification Journey', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop 3D pointer & camera journey');
    await page.goto('/');
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene)
      .toBe('boot-warp');

    await waitForPreloaderDone(page);
    const ready = await waitFor3DReady(page);
    expect(
      Object.values(ready.texturesLoaded).every((s) => s === 'loaded'),
    ).toBe(true);

    let lastApplied = ready.pointerApplied;
    for (const id of [
      'prologue',
      'battleground',
      'skills',
      'projects',
      'contact',
    ] as const) {
      await scrollToChapter(page, id);
      await page.mouse.move(260, 260);
      await page.mouse.move(1160, 620, { steps: 8 });

      await expect
        .poll(async () => (await get3DTelemetry(page))?.pointerApplied ?? 0)
        .toBeGreaterThan(lastApplied);

      const snapshot = await get3DTelemetry(page);
      lastApplied = snapshot!.pointerApplied;
      expect(snapshot!.activeChapter).toBe(id);
      if (id === 'skills') {
        expect(snapshot!.activeExtraScene).toBe('skill-constellation');
      } else if (id === 'contact') {
        expect(snapshot!.activeExtraScene).toBe('contact-beacon');
      }
    }
  });

  test('T4-06: Mobile 390x844 Freelance Contact validation error-recovery flow', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Mobile 390x844 contact error-recovery flow');
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const form = page.locator('#contact form');
    await form.getByRole('button', { name: /Prepare Project Brief/i }).click();
    await expect(form.getByLabel(/Your Name/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    const emailInput = form.getByLabel(/Reply Email/i);
    await emailInput.fill('bad-email');
    await emailInput.blur();
    await expect(emailInput).toHaveAttribute('aria-invalid', 'true');

    await form.getByLabel(/Your Name/i).fill('Minh Pham');
    await emailInput.fill('minh.pham@agency.vn');
    await form.getByLabel(/Engagement Scope/i).selectOption('ops');
    await form
      .getByLabel(/Project or Role Brief/i)
      .fill('Need SRE monitoring & Gemini AI log triage dashboard.');
    await form.getByRole('button', { name: /Prepare Project Brief/i }).click();

    await expect(page.locator('#contact')).toContainText(/Inquiry Brief Ready/i);
    await expect(
      page
        .locator('#contact')
        .getByRole('link', { name: /Open in Email Client/i }),
    ).toHaveAttribute('href', /^mailto:ngkhg8190@gmail\.com/);
    await assertNoHorizontalOverflow(page, 't4-06-mobile-contact-recovery');
  });

  test('T4-07: Desktop Keyboard-Only & Reduced-Motion accessibility journey', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop keyboard-only accessibility journey');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await waitForPreloaderDone(page, 4_000);

    const skipLink = page.getByRole('link', { name: /Skip to main content/i });
    await skipLink.focus();
    await expect(skipLink).toBeVisible();
    await page.keyboard.press('Enter');

    const viBtn = page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i });
    await viBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

    const enBtn = page
      .getByRole('group', { name: /Chuyển ngôn ngữ/i })
      .getByRole('button', { name: /^en$/i });
    await enBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await scrollToChapter(page, 'projects');
    const gomBtn = page
      .locator('#projects article')
      .filter({ hasText: 'Gom Hang Order POS' })
      .getByRole('button', { name: /Case Study & Architecture/i });
    await gomBtn.focus();
    await page.keyboard.press('Enter');

    const dialog = page.locator('dialog[open]');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('tab', { name: /Case Study & Repo/i }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(
      dialog.getByRole('tab', { name: /Live Preview/i }),
    ).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  test('T4-08: Desktop Technical Ops & CSKH Lead evaluation journey', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop Ops & CSKH lead evaluation journey');
    await installPrintSpy(page);
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .getByRole('group', { name: /Client Need \/ Perspective/i })
      .getByRole('button', { name: /Ops, CSKH & Automation/i })
      .click();

    const railNav = page.getByRole('navigation', { name: /Chapter outline/i });
    await railNav.locator('a[href="#battleground"]').click();
    await waitForScrollStable(page);

    const ch2 = page.locator('#battleground');
    await ch2
      .getByRole('navigation', { name: /Stage step navigation/i })
      .getByRole('button', { name: '05' })
      .click();
    await expect(ch2).toContainText('Zalo Ops');
    await expect(ch2).toContainText('GSM Xanh SM');
    await expect(ch2).toContainText('06:00 AM');

    await railNav.locator('a[href="#skills"]').click();
    await waitForScrollStable(page);
    await page
      .locator('#skills')
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();
    await expect(
      page.locator('#skills').getByText(/Isolated Root Cause/i),
    ).toBeVisible({ timeout: 8_000 });
    await page
      .locator('#skills')
      .getByRole('button', { name: /Reset Simulation/i })
      .click();

    await railNav.locator('a[href="#projects"]').click();
    await waitForScrollStable(page);
    await page
      .locator('#projects')
      .getByRole('group', { name: /Filter projects/i })
      .getByRole('button', { name: /MarTech & Lead Gen/i })
      .click();
    await expect(page.locator('#projects')).toContainText('Realme GT8 Pro');
    await expect(page.locator('#projects')).toContainText('90+ PageSpeed');

    await railNav.locator('a[href="#contact"]').click();
    await waitForScrollStable(page);
    await page
      .locator('#contact')
      .getByRole('button', { name: /Print \/ Save PDF Profile/i })
      .click();
    await expect.poll(() => getPrintCallCount(page)).toBe(1);
  });
});
