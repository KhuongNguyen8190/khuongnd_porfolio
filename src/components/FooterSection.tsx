import {
  ArrowUpRight,
  Award,
  Check,
  Copy,
  Crown,
  Gamepad2,
  GitBranch,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Printer,
  Trophy,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import {
  CERTIFICATES,
  EDUCATION_LIST,
  HOBBIES_LIST,
  PROFILE,
} from '../data/cvData';
import { range01, smootherstep } from '../three/pinnedStage';
import {
  applyEyebrowReveal,
  applyHeadlineMaskReveal,
  applyStaggerReveal,
  clampSafeZone,
  dampAnchor,
} from '../three/textChoreography';
import type { HobbyItem } from '../types/portfolio';
import { SofaLoungeBackdrop, type SofaLoungeAnchor } from './SofaLoungeBackdrop';

const HOBBY_ICONS: Record<HobbyItem['icon'], typeof Crown> = {
  chess: Crown,
  soccer: Trophy,
  gamepad: Gamepad2,
};

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  );
}

function legacyCopyText(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

export function FooterSection() {
  const { lang, t, pick } = usePreferences();
  const prefersReducedMotion = Boolean(useReducedMotion());

  const footerRef = useRef<HTMLElement | null>(null);
  const sloganRef = useRef<HTMLDivElement | null>(null);
  const eyebrowRef = useRef<HTMLDivElement | null>(null);
  const eyebrowLineRef = useRef<HTMLSpanElement | null>(null);
  const headlineLine1Ref = useRef<HTMLHeadingElement | null>(null);
  const headlineLine2Ref = useRef<HTMLDivElement | null>(null);
  const contactStripRef = useRef<HTMLDivElement | null>(null);
  const credentialsRef = useRef<HTMLDivElement | null>(null);
  const hobbiesColRef = useRef<HTMLDivElement | null>(null);
  const copyrightRef = useRef<HTMLDivElement | null>(null);

  const rawAnchorRef = useRef<SofaLoungeAnchor>({
    chessXPct: 52,
    chessYPct: 62,
    pullBackT: 0,
  });
  const smoothAnchorRef = useRef({ x: 52, y: 62 });

  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [liveStatusText, setLiveStatusText] = useState('');
  const copyTimerRef = useRef<number | null>(null);
  const lastLiveMsgRef = useRef('');

  const handleAnchor = useCallback((anchor: SofaLoungeAnchor) => {
    rawAnchorRef.current = anchor;
  }, []);

  const handleCopyEmail = useCallback(async () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }

    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(PROFILE.email);
        ok = true;
      } else {
        ok = legacyCopyText(PROFILE.email);
      }
    } catch {
      ok = legacyCopyText(PROFILE.email);
    }

    setCopyStatus(ok ? 'copied' : 'failed');
    let msg = ok
      ? t.footer.copied
      : lang === 'vi'
        ? 'Không thể sao chép'
        : 'Copy failed';
    // VoiceOver skips identical consecutive live-region messages; append NBSP on repeats
    if (msg === lastLiveMsgRef.current) {
      msg += '\u00A0';
    }
    lastLiveMsgRef.current = msg;
    setLiveStatusText('');
    window.requestAnimationFrame(() => {
      setLiveStatusText(msg);
    });

    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
      setLiveStatusText('');
      copyTimerRef.current = null;
    }, 2200);
  }, [lang, t.footer.copied]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const footer = footerRef.current;
    if (!footer) return undefined;

    const slideHost = footer.closest<HTMLElement>('[data-slide-progress]');
    if (!slideHost) {
      applyEyebrowReveal(eyebrowRef.current, eyebrowLineRef.current, 1, 0, 0.1);
      applyHeadlineMaskReveal(headlineLine1Ref.current, 1, 0, 0.1);
      applyHeadlineMaskReveal(headlineLine2Ref.current, 1, 0, 0.1);
      applyStaggerReveal(contactStripRef.current, 1, 0, 0.1, { interactive: true });
      applyStaggerReveal(credentialsRef.current, 1, 0, 0.1, { interactive: true });
      applyStaggerReveal(hobbiesColRef.current, 1, 0, 0.1, { interactive: true });
      applyStaggerReveal(copyrightRef.current, 1, 0, 0.1, { interactive: true });
      return undefined;
    }

    let rafId = 0;
    let smoothP = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const isActive = slideHost.dataset.slideActive === '1';
      if (isActive) {
        const dt = lastTime === 0 ? 1 / 60 : Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const rawP = Number.parseFloat(slideHost.dataset.slideProgress ?? '0') || 0;
        smoothP = dampAnchor(smoothP, rawP, 11, dt);

        const isDesktop = window.innerWidth >= 768;
        const targetX = clampSafeZone(rawAnchorRef.current.chessXPct, 22, 84);
        const targetY = clampSafeZone(rawAnchorRef.current.chessYPct, 26, 84);

        smoothAnchorRef.current.x = dampAnchor(smoothAnchorRef.current.x, targetX, 7, dt);
        smoothAnchorRef.current.y = dampAnchor(smoothAnchorRef.current.y, targetY, 7, dt);

        const driftX = isDesktop
          ? clampSafeZone((smoothAnchorRef.current.x - 50) * 0.2, -10, 10)
          : 0;
        const driftY = isDesktop
          ? clampSafeZone((smoothAnchorRef.current.y - 55) * 0.16, -8, 8)
          : 0;

        // 0. Slogan appears right as the chess piece leaps up (0.06 -> 0.20), exits before pulling back to reveal info (0.34 -> 0.46)
        if (sloganRef.current) {
          const sloganEnter = smootherstep(range01(smoothP, 0.06, 0.20));
          const sloganExit = 1 - smootherstep(range01(smoothP, 0.34, 0.46));
          const sloganOp = sloganEnter * sloganExit;
          const sloganY = (1 - sloganEnter) * 18 - (1 - sloganExit) * 14;
          const sloganScale = 0.96 + sloganEnter * 0.04;
          sloganRef.current.style.opacity = sloganOp.toFixed(3);
          sloganRef.current.style.transform = `translate3d(0, ${sloganY.toFixed(1)}px, 0) scale(${sloganScale.toFixed(4)})`;
        }

        // 1. Eyebrow + hairline draw (after camera pulls back to the lounge)
        applyEyebrowReveal(eyebrowRef.current, eyebrowLineRef.current, smoothP, 0.48, 0.56, {
          driftX: driftX * 0.55,
          driftY: driftY * 0.55,
        });

        // 2. Headline Line 1 & Line 2 (clip-path mask reveal)
        applyHeadlineMaskReveal(headlineLine1Ref.current, smoothP, 0.53, 0.62, {
          offsetY: 26,
          driftX: driftX * 0.75,
          driftY: driftY * 0.75,
        });
        applyHeadlineMaskReveal(headlineLine2Ref.current, smoothP, 0.58, 0.67, {
          offsetY: 20,
          driftX: driftX * 0.75,
          driftY: driftY * 0.75,
        });

        // 3. Quick Contact Strip
        applyStaggerReveal(contactStripRef.current, smoothP, 0.63, 0.72, {
          offsetY: 18,
          driftX: driftX * 0.85,
          driftY: driftY * 0.85,
          interactive: true,
        });

        // 4. Education & Credentials Editorial List
        applyStaggerReveal(credentialsRef.current, smoothP, 0.69, 0.79, {
          offsetY: 20,
          driftX: driftX * 0.92,
          driftY: driftY * 0.92,
          interactive: true,
        });

        // 5. Hobbies & Location + Copyright Footer Line
        applyStaggerReveal(hobbiesColRef.current, smoothP, 0.75, 0.84, {
          offsetY: 18,
          driftX: driftX * 1.0,
          driftY: driftY * 1.0,
          interactive: true,
        });
        applyStaggerReveal(copyrightRef.current, smoothP, 0.81, 0.89, {
          offsetY: 14,
          driftX: driftX * 0.75,
          driftY: driftY * 0.75,
          interactive: true,
        });
      } else {
        lastTime = 0;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  const hiddenInit = prefersReducedMotion
    ? undefined
    : ({ opacity: 0 } as const);
  const hiddenInteractiveInit = prefersReducedMotion
    ? undefined
    : ({ opacity: 0, pointerEvents: 'none' } as const);

  return (
    <footer
      id="contact"
      ref={footerRef}
      className="relative flex h-dvh w-full items-center overflow-hidden bg-[#F7F6F2] pt-16 pb-4 text-[#111113]"
    >
      {/* Live Interactive 3D Japandi Sofa Lounge + Coffee-Table Chess Set */}
      <SofaLoungeBackdrop onAnchor={handleAnchor} />

      {/* Opening Slogan: appears right as the white pawn leaps up (0.06 -> 0.46), fades before pulling back to reveal info */}
      {!prefersReducedMotion ? (
        <div
          ref={sloganRef}
          aria-hidden="true"
          style={{ opacity: 0 }}
          className="pointer-events-none absolute inset-x-0 top-20 z-20 flex flex-col items-center px-4 text-center will-change-[transform,opacity] sm:top-24"
        >
          <div className="arch-surface-light max-w-2xl px-6 py-3.5">
            <span className="block font-mono text-[10.5px] font-bold tracking-[0.2em] text-[#0F5E57] uppercase">
              {lang === 'vi' ? '06 · NƯỚC ĐI CHIẾN LƯỢC' : '06 · STRATEGIC MOVE'}
            </span>
            <p className="editorial-display mt-1 text-balance text-2xl font-extrabold tracking-tight text-[#111113] sm:text-4xl">
              {lang === 'vi' ? 'Mỗi Nước Đi Đều Hướng Tới Kết Quả' : 'Every Move Engineered to Win'}
            </p>
          </div>
        </div>
      ) : null}

      <div className="relative z-20 mx-auto flex max-h-full w-full max-w-6xl flex-col justify-center overflow-y-auto px-4 py-2 sm:px-6 lg:overflow-visible lg:py-0 lg:px-8">
        <div className="space-y-5 sm:space-y-6">
          {/* Top Editorial Masthead (Asymmetric: occupies left 8 cols, leaving sunlit 3D lounge open on right) */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              {/* 1. Eyebrow + Hairline Draw */}
              <div
                ref={eyebrowRef}
                style={hiddenInit}
                className="flex items-center gap-3 will-change-[transform,opacity]"
              >
                <span className="editorial-eyebrow shrink-0 font-semibold text-[#0F766E]">
                  {t.footer.chapterEyebrow}
                </span>
                <span
                  ref={eyebrowLineRef}
                  aria-hidden="true"
                  className="h-px flex-1 bg-[#111113]/25 will-change-[transform,opacity]"
                />
              </div>

              {/* 2. Headline Line 1 & Line 2 (clip-path mask reveal) */}
              <div className="space-y-1.5">
                <h2
                  ref={headlineLine1Ref}
                  style={hiddenInit}
                  className="editorial-display text-3xl font-extrabold text-[#111113] will-change-[transform,opacity] sm:text-4xl lg:text-[2.75rem]"
                >
                  {t.footer.title}
                </h2>
                <div
                  ref={headlineLine2Ref}
                  style={hiddenInit}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 will-change-[transform,opacity]"
                >
                  <p className="text-xs font-medium text-[#2F333A] sm:text-sm">
                    {t.footer.subtitle}
                  </p>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#0F766E] uppercase">
                    <span className="size-1.5 rounded-full bg-[#0F766E]" aria-hidden="true" />
                    <span>{pick(PROFILE.availabilityBadge)}</span>
                  </span>
                </div>
              </div>

              {/* 3. Quick Contact Strip (1-tap Email copy + Phone/Zalo + GitHub) */}
              <div
                ref={contactStripRef}
                style={hiddenInteractiveInit}
                className="flex flex-wrap items-center gap-2 pt-1 will-change-[transform,opacity] sm:gap-2.5"
              >
                {/* 1-Tap Email Copy Button + External role="status" Live Region */}
                <span className="relative inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    data-copied={copyStatus === 'copied' ? '' : undefined}
                    data-failed={copyStatus === 'failed' ? '' : undefined}
                    className="group inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[4px] border border-[#111113] bg-[#111113] px-3.5 py-2 text-xs font-semibold text-[#F7F6F2] transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                  >
                    <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono text-[11.5px] tracking-tight">
                      {PROFILE.email}
                    </span>
                    <span className="inline-flex items-center gap-1 border-l border-white/25 pl-2 font-mono text-[10.5px] uppercase tracking-[0.08em]">
                      {copyStatus === 'copied' ? (
                        <>
                          <Check className="size-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.footer.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5" aria-hidden="true" />
                          <span>{t.footer.copyEmail}</span>
                        </>
                      )}
                    </span>
                  </button>
                  {/* Live status region kept outside button so assistive tech reliably announces copy outcome */}
                  <span
                    role="status"
                    aria-live="polite"
                    className="sr-only"
                  >
                    {liveStatusText}
                  </span>
                </span>

                {/* Phone / Zalo Direct Link */}
                <a
                  href={`tel:${PROFILE.phone}`}
                  className="group inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-[#111113]/25 bg-[#F7F6F2]/94 px-3.5 py-2 text-xs font-semibold text-[#111113] backdrop-blur-xs transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-white hover:text-[#0F5E57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <Phone className="size-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  <span className="font-mono text-[11.5px] font-bold tabular-nums">
                    {PROFILE.phone}
                  </span>
                  <span className="hidden font-mono text-[10.5px] tracking-[0.08em] text-[#525866] uppercase sm:inline">
                    {t.footer.callPhone}
                  </span>
                </a>

                {/* GitHub Link */}
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-10 items-center gap-1.5 rounded-[4px] border border-[#111113]/25 bg-[#F7F6F2]/94 px-3.5 py-2 text-xs font-semibold text-[#111113] backdrop-blur-xs transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-white hover:text-[#0F5E57] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <GitBranch className="size-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  <span className="font-mono text-[11.5px] font-bold">
                    @{PROFILE.handle}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>

                {/* TikTok @khng.ndk Channel Pill */}
                <a
                  href={PROFILE.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`TikTok ${PROFILE.tiktokHandle}`}
                  className="group inline-flex min-h-10 items-center gap-1.5 rounded-[4px] border border-[#0F766E]/45 bg-[#F7F6F2]/95 px-3.5 py-2 text-xs font-semibold text-[#111113] backdrop-blur-xs transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-[#F7F6F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  <TikTokGlyph className="size-3.5 shrink-0 text-[#0F766E] transition-colors duration-200 group-hover:text-[#F7F6F2]" />
                  <span className="font-mono text-[11.5px] font-bold">
                    TikTok {PROFILE.tiktokHandle}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>

          {/* 4 & 5. Asymmetric Education & Credentials Editorial Ledger + Hobbies Column (NO text truncation!) */}
          <div className="grid grid-cols-1 gap-5 pt-4 lg:grid-cols-12 lg:gap-8">
            {/* Left 8 cols: Stacked Editorial Education & Certificate List */}
            <div
              ref={credentialsRef}
              style={hiddenInteractiveInit}
              className="space-y-2.5 will-change-[transform,opacity] lg:col-span-8"
            >
              <h3 className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.14em] text-[#2F333A] uppercase">
                <GraduationCap className="size-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <span>{t.contactForm.educationHeading}</span>
              </h3>

              <ul
                role="list"
                className="divide-y divide-[#111113]/14 border-y border-[#111113]/16 bg-[#F7F6F2]/88 backdrop-blur-sm"
              >
                {EDUCATION_LIST.map((edu) => {
                  const displayPeriod = edu.periodLocalized
                    ? pick(edu.periodLocalized)
                    : edu.period;
                  const displayBadge = edu.badgeLocalized
                    ? pick(edu.badgeLocalized)
                    : edu.badge;

                  return (
                    <li
                      key={edu.id}
                      className="grid grid-cols-1 gap-1 px-2.5 py-2.5 sm:grid-cols-12 sm:items-baseline sm:gap-3"
                    >
                      <span className="font-mono text-[11px] font-semibold tracking-[0.06em] tabular-nums text-[#0F766E] sm:col-span-3">
                        {displayPeriod}
                      </span>
                      <div className="sm:col-span-6">
                        <h4 className="font-display text-sm font-bold text-[#111113] sm:text-[15px]">
                          {pick(edu.institution)}
                        </h4>
                        <p className="mt-0.5 text-xs text-[#2F333A]">
                          {pick(edu.degree)}
                        </p>
                      </div>
                      {displayBadge ? (
                        <span className="font-mono text-[11px] font-bold text-[#111113] sm:col-span-3 sm:text-right">
                          {displayBadge}
                        </span>
                      ) : null}
                    </li>
                  );
                })}

                {CERTIFICATES.map((cert) => (
                  <li
                    key={cert.id}
                    className="grid grid-cols-1 gap-1 px-2.5 py-2.5 sm:grid-cols-12 sm:items-baseline sm:gap-3"
                  >
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#B45309] uppercase sm:col-span-3">
                      <Award className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.contactForm.certificatesHeading}</span>
                    </span>
                    <div className="sm:col-span-6">
                      <h4 className="font-display text-sm font-bold text-[#111113] sm:text-[15px]">
                        {pick(cert.title)}
                      </h4>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#2F333A] sm:col-span-3 sm:text-right">
                      {pick(cert.issuer)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right 4 cols: Hobbies & Location (compact editorial metadata column) */}
            <div
              ref={hobbiesColRef}
              style={hiddenInteractiveInit}
              className="flex flex-col justify-between gap-4 will-change-[transform,opacity] lg:col-span-4"
            >
              <div className="space-y-2.5">
                <h3 className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#2F333A] uppercase">
                  {t.contactForm.interestsHeading}
                </h3>

                <ul
                  role="list"
                  className="divide-y divide-[#111113]/14 border-y border-[#111113]/16 bg-[#F7F6F2]/88 backdrop-blur-sm"
                >
                  {HOBBIES_LIST.map((hobby) => {
                    const HobbyIcon = HOBBY_ICONS[hobby.icon];
                    return (
                      <li
                        key={hobby.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-2"
                      >
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-[#111113]">
                          <HobbyIcon className="size-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                          <span>{pick(hobby.title)}</span>
                        </span>
                        <span className="text-right text-[11px] text-[#2F333A]">
                          {pick(hobby.description)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex items-start gap-2 border-t border-[#111113]/14 pt-2.5 text-xs text-[#2F333A]">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <div>
                  <span className="block font-mono text-[10px] font-semibold tracking-[0.12em] text-[#525866] uppercase">
                    {t.contactForm.addressLabel}
                  </span>
                  <p className="mt-0.5 font-medium text-[#111113]">
                    {pick(PROFILE.address)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 5b. Minimal Editorial Copyright Colophon */}
          <div
            ref={copyrightRef}
            style={hiddenInteractiveInit}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[#111113]/18 pt-3 text-xs text-[#2F333A] will-change-[transform,opacity]"
          >
            <p className="font-medium">{t.footer.copyright}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#111113]/20 bg-[#F7F6F2]/92 px-2.5 py-1 font-mono text-[10.5px] font-semibold tracking-[0.06em] text-[#111113] uppercase transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-white hover:text-[#0F5E57]"
              >
                <Printer className="size-3 shrink-0 text-[#0F766E]" aria-hidden="true" />
                <span>{t.footer.printAction}</span>
              </button>
              <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#111113] uppercase">
                Full-Stack · DevOps · AI
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default FooterSection;
