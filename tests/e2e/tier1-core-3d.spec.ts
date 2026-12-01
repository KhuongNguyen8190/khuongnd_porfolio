import { expect, test } from './fixtures/portfolio.fixture.ts';
import {
  contrastRatio,
  get3DTelemetry,
  navigateToChapterViaMenu,
  parseRgb,
  rgbLuminance,
  scrollToChapter,
  skipPreloaderIfVisible,
  waitFor3DReady,
  waitForPreloaderDone,
  waitForScrollStable,
  type ChapterId,
} from './fixtures/helpers.ts';
import { EXPECTED_CHAPTER_IDS, R4_FORBIDDEN_REGEX } from './fixtures/mockData.ts';

test.describe('Tier 1 — Core Runtime, Light Mode, i18n/R4, Navigation & 3D WebGL (F1–F6)', () => {
  // ---------------------------------------------------------------------------
  // F1: Terminal / Linux Boot Preloader
  // ---------------------------------------------------------------------------
  test('T1-F1-01: Fresh page load renders Linux boot preloader with NOC telemetry line', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText('ali-noc-boot // tty1')).toBeVisible();
    await expect(
      page.getByText(/Mounting 29\+ Linux Nodes\.\.\. VIP 192\.168\.2\.200 ACTIVE — 99\.9% SLA/i),
    ).toBeVisible();
  });

  test('T1-F1-02: Boot preloader completes naturally and sets preloaderDone telemetry', async ({
    page,
  }) => {
    await page.goto('/');
    await waitForPreloaderDone(page);
    const telemetry = await get3DTelemetry(page);
    expect(telemetry?.preloaderDone).toBe(true);
    await expect(page.locator('#main-content')).toBeVisible();
    await expect(page.locator('h1')).toBeVisible();
  });

  test('T1-F1-03: Early Skip Boot Sequence button immediately dismisses preloader', async ({
    page,
  }) => {
    await page.goto('/');
    const skipBtn = page.getByRole('button', {
      name: /Skip Boot Sequence|Bỏ qua khởi động/i,
    });
    await expect(skipBtn).toBeVisible();
    await skipBtn.click();
    await waitForPreloaderDone(page);
    await expect(page.locator('#prologue')).toBeVisible();
  });

  test('T1-F1-04: Initial boot sequence completes with zero runtime or WebGL errors', async ({
    page,
  }) => {
    await page.goto('/');
    await waitForPreloaderDone(page);
    const telemetry = await waitFor3DReady(page);
    expect(telemetry.initialized).toBe(true);
    expect(telemetry.contextLost).toBe(false);
  });

  test('T1-F1-05: Primary semantic landmarks (<header>, <main>, <footer>, <h1>) are accessible', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.locator('main#main-content')).toBeVisible();
    await expect(page.locator('footer#contact')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      /Nguyen Duy Khuong|Nguyễn Duy Khương/,
    );
  });

  // ---------------------------------------------------------------------------
  // F2: Strict Light Mode Lock & Contrast
  // ---------------------------------------------------------------------------
  test('T1-F2-01: Document meta and root CSS strictly lock color-scheme to light', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const metaScheme = await page
      .locator('meta[name="color-scheme"]')
      .getAttribute('content');
    expect(metaScheme).toBe('light');

    const rootColorScheme = await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme,
    );
    expect(rootColorScheme).toContain('light');
    expect(rootColorScheme).not.toContain('dark');
  });

  test('T1-F2-02: Light-studio canvas and primary ink achieve high WCAG contrast (>= 7:1)', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const colors = await page.evaluate(() => ({
      bodyBg: getComputedStyle(document.body).backgroundColor,
      h1Color: getComputedStyle(document.querySelector('h1')!).color,
    }));

    const bgLum = rgbLuminance(...parseRgb(colors.bodyBg));
    const inkLum = rgbLuminance(...parseRgb(colors.h1Color));
    expect(bgLum).toBeGreaterThan(0.85);
    expect(inkLum).toBeLessThan(0.08);
    expect(contrastRatio(bgLum, inkLum)).toBeGreaterThanOrEqual(7);
  });

  test('T1-F2-03: Zero dark/light theme toggle controls exist anywhere in the DOM', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const themeButtons = page.getByRole('button', {
      name: /theme|dark mode|light mode|chế độ tối|chế độ sáng/i,
    });
    await expect(themeButtons).toHaveCount(0);
    const themeSwitches = page.getByRole('switch', {
      name: /theme|dark|light|tối|sáng/i,
    });
    await expect(themeSwitches).toHaveCount(0);
  });

  test('T1-F2-04: Foreground glass cards remain readable over the 3D WebGL backdrop', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const prologueBox = await page.locator('#prologue h1').boundingBox();
    expect(prologueBox).not.toBeNull();
    expect(prologueBox!.width).toBeGreaterThan(100);
    expect(prologueBox!.height).toBeGreaterThan(20);

    await scrollToChapter(page, 'projects');
    const projectsHeading = page.locator('#projects h2');
    await expect(projectsHeading).toBeVisible();
    const h2Color = await projectsHeading.evaluate(
      (el) => getComputedStyle(el).color,
    );
    expect(rgbLuminance(...parseRgb(h2Color))).toBeLessThan(0.15);
  });

  test('T1-F2-05: Print media stylesheet hides .no-print controls and keeps clean light print styling', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await page.emulateMedia({ media: 'print' });

    const printCheck = await page.evaluate(() => {
      const noPrint = document.querySelector('.no-print');
      const bg = getComputedStyle(document.body).backgroundColor;
      const color = getComputedStyle(document.body).color;
      return {
        noPrintDisplay: noPrint ? getComputedStyle(noPrint).display : 'none',
        bg,
        color,
      };
    });

    expect(printCheck.noPrintDisplay).toBe('none');
    expect(rgbLuminance(...parseRgb(printCheck.bg))).toBeGreaterThan(0.9);
    expect(rgbLuminance(...parseRgb(printCheck.color))).toBeLessThan(0.1);
  });

  // ---------------------------------------------------------------------------
  // F3: Bilingual Switcher (EN | VI) & R4 Integrity
  // ---------------------------------------------------------------------------
  test('T1-F3-01: Default EN mode sets <html lang="en">, aria-pressed, and English headings', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const langGroup = page.getByRole('group', {
      name: /Switch language to Vietnamese|Chuyển ngôn ngữ sang tiếng Anh/i,
    });
    await expect(
      langGroup.getByRole('button', { name: /^en$/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      langGroup.getByRole('button', { name: /^vi$/i }),
    ).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#prologue')).toContainText(
      /JUNIOR DEVELOPER & DEVOPS/i,
    );
  });

  test('T1-F3-02: Switching EN -> VI updates <html lang="vi">, localStorage, and all 5 chapters', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const langGroup = page.getByRole('group', {
      name: /Switch language/i,
    });
    await langGroup.getByRole('button', { name: /^vi$/i }).click();

    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(
      langGroup.getByRole('button', { name: /^vi$/i }),
    ).toHaveAttribute('aria-pressed', 'true');

    const storedLang = await page.evaluate(() =>
      localStorage.getItem('portfolio-lang'),
    );
    expect(storedLang).toBe('vi');

    await expect(page.locator('#prologue h1')).toContainText('Nguyễn Duy Khương');
    await expect(page.locator('#battleground h2')).toContainText(
      'Thực Chiến Hạ Tầng Tại ALI CORP',
    );
    await expect(page.locator('#skills h2')).toContainText(
      'Ma Trận Năng Lực & Trình Mô Phỏng Gemini AIOps',
    );
    await expect(page.locator('#projects h2')).toContainText(
      'Dự Án Nổi Bật & Mã Nguồn GitHub',
    );
    await expect(page.locator('#contact h2')).toContainText(
      'Sẵn Sàng Đồng Hành',
    );
  });

  test('T1-F3-03: Selected VI language persists cleanly across page reload', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

    await page.reload();
    await skipPreloaderIfVisible(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.locator('#prologue h1')).toContainText('Nguyễn Duy Khương');
  });

  test('T1-F3-04: R4 positive CV/project constraints hold in both EN and VI', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    // EN positive checks
    await expect(page.getByRole('banner')).toContainText(
      'Junior Developer / DevOps',
    );
    await expect(page.locator('#battleground')).toContainText('05/2026 – 11/2026');
    await expect(page.locator('#projects')).toContainText('Gom Hang Order POS');
    await expect(page.locator('#projects')).toContainText('admin | 12345');

    // Switch to VI and verify VI positive constraints including Địa chỉ
    await page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i })
      .click();
    await expect(page.getByRole('banner')).toContainText(
      'Junior Developer / DevOps',
    );
    await expect(page.locator('#battleground')).toContainText('05/2026 – 11/2026');
    await expect(page.locator('#projects')).toContainText('Gom Hang Order POS');

    const footerTextContent = await page.locator('#contact').textContent();
    expect(footerTextContent ?? '').toContain('Địa chỉ');
    await expect(page.locator('#contact')).toContainText(/địa chỉ/i);
  });

  test('T1-F3-05: R4 negative exclusions (no SD-WAN, NDK//8190, removed repos, or footer credit) hold in EN & VI', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const enBody = await page.evaluate(() => document.body.innerText);
    expect(enBody).not.toMatch(R4_FORBIDDEN_REGEX);
    const footerTextEn = await page.locator('#contact').innerText();
    expect(footerTextEn).not.toMatch(/Built with|Crafted with|Powered by React/i);

    await page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i })
      .click();
    const viBody = await page.evaluate(() => document.body.innerText);
    expect(viBody).not.toMatch(R4_FORBIDDEN_REGEX);
    const footerTextVi = await page.locator('#contact').innerText();
    expect(footerTextVi).not.toMatch(/Xây dựng với|Phát triển bằng React/i);
  });

  // ---------------------------------------------------------------------------
  // F4: 5-Chapter Navigation, ScrollProgressRail & Scrollspy
  // ---------------------------------------------------------------------------
  test('T1-F4-01: Exactly 5 chapter landmarks match SECTION_IDS and legacy #origin is removed', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    for (const id of EXPECTED_CHAPTER_IDS) {
      await expect(page.locator(`#${id}`)).toHaveCount(1);
    }
    await expect(page.locator('#origin')).toHaveCount(0);
    await expect(
      page.getByRole('banner').locator('a[href="#origin"]'),
    ).toHaveCount(0);
  });

  test('T1-F4-02: Direct chapter nav clicks scroll accurately and update aria-current="location"', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const targets: ChapterId[] = [
      'battleground',
      'skills',
      'projects',
      'contact',
      'prologue',
    ];
    for (const id of targets) {
      await navigateToChapterViaMenu(page, id, isMobile);
      const activeHref = await page.evaluate(() =>
        document
          .querySelector('header nav a[aria-current="location"]')
          ?.getAttribute('href'),
      );
      expect(activeHref).toBe(`#${id}`);
    }
  });

  test('T1-F4-03: ScrollProgressRail chapter outline jumps cleanly on ultra-wide desktop', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Floating ScrollProgressRail outline is desktop-only');
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const railNav = page.getByRole('navigation', {
      name: /Chapter outline|Mục lục chương/i,
    });
    await expect(railNav).toBeVisible();
    await railNav.locator('a[href="#skills"]').click();
    await waitForScrollStable(page);
    await expect(railNav.locator('a[href="#skills"]')).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  test('T1-F4-04: Continuous scrolling updates scrollspy aria-current monotonically across all 5 chapters', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    for (const id of EXPECTED_CHAPTER_IDS) {
      await scrollToChapter(page, id);
      await expect
        .poll(async () =>
          page.evaluate(
            (targetId) =>
              document
                .querySelector(`header nav a[href="#${targetId}"]`)
                ?.getAttribute('aria-current'),
            id,
          ),
        )
        .toBe('location');
    }
  });

  test('T1-F4-05: Hash deep-link /#projects and Skip-to-main-content link work properly', async ({
    page,
  }) => {
    await page.goto('/#projects');
    await skipPreloaderIfVisible(page);
    await waitForScrollStable(page);

    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeChapter)
      .toBe('projects');

    await page.evaluate(() => window.scrollTo(0, 0));
    await waitForScrollStable(page);

    const skipLink = page.getByRole('link', {
      name: /Skip to main content|Chuyển tới nội dung chính/i,
    });
    await skipLink.focus();
    await expect(skipLink).toBeVisible();
    await expect(skipLink).toHaveAttribute('href', '#main-content');
  });

  // ---------------------------------------------------------------------------
  // F5: Three.js WebGL Canvas & scene-1..5.png Hybrid System
  // ---------------------------------------------------------------------------
  test('T1-F5-01: Single WebGL canvas initializes with valid version and zero context loss', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const canvas = page.locator('canvas[aria-hidden="true"]');
    await expect(canvas).toHaveCount(1);

    const telemetry = await waitFor3DReady(page);
    expect(telemetry.initialized).toBe(true);
    expect(telemetry.contextLost).toBe(false);
    expect(telemetry.webglVersion.length).toBeGreaterThan(0);
  });

  test('T1-F5-02: WebGL render loop emits drawCalls and advances frameCount', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    const before = await waitFor3DReady(page);

    expect(before.drawCalls).toBeGreaterThan(0);
    await expect
      .poll(async () => (await get3DTelemetry(page))?.frameCount ?? 0, {
        timeout: 4_000,
      })
      .toBeGreaterThan(before.frameCount);
  });

  test('T1-F5-03: All 5 scene-1..5.png textures load with HTTP 200 and resolve to loaded', async ({
    page,
  }) => {
    const loadedUrls = new Map<string, number>();
    page.on('response', (res) => {
      if (/\/assets\/3d\/scene-[1-5]\.png/.test(res.url())) {
        loadedUrls.set(res.url(), res.status());
      }
    });

    await page.goto('/');
    await skipPreloaderIfVisible(page);
    const telemetry = await waitFor3DReady(page);

    expect(loadedUrls.size).toBe(5);
    for (const status of loadedUrls.values()) {
      expect(status).toBe(200);
    }

    const textureStates = Object.values(telemetry.texturesLoaded);
    expect(textureStates.length).toBeGreaterThanOrEqual(5);
    expect(textureStates.every((s) => s === 'loaded')).toBe(true);
  });

  test('T1-F5-04: WebGL canvas spans full viewport with pointer-events: none', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);

    const canvasMetrics = await page.evaluate(() => {
      const canvas = document.querySelector('canvas[aria-hidden="true"]');
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      return {
        width: rect.width,
        height: rect.height,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        pointerEvents: getComputedStyle(canvas).pointerEvents,
      };
    });

    expect(canvasMetrics).not.toBeNull();
    expect(canvasMetrics!.width).toBeCloseTo(canvasMetrics!.innerWidth, 0);
    expect(canvasMetrics!.height).toBeCloseTo(canvasMetrics!.innerHeight, 0);
    expect(canvasMetrics!.pointerEvents).toBe('none');
  });

  test('T1-F5-05: WebGL canvas pixel buffer and DPR cap comply with performance bounds', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);

    const bufferInfo = await page.evaluate(() => {
      const canvas = document.querySelector(
        'canvas[aria-hidden="true"]',
      ) as HTMLCanvasElement | null;
      if (!canvas) return null;
      return {
        width: canvas.width,
        height: canvas.height,
        clientWidth: canvas.clientWidth,
        clientHeight: canvas.clientHeight,
      };
    });

    expect(bufferInfo).not.toBeNull();
    expect(bufferInfo!.width).toBeGreaterThan(0);
    expect(bufferInfo!.height).toBeGreaterThan(0);
    const effectiveRatio = bufferInfo!.width / bufferInfo!.clientWidth;
    expect(effectiveRatio).toBeLessThanOrEqual(isMobile ? 1.55 : 2.05);
  });

  // ---------------------------------------------------------------------------
  // F6: Extra 3D Scenes, Camera Keyframes & Desktop Pointer Reactivity
  // ---------------------------------------------------------------------------
  test('T1-F6-01: Extra 3D scene transitions from boot-warp during boot to none on #prologue', async ({
    page,
  }) => {
    await page.goto('/');
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene, {
        timeout: 4_000,
      })
      .toBe('boot-warp');

    await waitForPreloaderDone(page);
    await expect
      .poll(async () => {
        const t = await get3DTelemetry(page);
        return t ? `${t.activeChapter}:${t.activeExtraScene}` : '';
      })
      .toBe('prologue:none');
  });

  test('T1-F6-02: Scrolling activates skill-constellation on #skills and contact-beacon on #contact', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);

    await scrollToChapter(page, 'skills');
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene)
      .toBe('skill-constellation');

    await scrollToChapter(page, 'contact');
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeExtraScene)
      .toBe('contact-beacon');
  });

  test('T1-F6-03: Camera keyframes transition measurably across all 5 chapters', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await waitFor3DReady(page);

    const positions: Record<string, [number, number, number]> = {};
    for (const id of EXPECTED_CHAPTER_IDS) {
      await scrollToChapter(page, id);
      const t = await get3DTelemetry(page);
      positions[id] = t!.cameraPosition;
    }

    const dist = (a: [number, number, number], b: [number, number, number]) =>
      Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

    expect(dist(positions.prologue, positions.battleground)).toBeGreaterThan(0.05);
    expect(dist(positions.battleground, positions.skills)).toBeGreaterThan(0.05);
    expect(dist(positions.skills, positions.projects)).toBeGreaterThan(0.05);
    expect(dist(positions.projects, positions.contact)).toBeGreaterThan(0.05);
  });

  test('T1-F6-04: Desktop pointer movement drives normalized coordinates and pointerApplied counter', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop pointer: fine parallax test');
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    const before = await waitFor3DReady(page);

    await page.mouse.move(160, 180);
    await expect
      .poll(async () => (await get3DTelemetry(page))?.pointerNormalized[0] ?? 0)
      .toBeLessThan(-0.3);

    await page.mouse.move(1260, 720, { steps: 12 });
    await expect
      .poll(async () => {
        const t = await get3DTelemetry(page);
        return t
          ? t.pointerApplied > before.pointerApplied &&
              t.pointerNormalized[0] > 0.3
          : false;
      })
      .toBe(true);
  });

  test('T1-F6-05: Ch1 hero scroll dolly-zoom and Ch4 project hover update 3D state cleanly', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    const start = await waitFor3DReady(page);

    await page.evaluate(() => window.scrollTo(0, 320));
    await waitForScrollStable(page);
    await expect
      .poll(async () => {
        const t = await get3DTelemetry(page);
        if (!t) return 0;
        return Math.hypot(
          t.cameraPosition[0] - start.cameraPosition[0],
          t.cameraPosition[1] - start.cameraPosition[1],
          t.cameraPosition[2] - start.cameraPosition[2],
        );
      })
      .toBeGreaterThan(0.02);

    if (!isMobile) {
      await scrollToChapter(page, 'projects');
      const card = page.locator('#projects article').first();
      await card.hover();
      const t = await get3DTelemetry(page);
      expect(t?.activeChapter).toBe('projects');
      expect(t?.contextLost).toBe(false);
    }
  });
});
