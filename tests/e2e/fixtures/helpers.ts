import { expect, type Page } from '@playwright/test';

export type ChapterId =
  | 'prologue'
  | 'battleground'
  | 'skills'
  | 'projects'
  | 'contact';

export interface TelemetrySnapshot {
  initialized: boolean;
  contextLost: boolean;
  webglVersion: string;
  activeChapter: ChapterId;
  activeExtraScene:
    | 'boot-warp'
    | 'skill-constellation'
    | 'contact-beacon'
    | 'none';
  scrollProgress: number;
  cameraPosition: [number, number, number];
  cameraRotation: [number, number, number];
  pointerNormalized: [number, number];
  pointerApplied: number;
  texturesLoaded: Record<string, 'pending' | 'loaded' | 'fallback'>;
  frameCount: number;
  drawCalls: number;
  preloaderDone?: boolean;
}

export async function get3DTelemetry(
  page: Page,
): Promise<TelemetrySnapshot | null> {
  return page.evaluate(() => {
    const t = (
      window as unknown as {
        __PORTFOLIO_3D__?: TelemetrySnapshot;
      }
    ).__PORTFOLIO_3D__;
    return t ? { ...t } : null;
  });
}

export async function waitForPreloaderDone(
  page: Page,
  timeout = 8_000,
): Promise<void> {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const t = (
            window as unknown as {
              __PORTFOLIO_3D__?: {
                initialized?: boolean;
                preloaderDone?: boolean;
              };
            }
          ).__PORTFOLIO_3D__;
          const bootBannerVisible =
            (document.body.textContent ?? '').includes('ali-noc-boot // tty1') &&
            document.querySelector('[aria-busy="true"]') !== null;
          const skipBtn = Array.from(document.querySelectorAll('button')).find(
            (btn) =>
              /Skip Boot Sequence|Bỏ qua khởi động/i.test(
                btn.textContent ?? '',
              ),
          );
          const skipVisible =
            skipBtn !== undefined &&
            getComputedStyle(skipBtn).display !== 'none' &&
            getComputedStyle(skipBtn).visibility !== 'hidden' &&
            Number(getComputedStyle(skipBtn).opacity) > 0.05;

          const doneFlag = t?.preloaderDone ?? !skipVisible;
          return doneFlag && !bootBannerVisible && !skipVisible;
        }),
      {
        timeout,
        intervals: [150, 250, 400],
        message: 'Expected boot preloader to complete and unblock main UI',
      },
    )
    .toBe(true);
}

export async function skipPreloaderIfVisible(page: Page): Promise<void> {
  const skipBtn = page.getByRole('button', {
    name: /Skip Boot Sequence|Bỏ qua khởi động/i,
  });
  const count = await skipBtn.count();
  if (count > 0 && (await skipBtn.first().isVisible().catch(() => false))) {
    await skipBtn.first().click();
  }
  await waitForPreloaderDone(page);
}

export async function waitFor3DReady(page: Page, timeout = 10_000): Promise<TelemetrySnapshot> {
  await expect
    .poll(
      async () => {
        const t = await get3DTelemetry(page);
        if (!t || !t.initialized || t.contextLost || t.drawCalls <= 0) {
          return false;
        }
        const statuses = Object.values(t.texturesLoaded);
        return (
          statuses.length >= 5 &&
          statuses.every((s) => s === 'loaded' || s === 'fallback')
        );
      },
      {
        timeout,
        message: 'Expected WebGL 3D scene to initialize with textures settled',
      },
    )
    .toBe(true);

  const snapshot = await get3DTelemetry(page);
  if (!snapshot) {
    throw new Error('window.__PORTFOLIO_3D__ telemetry missing after ready poll');
  }
  return snapshot;
}

export async function waitForScrollStable(page: Page, timeout = 6_000): Promise<number> {
  await expect
    .poll(
      async () =>
        page.evaluate(
          () =>
            new Promise<boolean>((resolve) => {
              const y1 = window.scrollY;
              window.setTimeout(() => {
                const y2 = window.scrollY;
                resolve(Math.abs(y1 - y2) < 2);
              }, 90);
            }),
        ),
      { timeout, message: 'Expected window.scrollY to stabilize' },
    )
    .toBe(true);

  return page.evaluate(() => window.scrollY);
}

export async function navigateToChapterViaMenu(
  page: Page,
  chapterId: ChapterId,
  isMobile: boolean,
): Promise<void> {
  if (isMobile) {
    const menuBtn = page.getByRole('button', {
      name: /Open chapter menu|Mở danh mục chương/i,
    });
    if (await menuBtn.isVisible().catch(() => false)) {
      await menuBtn.click();
    }
    const mobileNav = page.getByRole('navigation', {
      name: /Mobile chapters|Các chương trên di động/i,
    });
    await mobileNav.locator(`a[href="#${chapterId}"]`).click();
  } else {
    const primaryNav = page.getByRole('navigation', {
      name: /Primary|Chính/i,
    });
    await primaryNav.locator(`a[href="#${chapterId}"]`).click();
  }

  await waitForScrollStable(page);
  await expect
    .poll(
      async () =>
        page.evaluate((id) => {
          const navLink = document.querySelector(
            `header nav a[href="#${id}"]`,
          );
          const hasAriaCurrent =
            navLink?.getAttribute('aria-current') === 'location';
          const telemetry = (
            window as unknown as {
              __PORTFOLIO_3D__?: { activeChapter?: string };
            }
          ).__PORTFOLIO_3D__;
          return hasAriaCurrent && telemetry?.activeChapter === id;
        }, chapterId),
      {
        timeout: 8_000,
        message: `Expected scrollspy and 3D telemetry activeChapter to settle on #${chapterId}`,
      },
    )
    .toBe(true);
}

export async function scrollToChapter(
  page: Page,
  chapterId: ChapterId,
): Promise<void> {
  await page.evaluate((id) => {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`Section #${id} not found in DOM`);
    }
    el.scrollIntoView({ behavior: 'instant', block: 'start' });
  }, chapterId);

  await waitForScrollStable(page);
  await expect
    .poll(
      async () =>
        page.evaluate((id) => {
          const telemetry = (
            window as unknown as {
              __PORTFOLIO_3D__?: { activeChapter?: string };
            }
          ).__PORTFOLIO_3D__;
          return telemetry?.activeChapter === id;
        }, chapterId),
      {
        timeout: 8_000,
        message: `Expected 3D telemetry activeChapter to update to #${chapterId} after scrolling`,
      },
    )
    .toBe(true);
}

export async function assertNoHorizontalOverflow(
  page: Page,
  contextLabel = 'page',
): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected at ${contextLabel}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

export function parseRgb(cssColor: string): [number, number, number] {
  const match = cssColor.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i,
  );
  if (!match) {
    throw new Error(`Unable to parse RGB color from "${cssColor}"`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function rgbLuminance(r: number, g: number, b: number): number {
  const linear = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(l1: number, l2: number): number {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export async function installClipboardSpy(
  page: Page,
  shouldReject = false,
): Promise<void> {
  await page.addInitScript((rejectMode) => {
    (window as unknown as { __COPIED_TEXT__?: string }).__COPIED_TEXT__ = '';
    const mockClipboard = {
      writeText: async (text: string) => {
        if (rejectMode) {
          throw new DOMException('Clipboard blocked', 'NotAllowedError');
        }
        (window as unknown as { __COPIED_TEXT__?: string }).__COPIED_TEXT__ =
          text;
      },
      readText: async () =>
        (window as unknown as { __COPIED_TEXT__?: string }).__COPIED_TEXT__ ??
        '',
    };
    Object.defineProperty(navigator, 'clipboard', {
      value: mockClipboard,
      configurable: true,
    });
  }, shouldReject);
}

export async function getCopiedClipboardText(page: Page): Promise<string> {
  return page.evaluate(
    () =>
      (window as unknown as { __COPIED_TEXT__?: string }).__COPIED_TEXT__ ??
      '',
  );
}

export async function installPrintSpy(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __PRINT_CALLS__?: number }).__PRINT_CALLS__ = 0;
    window.print = () => {
      const w = window as unknown as { __PRINT_CALLS__?: number };
      w.__PRINT_CALLS__ = (w.__PRINT_CALLS__ ?? 0) + 1;
    };
  });
}

export async function getPrintCallCount(page: Page): Promise<number> {
  return page.evaluate(
    () => (window as unknown as { __PRINT_CALLS__?: number }).__PRINT_CALLS__ ?? 0,
  );
}
