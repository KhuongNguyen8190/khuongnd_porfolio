import { ArrowDown, Car, Crown, Layers, Monitor, Plane, Ship } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import {
  AIRLINER_CRUISE_BOTTOM_BG,
  AIRLINER_CRUISE_TOP_BG,
  createAirlinerCruiseScene,
} from '../three/airlinerCruiseScene';
import { createBugattiHighwayScene, HIGHWAY_END_BG } from '../three/bugattiHighwayScene';
import { createDesktopZoomScene } from '../three/desktopZoomScene';
import {
  createChessSetTransitionScene,
} from '../three/gltfTransitionScenes';
import {
  mountPinnedStage,
  type PinnedStageContext,
  type PinnedStageScene,
  range01,
  smootherstep,
} from '../three/pinnedStage';
import { createPlaneFlybyScene } from '../three/planeFlybyScene';

interface BaseTransitionProps {
  heightClass: string;
  topBg: string;
  bottomBg: string;
  badgeText?: string;
  introTitle?: string;
  introHint?: string;
  revealEyebrow: string;
  revealTitle: string;
  revealSub: string;
  introIsLight?: boolean;
  revealIsLight?: boolean;
  fadeCanvasOutAtEnd?: boolean;
  hideCenterReveal?: boolean;
  revealRange?: [number, number];
  revealPosition?: 'center' | 'upper';
  icon: 'monitor' | 'plane' | 'prism' | 'chess' | 'ship' | 'car';
  createScene: (ctx: PinnedStageContext) => PinnedStageScene;
  testId: string;
  extraHudUpdate?: (p: number) => void;
}

const DEFAULT_REVEAL_RANGE: [number, number] = [0.66, 0.82];

function toAlphaColor(color: string, alpha: number): string {
  if (color.startsWith('#') && color.length === 7) {
    const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
      .toString(16)
      .padStart(2, '0');
    return `${color}${a}`;
  }
  return color;
}

function Pinned3DTransitionStage({
  heightClass,
  topBg,
  bottomBg,
  badgeText,
  introTitle,
  introHint,
  revealEyebrow,
  revealTitle,
  revealSub,
  introIsLight = false,
  revealIsLight = false,
  fadeCanvasOutAtEnd = false,
  hideCenterReveal = false,
  revealRange = DEFAULT_REVEAL_RANGE,
  revealPosition = 'center',
  icon,
  createScene,
  testId,
  extraHudUpdate,
}: BaseTransitionProps) {
  const [revealStart, revealEnd] = revealRange;
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    return mountPinnedStage({
      canvas,
      section,
      shadows: icon === 'monitor' || icon === 'chess',
      smoothing: 10,
      create: createScene,
      onProgress: (p) => {
        // Intro caption glides upward and vanishes cleanly before the car dashes across
        if (introRef.current) {
          const introFade = 1 - smootherstep(range01(p, 0.02, 0.22));
          introRef.current.style.opacity = introFade.toFixed(3);
          introRef.current.style.transform = `translate3d(0, ${((1 - introFade) * -140).toFixed(1)}px, 0)`;
        }

        // Next-slide reveal emerges during transition and clears before chapter overlap (or car dash)
        if (revealRef.current) {
          if (hideCenterReveal) {
            revealRef.current.style.opacity = '0';
          } else {
            const enter = smootherstep(range01(p, revealStart, revealEnd));
            const exitStart = icon === 'car' ? 0.54 : 0.84;
            const exitEnd = icon === 'car' ? 0.64 : 0.96;
            const exit = 1 - smootherstep(range01(p, exitStart, exitEnd));
            const op = enter * exit;
            const scale = 0.94 + enter * 0.06;
            const y = (1 - enter) * 20;
            revealRef.current.style.opacity = op.toFixed(3);
            revealRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
          }
        }

        // Dissolve WebGL canvas softly into the incoming spatial chapter
        if (fadeCanvasOutAtEnd && canvasRef.current) {
          const canvasAlpha = 1 - smootherstep(range01(p, 0.91, 0.995));
          canvasRef.current.style.opacity = canvasAlpha.toFixed(3);
        }

        extraHudUpdate?.(p);
      },
    });
  }, [
    prefersReducedMotion,
    createScene,
    icon,
    fadeCanvasOutAtEnd,
    hideCenterReveal,
    revealStart,
    revealEnd,
    extraHudUpdate,
  ]);

  const IconEl =
    icon === 'monitor'
      ? Monitor
      : icon === 'plane'
        ? Plane
        : icon === 'chess'
          ? Crown
          : icon === 'ship'
            ? Ship
            : icon === 'car'
              ? Car
              : Layers;

  // Accessible static divider when prefers-reduced-motion is enabled
  if (prefersReducedMotion) {
    return (
      <section
        aria-label={badgeText ?? revealTitle}
        data-testid={testId}
        style={{ background: `linear-gradient(180deg, ${topBg} 0%, ${bottomBg} 100%)` }}
        className="relative z-10 flex min-h-40 items-center justify-center px-6 py-10"
      >
        <div
          className={`flex flex-col items-center gap-2 text-center ${revealIsLight ? 'text-[#0F172A]' : 'text-slate-100'
            }`}
        >
          {badgeText ? (
            <span className="inline-flex items-center gap-2 font-mono text-xs font-bold tracking-[0.2em] uppercase opacity-80">
              <IconEl className="size-3.5" aria-hidden="true" />
              <span>{badgeText}</span>
            </span>
          ) : null}
          <p className="text-lg font-extrabold tracking-tight">{revealTitle}</p>
          <p className="font-mono text-xs opacity-75">{revealSub}</p>
        </div>
      </section>
    );
  }

  const introBadgeTone = introIsLight
    ? 'border-slate-900/18 bg-white/80 text-[#0F172A]'
    : 'border-cyan-200/25 bg-slate-950/65 text-cyan-100';

  const hudBadgeTone = introIsLight && revealIsLight
    ? 'border-slate-900/18 bg-white/80 text-[#0F172A]'
    : 'border-cyan-200/25 bg-slate-950/65 text-cyan-100';

  return (
    <section
      ref={sectionRef}
      aria-label={badgeText ?? revealTitle}
      data-testid={testId}
      className={`pointer-events-none relative z-10 w-full bg-transparent ${heightClass}`}
    >
      <div className="sticky top-0 h-dvh w-full overflow-hidden">
        {/* Live 3D WebGL Canvas */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full will-change-[opacity]"
        />

        {/* Subtle Top & Bottom Feathering */}
        {topBg !== 'transparent' ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 sm:h-12"
            style={{
              background: `linear-gradient(180deg, ${topBg} 0%, ${toAlphaColor(topBg, 0.65)} 45%, transparent 100%)`,
            }}
          />
        ) : null}

        {bottomBg !== 'transparent' ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 sm:h-44"
            style={{
              background: `linear-gradient(0deg, ${bottomBg} 0%, ${toAlphaColor(bottomBg, 0.72)} 42%, transparent 100%)`,
            }}
          />
        ) : null}

        {/* Top Badge (only when badgeText is provided) */}
        {badgeText ? (
          <div className="pointer-events-none absolute inset-x-0 top-20 z-20 mx-auto flex max-w-7xl items-center justify-start px-4 sm:px-6 lg:px-8">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.16em] uppercase shadow-sm backdrop-blur-md ${hudBadgeTone}`}
            >
              <IconEl className="size-3.5 text-[#2DD4BF]" aria-hidden="true" />
              <span>{badgeText}</span>
            </span>
          </div>
        ) : null}

        {/* Opening Prompt — centered on screen, glides upward & away on scroll */}
        {introTitle || introHint ? (
          <div
            ref={introRef}
            className="pointer-events-none absolute inset-0 z-20 mx-auto flex max-w-2xl flex-col items-center justify-center px-4 text-center will-change-transform"
          >
            {introTitle ? (
              <p
                className={`rounded-2xl px-6 py-3 text-balance text-xl font-extrabold tracking-tight sm:text-3xl ${introIsLight
                  ? 'border border-white/80 bg-white/88 text-[#0F172A] shadow-xl backdrop-blur-md'
                  : 'bg-slate-950/65 text-white shadow-xl backdrop-blur-md'
                  }`}
              >
                {introTitle}
              </p>
            ) : null}
            {introHint ? (
              <span
                className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-mono text-[11px] font-bold shadow-md backdrop-blur-md ${introBadgeTone}`}
              >
                <ArrowDown className="size-3.5 animate-bounce" aria-hidden="true" />
                <span>{introHint}</span>
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Closing Destination Reveal (appears after zoom / fly-by / chess jump completes) */}
        <div
          ref={revealRef}
          style={{ opacity: 0 }}
          className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center px-6 text-center will-change-transform ${revealPosition === 'upper' ? 'justify-start pt-32 sm:pt-36' : 'justify-center'
            }`}
        >
          <div
            className={`max-w-xl rounded-2xl border px-6 py-5 shadow-2xl backdrop-blur-md ${revealIsLight
              ? 'border-slate-900/14 bg-white/90 text-[#0F172A]'
              : 'border-cyan-300/28 bg-[#0B1424]/84 text-slate-100'
              }`}
          >
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-[0.2em] uppercase ${revealIsLight ? 'text-[#0F766E]' : 'text-[#2DD4BF]'
                }`}
            >
              <Layers className="size-3.5" aria-hidden="true" />
              <span>{revealEyebrow}</span>
            </span>
            <h2 className="mt-2 text-balance text-2xl font-extrabold tracking-tight sm:text-4xl">
              {revealTitle}
            </h2>
            <p className="mt-1.5 font-mono text-xs font-medium opacity-85 sm:text-sm">
              {revealSub}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 0. Opening Intro → Hero                                            */
/* ------------------------------------------------------------------ */

export function BugattiHighwayIntro() {
  const { lang } = usePreferences();

  return (
    <Pinned3DTransitionStage
      testId="intro-bugatti-highway"
      heightClass="h-[210dvh]"
      topBg="transparent"
      bottomBg={HIGHWAY_END_BG}
      icon="car"
      introIsLight
      revealIsLight
      revealRange={[0.28, 0.44]}
      revealPosition="upper"
      createScene={createBugattiHighwayScene}
      introTitle={
        lang === 'vi'
          ? 'Nguyễn Duy Khương · Full-Stack, DevOps & AI'
          : 'Nguyen Duy Khuong · Full-Stack, DevOps & AI'
      }
      introHint={lang === 'vi' ? 'Cuộn xuống để khám phá' : 'Scroll down to explore'}
      revealEyebrow={lang === 'vi' ? 'KHỞI HÀNH · TƯ DUY HIỆU NĂNG' : 'IGNITION · PERFORMANCE FIRST'}
      revealTitle={lang === 'vi' ? 'Tốc Độ Kiến Tạo Hệ Thống' : 'Engineered for Pure Velocity'}
      revealSub={
        lang === 'vi'
          ? 'Từ ý tưởng đến sản phẩm Full-Stack — mượt mà trên từng mili-giây'
          : 'From concept to production Full-Stack — tuned for every millisecond'
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* 1. Hero → ALI CORP                                                 */
/* ------------------------------------------------------------------ */

export function DesktopZoomTransition() {
  const { lang } = usePreferences();

  return (
    <Pinned3DTransitionStage
      testId="transition-desktop-zoom"
      heightClass="h-[200dvh]"
      topBg="transparent"
      bottomBg="#0F1926"
      icon="monitor"
      fadeCanvasOutAtEnd
      hideCenterReveal
      createScene={createDesktopZoomScene}
      revealEyebrow="ALI TECHNOLOGY JSC · 05/2026 – 10/2026"
      revealTitle={lang === 'vi' ? 'ALI CORP // KINH NGHIỆM HỆ THỐNG THỰC CHIẾN' : 'ALI CORP // PRODUCTION INFRASTRUCTURE'}
      revealSub="29 Linux VMs · 99.9% SLA · Observability & WAF · Gemini AI RCA"
    />
  );
}

/* ------------------------------------------------------------------ */
/* 2. ALI CORP → Skills & AI                                          */
/* ------------------------------------------------------------------ */

export function PlaneFlybyTransition() {
  const { lang } = usePreferences();
  const createFlybyNight = useCallback(
    (ctx: PinnedStageContext) => createPlaneFlybyScene(ctx, 'night'),
    [],
  );

  return (
    <Pinned3DTransitionStage
      testId="transition-plane-night"
      heightClass="h-[200dvh]"
      topBg="#0F1926"
      bottomBg="#101528"
      icon="plane"
      introIsLight={false}
      revealIsLight={false}
      fadeCanvasOutAtEnd
      revealRange={[0.30, 0.48]}
      revealPosition="upper"
      createScene={createFlybyNight}
      revealEyebrow={lang === 'vi' ? 'VƯỢT NGƯỠNG VẬN HÀNH · -95% MTTR' : 'ELEVATING OPERATIONS · -95% MTTR'}
      revealTitle={
        lang === 'vi' ? 'Làm Chủ Hạ Tầng & Tự Động Hóa AI' : 'Commanding Cloud & AI Altitude'
      }
      revealSub={
        lang === 'vi'
          ? 'Linux HA · Ansible IaC · ELK Stack · AIOps tự động chẩn đoán sự cố'
          : 'Linux HA · Ansible IaC · ELK Stack · Autonomous AIOps Diagnostics'
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* 3. Skills & AI → Projects                                          */
/* ------------------------------------------------------------------ */

export function PrismApertureTransition() {
  const { lang } = usePreferences();

  return (
    <Pinned3DTransitionStage
      testId="transition-prism-aperture"
      heightClass="h-[280dvh]"
      topBg={AIRLINER_CRUISE_TOP_BG}
      bottomBg={AIRLINER_CRUISE_BOTTOM_BG}
      icon="ship"
      introIsLight={false}
      revealIsLight
      fadeCanvasOutAtEnd
      revealRange={[0.56, 0.72]}
      revealPosition="upper"
      createScene={createAirlinerCruiseScene}
      revealEyebrow={lang === 'vi' ? 'SẢN PHẨM THỰC TẾ · TRỌN GÓI' : 'END-TO-END DELIVERY · LIVE BUILDS'}
      revealTitle={
        lang === 'vi' ? 'Đóng Gói Sản Phẩm Trọn Gói' : 'End-to-End Product Delivery'
      }
      revealSub={
        lang === 'vi'
          ? 'Từ thiết kế, mã nguồn đến triển khai — 4 hệ thống thực chiến & 7 kho mã nguồn'
          : 'From architecture & code to production — 4 live platforms & 7 GitHub repos'
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* 4. Projects → Contact                                              */
/* ------------------------------------------------------------------ */

export function ChessEndgameTransition() {
  const { lang } = usePreferences();

  return (
    <Pinned3DTransitionStage
      testId="transition-chess-endgame"
      heightClass="h-[195dvh]"
      topBg="#F5EFE2"
      bottomBg="#F6F3EC"
      icon="chess"
      introIsLight
      revealIsLight
      fadeCanvasOutAtEnd
      revealRange={[0.40, 0.58]}
      revealPosition="upper"
      createScene={createChessSetTransitionScene}
      revealEyebrow={lang === 'vi' ? 'NƯỚC ĐI CHIẾN LƯỢC · HỢP TÁC' : 'STRATEGIC MOVE · COLLABORATION'}
      revealTitle={
        lang === 'vi' ? 'Mỗi Nước Đi Đều Hướng Tới Kết Quả' : 'Every Move Engineered to Win'
      }
      revealSub={
        lang === 'vi'
          ? 'Sẵn sàng đồng hành xây dựng Web App, POS, AI & Hạ tầng Server cho dự án của bạn'
          : 'Ready to partner on Web Apps, POS, AI & Cloud Infrastructure for your next build'
      }
    />
  );
}
