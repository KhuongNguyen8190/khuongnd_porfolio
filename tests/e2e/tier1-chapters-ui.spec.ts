import { expect, test } from './fixtures/portfolio.fixture.ts';
import {
  assertNoHorizontalOverflow,
  get3DTelemetry,
  getCopiedClipboardText,
  getPrintCallCount,
  installClipboardSpy,
  installPrintSpy,
  scrollToChapter,
  skipPreloaderIfVisible,
  waitFor3DReady,
  waitForScrollStable,
} from './fixtures/helpers.ts';
import {
  EXCLUDED_REPO_NAMES,
  EXPECTED_REPO_NAMES,
  GITHUB_PROFILE_MOCK,
  GITHUB_REPOS_WITH_EXCLUDED_MOCK,
} from './fixtures/mockData.ts';

test.describe('Tier 1 — Interactive Chapters & UI Features (F7–F14)', () => {
  // ---------------------------------------------------------------------------
  // F7: Ch1 Hero (#prologue), Role Lens Filter, KPI Counters & Carousel
  // ---------------------------------------------------------------------------
  test('T1-F7-01: Role Lens switcher updates aria-pressed and executive role title/summary', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const lensGroup = page.getByRole('group', {
      name: /Client Need \/ Perspective|Nhu cầu dự án của bạn/i,
    });

    await lensGroup
      .getByRole('button', { name: /DevOps & Cloud Savings/i })
      .click();
    await expect(
      lensGroup.getByRole('button', { name: /DevOps & Cloud Savings/i }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#prologue')).toContainText(
      /Lean Linux Infrastructure, HA & Cost-Efficient DevOps Consultant/i,
    );

    await lensGroup
      .getByRole('button', { name: /Full-Stack Web & POS/i })
      .click();
    await expect(page.locator('#prologue')).toContainText(
      /Full-Stack Web & POS Developer/i,
    );

    await lensGroup
      .getByRole('button', { name: /Ops, CSKH & Automation/i })
      .click();
    await expect(page.locator('#prologue')).toContainText(
      /Technical Operations, CSKH Automation & Conversion-Ready MarTech/i,
    );
  });

  test('T1-F7-02: Hero displays verified KPI counters and highlights lens-specific metrics', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const prologue = page.locator('#prologue');
    await expect(prologue).toContainText('29+');
    await expect(prologue).toContainText('99.9%');
    await expect(prologue).toContainText(/<\s*2s/i);
    await expect(prologue).toContainText('30m → 10s');

    const lensGroup = page.getByRole('group', {
      name: /Client Need \/ Perspective|Nhu cầu dự án của bạn/i,
    });
    await lensGroup
      .getByRole('button', { name: /DevOps & Cloud Savings/i })
      .click();
    await expect(prologue).toContainText('87,000+');
    await expect(prologue).toContainText('16,700 → 0');

    await lensGroup
      .getByRole('button', { name: /Full-Stack Web & POS/i })
      .click();
    await expect(prologue).toContainText('90+');
    await expect(prologue).toContainText('7');
  });

  test('T1-F7-03: Freelance engagement pillars (01..06) are interactive and display details', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const prologue = page.locator('#prologue');
    const securityTab = prologue.getByRole('tab', {
      name: /04 · Secure Build/i,
    });
    await securityTab.click();
    await expect(securityTab).toHaveAttribute('aria-selected', 'true');
    await expect(prologue).toContainText(/Security by Design/i);
    await expect(prologue).toContainText(/Strict RBAC, WAF & Fail2ban hardening/i);

    const handoverTab = prologue.getByRole('tab', {
      name: /06 · Ownership/i,
    });
    await handoverTab.click();
    await expect(handoverTab).toHaveAttribute('aria-selected', 'true');
    await expect(prologue).toContainText(/Full Source Ownership/i);
  });

  test('T1-F7-04: Hero live demo carousel cycles slides and primary CTAs work', async ({
    page,
  }) => {
    await installClipboardSpy(page);
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    const carousel = page.getByRole('region', {
      name: /Live Production Demos/i,
    });
    await expect(carousel).toBeVisible();
    await expect(carousel).toContainText(/KOI Coffee & Beer/i);

    await carousel.getByRole('button', { name: /Next project/i }).click();
    await expect(carousel).toContainText(/Gom Hang Order POS/i);

    await page
      .locator('#prologue')
      .getByRole('button', { name: /Copy Email to Offer/i })
      .click();
    await expect.poll(() => getCopiedClipboardText(page)).toBe(
      'ngkhg8190@gmail.com',
    );
    await expect(
      page.locator('#prologue').getByRole('button', { name: /Email Copied/i }),
    ).toBeVisible();
  });

  test('T1-F7-05: Hero View Live Demos & Code anchor jumps cleanly to #projects', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .locator('#prologue')
      .getByRole('link', { name: /View Live Demos & Code/i })
      .click();
    await waitForScrollStable(page);
    await expect
      .poll(async () => (await get3DTelemetry(page))?.activeChapter)
      .toBe('projects');
  });

  // ---------------------------------------------------------------------------
  // F8: Ch2 ALI CORP Pinned Horizontal Timeline (05/2026 – 11/2026, 5 beats)
  // ---------------------------------------------------------------------------
  test('T1-F8-01: Ch2 displays ALI CORP metadata, 05/2026 – 11/2026 tenure, and all 5 platforms', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'battleground');

    const ch2 = page.locator('#battleground');
    await expect(ch2).toContainText(
      'ALI TECHNOLOGY JOINT STOCK COMPANY (ALI CORP)',
    );
    await expect(ch2).toContainText('05/2026 – 11/2026');
    for (const platform of [
      'VnTaxi',
      'VnDriver',
      'SuperApp',
      'SME Dispatcher',
      'GSM Xanh SM',
    ]) {
      await expect(ch2).toContainText(platform);
    }
  });

  test('T1-F8-02: All 5 ALI CORP infrastructure milestones (01..05) contain verified technical facts', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'battleground');

    const ch2 = page.locator('#battleground');
    await expect(ch2).toContainText('192.168.2.200');
    await expect(ch2).toContainText('ali.internal');
    await expect(ch2).toContainText('Ansible');
    await expect(ch2).toContainText('GitLab CI/CD');
    await expect(ch2).toContainText('*.ali.vn');
    await expect(ch2).toContainText('16,700+ → 0');
    await expect(ch2).toContainText('87,000+');
    await expect(ch2).toContainText('CVE-2026-109618/19');
    await expect(ch2).toContainText('06:00 AM');
    await expect(ch2).toContainText('30m → 10s (-95%)');
  });

  test('T1-F8-03: Desktop scroll through #battleground advances pinned horizontal timeline', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Pinned horizontal scroll timeline is desktop-only (>=1024px)');
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'battleground');

    const ch2 = page.locator('#battleground');
    const bounds = await ch2.boundingBox();
    expect(bounds).not.toBeNull();

    // Scroll deeper within #battleground so GSAP horizontal ScrollTrigger progresses
    await page.evaluate(() => {
      const el = document.getElementById('battleground');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      window.scrollBy(0, Math.max(400, rect.height * 0.45));
    });
    await waitForScrollStable(page);

    // Stage indicator or beat telemetry progresses past milestone 01
    await expect(ch2).toContainText(/MILESTONE 0[2-5]|0[2-5] \/ 05/i);
  });

  test('T1-F8-04: Interactive BattlegroundStage Prev/Next & milestone step buttons switch active beat', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'battleground');

    const ch2 = page.locator('#battleground');
    const nextBtn = ch2.getByRole('button', { name: /Next Milestone/i });
    const prevBtn = ch2.getByRole('button', { name: /Previous Milestone/i });

    await expect(prevBtn).toBeDisabled();
    await nextBtn.click();
    await expect(ch2).toContainText('MILESTONE 02');
    await expect(ch2).toContainText('ANSIBLE + GITLAB');

    const step04Btn = ch2
      .getByRole('navigation', { name: /Stage step navigation/i })
      .getByRole('button', { name: '04' });
    await step04Btn.click();
    await expect(ch2).toContainText('MILESTONE 04');
    await expect(ch2).toContainText('KERNEL WAF SHIELD');
    await expect(nextBtn).toBeVisible();
  });

  test('T1-F8-05: Role Lens selection highlights relevant beats with Role Focus badge in Ch2', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .getByRole('group', { name: /Client Need \/ Perspective/i })
      .getByRole('button', { name: /DevOps & Cloud Savings/i })
      .click();
    await scrollToChapter(page, 'battleground');

    await expect(page.locator('#battleground')).toContainText(/Role Focus/i);
  });

  // ---------------------------------------------------------------------------
  // F9: Ch3 Technical Skills Matrix (6 Groups, Tracks A & B)
  // ---------------------------------------------------------------------------
  test('T1-F9-01: Ch3 renders dual-track structure with Track A Engineering & Track B Operations', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    await expect(ch3).toContainText(
      'Track A · Infrastructure, DevSecOps & Full-Stack',
    );
    await expect(ch3).toContainText(
      'Track B · Service Operations, CSKH & MarTech',
    );
  });

  test('T1-F9-02: Track A Engineering groups list verified Linux HA, DevSecOps & Full-Stack skills', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    for (const skill of [
      'Keepalived VRRP HA',
      'BIND9 Internal DNS',
      'Ansible Playbooks & Vault',
      'Prometheus & Grafana',
      'React 19, Next.js 16 & Angular',
      'Java 25 & Spring Boot 4',
      'PHP 8.2 & Laravel 12 (Sanctum)',
    ]) {
      await expect(ch3).toContainText(skill);
    }
  });

  test('T1-F9-03: Track B Operations groups list Zalo Ops, GSM reconciliation & AIOps skills', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    for (const skill of [
      'Zalo Ops Live Triage',
      'GSM Xanh SM Reconciliation',
      'MySQL Relational Queries',
      'Redis Cache State Inspection',
      'Gemini AI RCA Copilot (-95% MTTR)',
      'Core Web Vitals (90+ PageSpeed)',
    ]) {
      await expect(ch3).toContainText(skill);
    }
  });

  test('T1-F9-04: Clicking a skill pill pins it with aria-pressed="true" and allows clearing', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    const pill = ch3.getByRole('button', { name: 'Keepalived VRRP HA' });
    await pill.click();
    await expect(pill).toHaveAttribute('aria-pressed', 'true');
    await expect(ch3).toContainText(/Pinned capability: Keepalived VRRP HA/i);

    await pill.click();
    await expect(pill).toHaveAttribute('aria-pressed', 'false');
  });

  test('T1-F9-05: Role Lens and EN/VI switcher update Ch3 track emphasis and localized titles', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .getByRole('group', { name: /Client Need \/ Perspective/i })
      .getByRole('button', { name: /Ops, CSKH & Automation/i })
      .click();
    await page
      .getByRole('group', { name: /Switch language/i })
      .getByRole('button', { name: /^vi$/i })
      .click();

    await scrollToChapter(page, 'skills');
    const ch3 = page.locator('#skills');
    await expect(ch3).toContainText('Trục A · Hạ Tầng, DevSecOps & Full-Stack');
    await expect(ch3).toContainText('Trục B · Vận Hành Dịch Vụ, CSKH & MarTech');
    await expect(ch3).toContainText('Hạ Tầng Linux, Mạng & Sẵn Sàng Cao');
    await expect(ch3).toContainText('Đối Soát Dữ Liệu Đa Hệ Thống');
  });

  // ---------------------------------------------------------------------------
  // F10: Ch3 Gemini AIOps RCA Simulator
  // ---------------------------------------------------------------------------
  test('T1-F10-01: Gemini AIOps RCA Simulator renders idle baseline with 30m Manual Triage', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    await expect(ch3).toContainText('GEMINI AIOPS COPILOT');
    await expect(ch3).toContainText('30m');
    await expect(
      ch3.getByRole('button', { name: /Simulate Production Incident/i }),
    ).toBeEnabled();
  });

  test('T1-F10-02: Triggering simulation enters triaging phase and streams multi-tier logs', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    await ch3
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();

    await expect(ch3).toContainText(/Correlating Telemetry & Logs/i);
    await expect(ch3).toContainText(/Live Multi-Tier Log Stream/i);
  });

  test('T1-F10-03: Simulator resolves cleanly to <10s (-95%) with Isolated Root Cause & Remediation Plan', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    await ch3
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();

    await expect(ch3.getByText(/Isolated Root Cause/i)).toBeVisible({
      timeout: 8_000,
    });
    await expect(ch3).toContainText(/Verified Remediation Plan/i);
    await expect(ch3).toContainText(/<\s*10s/i);
    await expect(ch3).toContainText(/-95%/);
  });

  test('T1-F10-04: Simulator execution keeps 3D WebGL scene healthy with active frames', async ({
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

    const telemetry = await get3DTelemetry(page);
    expect(telemetry?.initialized).toBe(true);
    expect(telemetry?.contextLost).toBe(false);
    expect(telemetry?.activeChapter).toBe('skills');
  });

  test('T1-F10-05: Reset Simulation returns simulator to idle and allows re-running', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'skills');

    const ch3 = page.locator('#skills');
    await ch3
      .getByRole('button', { name: /Simulate Production Incident/i })
      .click();
    await expect(ch3.getByText(/Isolated Root Cause/i)).toBeVisible({
      timeout: 8_000,
    });

    await ch3.getByRole('button', { name: /Reset Simulation/i }).click();
    await expect(
      ch3.getByRole('button', { name: /Simulate Production Incident/i }),
    ).toBeEnabled();
    await expect(ch3.getByText(/Isolated Root Cause/i)).toHaveCount(0);
  });

  // ---------------------------------------------------------------------------
  // F11: Ch4 Featured Projects Showcase (4 cards, tilt/spotlight, _blank)
  // ---------------------------------------------------------------------------
  test('T1-F11-01: All 4 featured projects and KOI demo credentials display in #projects', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    await expect(ch4.locator('article')).toHaveCount(4);
    for (const title of [
      'KOI Coffee & Beer',
      'Gom Hang Order POS',
      'Realme GT8 Pro',
      'TN Clothes',
    ]) {
      await expect(ch4).toContainText(title);
    }
    await expect(ch4).toContainText('Admin: admin | 12345');
  });

  test('T1-F11-02: Project category filter switches cleanly between All (4), Full-Stack & POS (3), and MarTech (1)', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    const filterGroup = ch4.getByRole('group', {
      name: /Filter projects|Lọc dự án/i,
    });

    await filterGroup
      .getByRole('button', { name: /Full-Stack & POS/i })
      .click();
    await expect(ch4.locator('article')).toHaveCount(3);
    await expect(ch4).not.toContainText('Realme GT8 Pro — MarTech');

    await filterGroup
      .getByRole('button', { name: /MarTech & Lead Gen/i })
      .click();
    await expect(ch4.locator('article')).toHaveCount(1);
    await expect(ch4).toContainText('Realme GT8 Pro');

    await filterGroup.getByRole('button', { name: /All Projects/i }).click();
    await expect(ch4.locator('article')).toHaveCount(4);
  });

  test('T1-F11-03: Every Live Demo anchor carries target="_blank" and rel="noopener noreferrer"', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const liveLinks = page
      .locator('#projects article a')
      .filter({ hasText: /Live Demo|Bản Demo Live|Mirror Demo/i });
    const count = await liveLinks.count();
    expect(count).toBeGreaterThanOrEqual(3);

    for (let i = 0; i < count; i++) {
      const link = liveLinks.nth(i);
      await expect(link).toHaveAttribute('target', '_blank');
      const rel = (await link.getAttribute('rel')) ?? '';
      expect(rel).toContain('noopener');
      expect(rel).toContain('noreferrer');
      const href = (await link.getAttribute('href')) ?? '';
      expect(href).toMatch(/^https:\/\//);
    }
  });

  test('T1-F11-04: Desktop pointer hover over project card triggers 3D tilt/spotlight CSS variables without layout shift', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop pointer hover spotlight/tilt test');
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const firstCard = page.locator('#projects article').first();
    const box = await firstCard.boundingBox();
    expect(box).not.toBeNull();

    await page.mouse.move(box!.x + box!.width * 0.75, box!.y + box!.height * 0.25, {
      steps: 6,
    });

    const cardStyles = await firstCard.evaluate((el) => {
      const style = getComputedStyle(el);
      const inlineSpotX = (el as HTMLElement).style.getPropertyValue('--spot-x');
      return {
        spotX: inlineSpotX || style.getPropertyValue('--spot-x'),
        transform: style.transform,
      };
    });
    expect(
      cardStyles.spotX.trim().length > 0 || cardStyles.transform !== 'none',
    ).toBe(true);
  });

  test('T1-F11-05: Role Lens Full-Stack highlights matching cards while preserving filter controls', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    await page
      .getByRole('group', { name: /Client Need \/ Perspective/i })
      .getByRole('button', { name: /Full-Stack Web & POS/i })
      .click();
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    await expect(ch4.locator('article')).toHaveCount(4);
    await expect(
      ch4.getByRole('group', { name: /Filter projects/i }),
    ).toBeVisible();
  });

  // ---------------------------------------------------------------------------
  // F12: Ch4 Live GitHub Sync, 7-Repo Index, Exclusions & ProjectDialog
  // ---------------------------------------------------------------------------
  test('T1-F12-01: Live GitHub API 200 response shows Live GitHub API badge and 7 repos', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    await expect(ch4.getByRole('status')).toContainText(/Live GitHub API/i);
    await expect(ch4).toContainText(`@${GITHUB_PROFILE_MOCK.login}`);
  });

  test('T1-F12-02: Client filtering strips excluded repos even when injected into GitHub API payload', async ({
    page,
  }) => {
    await page.route(
      'https://api.github.com/users/KhuongNguyen8190/repos**',
      (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify(GITHUB_REPOS_WITH_EXCLUDED_MOCK),
        }),
    );

    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    await ch4.getByText(/Show All 7 GitHub Repositories Index/i).click();

    for (const excluded of EXCLUDED_REPO_NAMES) {
      await expect(ch4).not.toContainText(excluded);
    }
    for (const expected of EXPECTED_REPO_NAMES) {
      await expect(ch4).toContainText(expected);
    }
  });

  test('T1-F12-03: Expandable 7-repo <details> index lists all 7 verified repos with _blank links', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    const ch4 = page.locator('#projects');
    await ch4.getByText(/Show All 7 GitHub Repositories Index/i).click();

    for (const repoName of EXPECTED_REPO_NAMES) {
      const repoLink = ch4.locator(
        `a[href="https://github.com/KhuongNguyen8190/${repoName}"]`,
      );
      await expect(repoLink.first()).toBeVisible();
      await expect(repoLink.first()).toHaveAttribute('target', '_blank');
    }
  });

  test('T1-F12-04: ProjectDialog opens as native <dialog>, switches tabs, and toggles Desktop/Mobile preview width', async ({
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
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('KOI Coffee & Beer');

    await dialog.getByRole('tab', { name: /Live Preview/i }).click();
    await expect(dialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://koicoffeepos.vercel.app',
    );

    const mobileBtn = dialog.getByRole('button', { name: /Mobile 390px/i });
    await mobileBtn.click();
    await expect(mobileBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('T1-F12-05: ProjectDialog copies KOI demo credentials and closes cleanly', async ({
    page,
  }) => {
    await installClipboardSpy(page);
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'projects');

    await page
      .locator('#projects article')
      .first()
      .getByRole('button', { name: /Case Study & Architecture/i })
      .click();

    const dialog = page.locator('dialog[open]');
    await dialog
      .getByRole('button', { name: /Copy Demo Credentials/i })
      .click();
    await expect.poll(() => getCopiedClipboardText(page)).toBe(
      'Admin: admin | 12345 · Staff: staff1 | 12345',
    );
    await expect(dialog).toContainText(/Credentials Copied/i);

    await dialog
      .getByRole('button', { name: /Close case study dialog/i })
      .click();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });

  // ---------------------------------------------------------------------------
  // F13: Ch5 Education, Interests, Direct Actions, Print CV & No Footer Credit
  // ---------------------------------------------------------------------------
  test('T1-F13-01: Ch5 displays UIT (2025–2027), FPT Polytechnic (GPA 8.0/10), and Top Notch 2', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const ch5 = page.locator('#contact');
    await expect(ch5).toContainText('FPT Polytechnic College');
    await expect(ch5).toContainText('GPA 8.0/10');
    await expect(ch5).toContainText('University of Information Technology (UIT)');
    await expect(ch5).toContainText('2025 – 2027');
    await expect(ch5).toContainText('Top Notch 2 English Certificate');
  });

  test('T1-F13-02: Ch5 renders all 3 strategic interests (Chess, Soccer, Strategy Games)', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const ch5 = page.locator('#contact');
    await expect(ch5).toContainText(/Chess & Tactical Foresight/i);
    await expect(ch5).toContainText(/Soccer & Team Coordination/i);
    await expect(ch5).toContainText(/Strategy Games & AI Tech/i);
  });

  test('T1-F13-03: Ch5 Copy Email button copies ngkhg8190@gmail.com and updates aria-live status', async ({
    page,
  }) => {
    await installClipboardSpy(page);
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const ch5 = page.locator('#contact');
    await ch5
      .getByRole('button', { name: /Copy Email to Send Offer/i })
      .click();
    await expect.poll(() => getCopiedClipboardText(page)).toBe(
      'ngkhg8190@gmail.com',
    );
    await expect(ch5).toContainText(/Email Copied — Ready to Send/i);
    await expect(ch5.locator('[aria-live="polite"]').first()).toContainText(
      /ngkhg8190@gmail\.com|Email Copied/i,
    );
  });

  test('T1-F13-04: Ch5 direct Phone, GitHub, Address/Địa chỉ & Print CV controls function', async ({
    page,
  }) => {
    await installPrintSpy(page);
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const ch5 = page.locator('#contact');
    await expect(ch5.locator('a[href="tel:0587792049"]')).toBeVisible();
    const ghLink = ch5.locator('a[href="https://github.com/KhuongNguyen8190"]');
    await expect(ghLink).toHaveAttribute('target', '_blank');
    await expect(ghLink).toHaveAttribute('rel', /noopener/);

    await ch5.getByRole('button', { name: /Print \/ Save PDF Profile/i }).click();
    await expect.poll(() => getPrintCallCount(page)).toBe(1);
  });

  test('T1-F13-05: Footer renders verified copyright & role label with zero tech-stack credit line', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const ch5 = page.locator('#contact');
    await expect(ch5).toContainText(
      '© 2026 Nguyen Duy Khuong · Junior Developer / DevOps.',
    );
    const footerText = await ch5.innerText();
    expect(footerText).not.toMatch(/Built with|Xây dựng với/i);
  });

  // ---------------------------------------------------------------------------
  // F14: Ch5 Quick Contact Form, Responsive Overflow & Accessibility
  // ---------------------------------------------------------------------------
  test('T1-F14-01: Quick Contact form renders labeled inputs with initial aria-invalid="false"', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const form = page.locator('#contact form');
    await expect(form).toBeVisible();

    const nameInput = form.getByLabel(/Your Name/i);
    const emailInput = form.getByLabel(/Reply Email/i);
    const scopeSelect = form.getByLabel(/Engagement Scope/i);
    const messageInput = form.getByLabel(/Project or Role Brief/i);

    await expect(nameInput).toHaveAttribute('aria-invalid', 'false');
    await expect(emailInput).toHaveAttribute('aria-invalid', 'false');
    await expect(scopeSelect).toBeVisible();
    await expect(messageInput).toHaveAttribute('aria-invalid', 'false');
    await expect(
      form.getByRole('button', { name: /Prepare Project Brief/i }),
    ).toBeVisible();
  });

  test('T1-F14-02: Submitting valid Quick Contact inquiry reveals Inquiry Brief Ready and mailto: link', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await scrollToChapter(page, 'contact');

    const form = page.locator('#contact form');
    await form.getByLabel(/Your Name/i).fill('Tran Minh');
    await form.getByLabel(/Reply Email/i).fill('minh@company.com');
    await form.getByLabel(/Engagement Scope/i).selectOption('devops');
    await form
      .getByLabel(/Project or Role Brief/i)
      .fill('Need HA Linux setup with Keepalived VRRP and Grafana monitoring.');

    await form.getByRole('button', { name: /Prepare Project Brief/i }).click();

    await expect(page.locator('#contact')).toContainText(/Inquiry Brief Ready/i);
    const mailtoLink = page
      .locator('#contact')
      .getByRole('link', { name: /Open in Email Client/i });
    await expect(mailtoLink).toHaveAttribute(
      'href',
      /^mailto:ngkhg8190@gmail\.com\?subject=/,
    );
  });

  test('T1-F14-03: Zero horizontal overflow on desktop 1440x900 across all chapters', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop 1440x900 overflow check');
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await assertNoHorizontalOverflow(page, 'desktop-top');

    for (const id of [
      'prologue',
      'battleground',
      'skills',
      'projects',
      'contact',
    ] as const) {
      await scrollToChapter(page, id);
      await assertNoHorizontalOverflow(page, `desktop-${id}`);
    }
  });

  test('T1-F14-04: Mobile 390x844 drawer toggles cleanly with zero horizontal overflow across chapters', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'Mobile 390x844 layout & drawer check');
    await page.goto('/');
    await skipPreloaderIfVisible(page);
    await assertNoHorizontalOverflow(page, 'mobile-top');

    const menuBtn = page.getByRole('button', {
      name: /Open chapter menu|Mở danh mục chương/i,
    });
    await menuBtn.click();
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');

    const mobileNav = page.getByRole('navigation', {
      name: /Mobile chapters/i,
    });
    await expect(mobileNav).toBeVisible();
    await mobileNav.locator('a[href="#battleground"]').click();
    await waitForScrollStable(page);
    await assertNoHorizontalOverflow(page, 'mobile-battleground');

    await scrollToChapter(page, 'contact');
    await assertNoHorizontalOverflow(page, 'mobile-contact');
  });

  test('T1-F14-05: Interactive elements accept keyboard focus cleanly with no focus trap outside modals', async ({
    page,
  }) => {
    await page.goto('/');
    await skipPreloaderIfVisible(page);

    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
    }
    const activeTag = await page.evaluate(
      () => document.activeElement?.tagName ?? '',
    );
    expect(['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']).toContain(
      activeTag,
    );
  });
});
