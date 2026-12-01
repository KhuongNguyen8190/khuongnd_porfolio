import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  EdgesGeometry,
  FogExp2,
  GridHelper,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
} from 'three';
import { usePreferences } from '../context/PreferencesContext';
import { PROFILE } from '../data/cvData';
import { TIKTOK_CHANNEL, TIKTOK_PINNED_VIDEOS } from '../data/tiktokVideos';
import {
  disposeObjectTree,
  mountPinnedStage,
  type PinnedStageContext,
  type PinnedStageScene,
} from '../three/pinnedStage';
import type { Language } from '../types/portfolio';

interface TikTokSectionCopy {
  eyebrow: string;
  headlinePrimary: string;
  headlineAccent: string;
  subtitle: string;
  watchChannelCta: string;
  copyLink: string;
  copiedLink: string;
  liveFeedBadge: string;
  loadingLabel: string;
  syncedLabel: string;
  fallbackTitle: string;
  fallbackDesc: string;
  reloadEmbed: string;
  tabChannelFeed: string;
  tabPinnedPrefix: string;
  scrollHint: string;
}

const SECTION_COPY: Record<Language, TikTokSectionCopy> = {
  en: {
    eyebrow: '05 · TIKTOK CHANNEL',
    headlinePrimary: 'Latest Videos From',
    headlineAccent: '@khng.ndk',
    subtitle:
      'Live creator feed embedded directly from my TikTok channel — showcasing my newest clips, dev moments, and creative reels straight from TikTok.',
    watchChannelCta: 'Open TikTok @khng.ndk',
    copyLink: 'Copy Channel Link',
    copiedLink: 'Copied Link',
    liveFeedBadge: 'OFFICIAL TIKTOK CREATOR FEED',
    loadingLabel: 'Loading latest videos from @khng.ndk…',
    syncedLabel: 'Live from tiktok.com/@khng.ndk',
    fallbackTitle: 'TikTok Embed Blocked by Browser or Network',
    fallbackDesc:
      'Your browser privacy shield or network blocked TikTok’s embed player. Open @khng.ndk directly on TikTok to watch all latest videos.',
    reloadEmbed: 'Retry Embed',
    tabChannelFeed: 'Channel Feed (@khng.ndk)',
    tabPinnedPrefix: 'Video',
    scrollHint: 'Scroll outside player to continue film',
  },
  vi: {
    eyebrow: '05 · KÊNH TIKTOK',
    headlinePrimary: 'Video Mới Nhất Từ',
    headlineAccent: '@khng.ndk',
    subtitle:
      'Kết nối trực tiếp từ kênh TikTok chính chủ của tôi — tự động hiển thị hồ sơ và các video mới nhất, tiêu biểu nhất ngay trên trang.',
    watchChannelCta: 'Mở Kênh TikTok @khng.ndk',
    copyLink: 'Sao Chép Link Kênh',
    copiedLink: 'Đã Sao Chép',
    liveFeedBadge: 'LUỒNG VIDEO TRỰC TIẾP TỪ TIKTOK',
    loadingLabel: 'Đang tải video mới nhất từ kênh @khng.ndk…',
    syncedLabel: 'Đồng bộ trực tiếp từ tiktok.com/@khng.ndk',
    fallbackTitle: 'Trình Duyệt Hoặc Mạng Đang Chặn Khung Nhúng TikTok',
    fallbackDesc:
      'Trình chặn quảng cáo hoặc bộ lọc bảo mật đang chặn iframe của TikTok. Bạn có thể bấm mở trực tiếp kênh @khng.ndk trên TikTok để xem đầy đủ các video mới nhất.',
    reloadEmbed: 'Thử Tải Lại',
    tabChannelFeed: 'Kênh @khng.ndk (Mới Nhất)',
    tabPinnedPrefix: 'Video',
    scrollHint: 'Cuộn vùng nền ngoài khung để tiếp tục',
  },
};

function TikTokNoteIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
    </svg>
  );
}

function fallbackCopyText(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Lightweight zero-GLB procedural Three.js architectural screening studio backdrop.
 * Shares the app's single WebGLRenderer via mountPinnedStage for unbroken 120fps motion.
 */
function createTikTokStudioScene({ isMobile }: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();
  scene.background = new Color('#0D1015');
  scene.fog = new FogExp2('#0D1015', 0.048);

  const camera = new PerspectiveCamera(42, 16 / 9, 0.1, 80);
  camera.position.set(0.4, 1.35, 7.2);

  scene.add(new AmbientLight('#C8D6E5', 0.45));
  scene.add(new HemisphereLight('#2DD4BF', '#111113', 0.55));

  const keyLight = new DirectionalLight('#5EEAD4', 1.45);
  keyLight.position.set(5, 7, 5);
  scene.add(keyLight);

  const rimLight = new DirectionalLight('#F59E0B', 0.9);
  rimLight.position.set(-6, 4, -4);
  scene.add(rimLight);

  const world = new Group();
  scene.add(world);

  const floorGrid = new GridHelper(34, 34, '#0F766E', '#1A2430');
  floorGrid.position.y = -2.25;
  const gridMaterials = Array.isArray(floorGrid.material)
    ? floorGrid.material
    : [floorGrid.material];
  for (const mat of gridMaterials) {
    mat.transparent = true;
    mat.opacity = 0.24;
  }
  world.add(floorGrid);

  const floorPlane = new Mesh(
    new PlaneGeometry(36, 36),
    new MeshStandardMaterial({
      color: '#0A0D12',
      roughness: 0.92,
      metalness: 0.08,
    }),
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = -2.27;
  world.add(floorPlane);

  const frameGroup = new Group();
  world.add(frameGroup);

  const frameConfigs = [
    { x: -3.9, y: 0.3, z: -2.4, w: 1.55, h: 2.65, rotY: 0.32, color: '#2DD4BF' },
    { x: 4.1, y: 0.4, z: -2.8, w: 1.65, h: 2.8, rotY: -0.3, color: '#5EEAD4' },
    { x: -1.4, y: 1.9, z: -5.4, w: 2.1, h: 1.35, rotY: 0.1, color: '#0F766E' },
    { x: 2.2, y: -0.6, z: -5.0, w: 1.8, h: 2.4, rotY: -0.18, color: '#F59E0B' },
  ] as const;

  const floatingPanels: Array<{ group: Group; baseY: number; phase: number }> = [];

  for (let i = 0; i < frameConfigs.length; i += 1) {
    const cfg = frameConfigs[i]!;
    const panel = new Group();
    panel.position.set(cfg.x, cfg.y, cfg.z);
    panel.rotation.y = cfg.rotY;

    const slabGeo = new BoxGeometry(cfg.w, cfg.h, 0.06);
    const slab = new Mesh(
      slabGeo,
      new MeshStandardMaterial({
        color: '#11161F',
        roughness: 0.45,
        metalness: 0.65,
      }),
    );
    panel.add(slab);

    const border = new LineSegments(
      new EdgesGeometry(slabGeo),
      new LineBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.48,
      }),
    );
    panel.add(border);

    frameGroup.add(panel);
    floatingPanels.push({ group: panel, baseY: cfg.y, phase: i * 1.4 });
  }

  const haloRing = new Mesh(
    new RingGeometry(3.2, 3.24, 64),
    new MeshBasicMaterial({
      color: '#2DD4BF',
      transparent: true,
      opacity: 0.18,
    }),
  );
  haloRing.position.set(0, 0.2, -5.8);
  world.add(haloRing);

  const particleCount = isMobile ? 60 : 120;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    positions[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 14 - 7;
    positions[i * 3 + 1] = ((Math.sin(i * 78.233) * 19341.123 % 1) + 1) * 3.5 - 2.0;
    positions[i * 3 + 2] = -1.5 - Math.abs(Math.sin(i * 45.164)) * 9.5;
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(positions, 3));
  const dustPoints = new Points(
    dustGeo,
    new PointsMaterial({
      color: '#5EEAD4',
      size: 0.045,
      transparent: true,
      opacity: 0.45,
    }),
  );
  world.add(dustPoints);

  return {
    scene,
    camera,
    update: ({ progress, elapsed }) => {
      camera.position.x = MathUtils.lerp(-0.45, 0.55, progress) + Math.sin(elapsed * 0.35) * 0.08;
      camera.position.y = MathUtils.lerp(1.55, 1.05, progress) + Math.cos(elapsed * 0.28) * 0.05;
      camera.position.z = MathUtils.lerp(7.6, 6.2, progress);
      camera.lookAt(0, 0.15, -2.5);

      for (const item of floatingPanels) {
        item.group.position.y = item.baseY + Math.sin(elapsed * 0.75 + item.phase) * 0.12;
      }
      haloRing.rotation.z = elapsed * 0.08 + progress * 0.5;
      dustPoints.rotation.y = elapsed * 0.025 + progress * 0.12;
    },
    dispose: () => {
      disposeObjectTree(scene);
    },
  };
}

const TIKTOK_SCRIPT_ID = 'tiktok-official-embed-js';

export function ChapterDemos() {
  const { lang, pick } = usePreferences();
  const copy = SECTION_COPY[lang];
  const prefersReducedMotion = Boolean(useReducedMotion());
  const headingId = useId();

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageContentRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const embedHostRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [shouldHydrateEmbed, setShouldHydrateEmbed] = useState(false);
  const [embedStatus, setEmbedStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [embedVersion, setEmbedVersion] = useState(0);
  const [activePinnedId, setActivePinnedId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [liveStatusMsg, setLiveStatusMsg] = useState('');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Hydrate official TikTok embed lazily ONLY when Act 05 becomes active or near-active
  // (keeps initial PageSpeed/Lighthouse 100% clean with zero third-party requests on first paint)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const slideHost = section.closest<HTMLElement>('[data-slide-active]');
    const checkActive = () => {
      if (!slideHost || slideHost.dataset.slideActive === '1') {
        setShouldHydrateEmbed(true);
      }
    };

    checkActive();

    if (!slideHost || typeof MutationObserver === 'undefined') {
      return undefined;
    }

    const observer = new MutationObserver(checkActive);
    observer.observe(slideHost, { attributes: true, attributeFilter: ['data-slide-active'] });
    return () => observer.disconnect();
  }, []);

  // Inject TikTok's official embed.js once Act 05 is entered and detect iframe mount cleanly
  useEffect(() => {
    if (!shouldHydrateEmbed || activePinnedId !== null) return undefined;
    const host = embedHostRef.current;
    if (!host) return undefined;

    let cancelled = false;
    const statusRaf = window.requestAnimationFrame(() => {
      if (!cancelled) {
        setEmbedStatus((prev) => (prev === 'ready' ? 'ready' : 'loading'));
      }
    });

    const markReadyIfIframePresent = () => {
      if (cancelled) return false;
      const iframe = host.querySelector('iframe');
      if (iframe) {
        setEmbedStatus('ready');
        return true;
      }
      return false;
    };

    const domObserver = new MutationObserver(() => {
      markReadyIfIframePresent();
    });
    domObserver.observe(host, { childList: true, subtree: true });

    // Remove previous script tag on retry so TikTok's embed.js re-scans the fresh blockquote
    const existing = document.getElementById(TIKTOK_SCRIPT_ID);
    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.id = TIKTOK_SCRIPT_ID;
    script.src = 'https://www.tiktok.com/embed.js';
    script.async = true;
    script.onerror = () => {
      if (!cancelled) setEmbedStatus('fallback');
    };
    document.body.appendChild(script);

    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !markReadyIfIframePresent()) {
        setEmbedStatus('fallback');
      }
    }, 9000);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(statusRaf);
      window.clearTimeout(fallbackTimer);
      domObserver.disconnect();
    };
  }, [shouldHydrateEmbed, embedVersion, activePinnedId]);

  const handleRetryEmbed = useCallback(() => {
    setActivePinnedId(null);
    setShouldHydrateEmbed(true);
    setEmbedStatus('loading');
    setEmbedVersion((v) => v + 1);
  }, []);

  const handleCopyChannelUrl = useCallback(async () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }

    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(PROFILE.tiktokUrl);
        ok = true;
      } else {
        ok = fallbackCopyText(PROFILE.tiktokUrl);
      }
    } catch {
      ok = fallbackCopyText(PROFILE.tiktokUrl);
    }

    if (ok) {
      setCopiedLink(true);
      setLiveStatusMsg(copy.copiedLink);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(false);
        setLiveStatusMsg('');
        copyTimerRef.current = null;
      }, 2200);
    }
  }, [copy.copiedLink]);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return undefined;

    return mountPinnedStage({
      canvas,
      section,
      shadows: false,
      smoothing: 10,
      create: createTikTokStudioScene,
      onProgress: (p) => {
        if (p > 0.005) {
          setShouldHydrateEmbed(true);
        }
        if (stageContentRef.current) {
          const driftY = (0.5 - p) * 10;
          stageContentRef.current.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;
        }
      },
    });
  }, [prefersReducedMotion]);

  return (
    <section
      id="demos"
      ref={sectionRef}
      aria-labelledby={headingId}
      className="relative h-dvh w-full overflow-hidden bg-[#0D1015] text-[#F7F6F2]"
    >
      {/* Architectural Studio Radial Grid Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 58% at 72% 38%, rgba(15, 118, 110, 0.16) 0%, rgba(13, 16, 21, 0) 68%), radial-gradient(ellipse 65% 50% at 18% 82%, rgba(180, 83, 9, 0.10) 0%, rgba(13, 16, 21, 0) 64%), linear-gradient(180deg, #101824 0%, #0D1015 48%, #111113 100%)',
        }}
      />

      {/* Lightweight Three.js Architectural Studio Backdrop */}
      {!prefersReducedMotion ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />
      ) : null}

      {/* Fine Contrast Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(13, 16, 21, 0.86) 0%, rgba(13, 16, 21, 0.56) 52%, rgba(13, 16, 21, 0.72) 100%)',
        }}
      />

      {/* Main Responsive Container */}
      <div
        ref={stageContentRef}
        className="relative z-20 mx-auto flex h-full w-full max-w-6xl flex-col justify-center px-4 pt-16 pb-4 will-change-transform sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Left 4 Columns: @khng.ndk Channel Identity & Actions */}
          <div className="space-y-4 lg:col-span-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="editorial-eyebrow font-bold text-[#5EEAD4]">
                  {copy.eyebrow}
                </span>
                <span aria-hidden="true" className="h-px w-10 bg-[#2DD4BF]/60" />
              </div>

              <h2
                id={headingId}
                className="editorial-display text-2xl font-extrabold tracking-[-0.03em] text-[#F7F6F2] sm:text-3xl lg:text-[2.15rem]"
              >
                <span>{copy.headlinePrimary}</span>{' '}
                <span className="text-[#5EEAD4]">{copy.headlineAccent}</span>
              </h2>

              <p className="editorial-body text-xs leading-relaxed text-[#CBD5E1] sm:text-[13.5px]">
                {copy.subtitle}
              </p>
            </div>

            {/* Channel Identity Card */}
            <div className="arch-surface-dark space-y-3.5 p-4">
              <div className="flex items-center gap-3">
                <img
                  src="/images/avatar.jpg"
                  alt={pick(PROFILE.name)}
                  width={44}
                  height={44}
                  loading="lazy"
                  decoding="async"
                  className="size-11 shrink-0 rounded-full border border-[#2DD4BF]/50 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-bold text-[#F7F6F2]">
                    {pick(PROFILE.name)}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#5EEAD4]">
                    <TikTokNoteIcon className="size-3 shrink-0" />
                    <span>{TIKTOK_CHANNEL.handle}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 border-y border-white/10 py-2 font-mono text-[10.5px] text-[#CBD5E1]">
                <Radio
                  className={`size-3.5 shrink-0 ${
                    embedStatus === 'ready' ? 'text-[#2DD4BF]' : 'text-[#F59E0B]'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">
                  {embedStatus === 'ready' ? copy.syncedLabel : copy.loadingLabel}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <a
                  href={TIKTOK_CHANNEL.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[4px] border border-[#2DD4BF] bg-[#2DD4BF] px-3.5 py-2 font-mono text-[11px] font-extrabold tracking-[0.05em] text-[#090D12] uppercase transition-colors duration-200 hover:border-[#5EEAD4] hover:bg-[#5EEAD4]"
                >
                  <TikTokNoteIcon className="size-3.5 shrink-0" />
                  <span>{copy.watchChannelCta}</span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyChannelUrl}
                    className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-white/20 bg-white/[0.06] px-2.5 py-1.5 font-mono text-[10.5px] font-bold text-[#F7F6F2] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="size-3.5 text-[#2DD4BF]" aria-hidden="true" />
                        <span>{copy.copiedLink}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5 text-[#5EEAD4]" aria-hidden="true" />
                        <span>{copy.copyLink}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleRetryEmbed}
                    className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-white/20 bg-white/[0.06] px-2.5 py-1.5 font-mono text-[10.5px] font-bold text-[#F7F6F2] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                  >
                    <RefreshCw className="size-3.5 text-[#5EEAD4]" aria-hidden="true" />
                    <span>{copy.reloadEmbed}</span>
                  </button>
                </div>

                <span role="status" aria-live="polite" className="sr-only">
                  {liveStatusMsg}
                </span>
              </div>
            </div>

            {/* Optional Pinned Video Tabs (if user adds specific TikTok video IDs in src/data/tiktokVideos.ts) */}
            {TIKTOK_PINNED_VIDEOS.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActivePinnedId(null)}
                  className={`cursor-pointer rounded-[4px] border px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                    activePinnedId === null
                      ? 'border-[#2DD4BF] bg-[#0F766E]/35 text-[#5EEAD4]'
                      : 'border-white/18 bg-white/[0.04] text-[#CBD5E1]'
                  }`}
                >
                  {copy.tabChannelFeed}
                </button>
                {TIKTOK_PINNED_VIDEOS.map((vid, idx) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => setActivePinnedId(vid.id)}
                    className={`cursor-pointer rounded-[4px] border px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                      activePinnedId === vid.id
                        ? 'border-[#2DD4BF] bg-[#0F766E]/35 text-[#5EEAD4]'
                        : 'border-white/18 bg-white/[0.04] text-[#CBD5E1]'
                    }`}
                  >
                    {vid.title ? pick(vid.title) : `${copy.tabPinnedPrefix} 0${idx + 1}`}
                  </button>
                ))}
              </div>
            ) : null}

            <p className="hidden font-mono text-[10px] tracking-[0.12em] text-[#94A3B8] uppercase lg:block">
              {copy.scrollHint}
            </p>
          </div>

          {/* Right 8 Columns: Official Live TikTok @khng.ndk Creator Embed Feed */}
          <div className="arch-surface-dark flex flex-col overflow-hidden p-3 sm:p-4 lg:col-span-8">
            <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/12 pb-2">
              <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
                <TikTokNoteIcon className="size-3.5 text-[#2DD4BF]" />
                <span>{copy.liveFeedBadge}</span>
              </span>

              <a
                href={TIKTOK_CHANNEL.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold text-[#CBD5E1] transition-colors hover:text-[#5EEAD4]"
              >
                <span>tiktok.com/@khng.ndk</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>

            {activePinnedId ? (
              <div className="relative h-[440px] w-full overflow-hidden rounded-[6px] bg-black sm:h-[490px]">
                <iframe
                  key={activePinnedId}
                  title={`TikTok video ${activePinnedId}`}
                  src={`https://www.tiktok.com/player/v1/${activePinnedId}?music_info=1&description=1`}
                  allow="fullscreen; autoplay; encrypted-media"
                  loading="lazy"
                  className="h-full w-full border-0"
                />
              </div>
            ) : (
              <div
                data-lenis-prevent=""
                className="relative flex min-h-[430px] max-h-[520px] w-full flex-col items-center justify-center overflow-y-auto rounded-[6px] bg-[#FFFFFF] p-2 sm:min-h-[470px] sm:p-3"
              >
                {/* Official TikTok Creator Profile Embed — automatically pulls & plays latest videos from @khng.ndk */}
                <div
                  key={embedVersion}
                  ref={embedHostRef}
                  className="flex w-full items-center justify-center"
                >
                  <blockquote
                    className="tiktok-embed"
                    cite={TIKTOK_CHANNEL.creatorEmbedCite}
                    data-unique-id={TIKTOK_CHANNEL.uniqueId}
                    data-embed-type="creator"
                    style={{ maxWidth: '780px', minWidth: '288px', width: '100%', margin: 0 }}
                  >
                    <section>
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={TIKTOK_CHANNEL.creatorEmbedLink}
                        className="font-mono text-xs font-semibold text-[#0F766E] underline"
                      >
                        {TIKTOK_CHANNEL.handle}
                      </a>
                    </section>
                  </blockquote>
                </div>

                {/* Loading overlay until TikTok's official iframe mounts */}
                {embedStatus === 'loading' ? (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#11151C]/95 p-6 text-center">
                    <span
                      aria-hidden="true"
                      className="size-7 animate-spin rounded-full border-2 border-[#2DD4BF]/30 border-t-[#2DD4BF]"
                    />
                    <p className="font-mono text-xs font-semibold text-[#E2E8F0]">
                      {copy.loadingLabel}
                    </p>
                  </div>
                ) : null}

                {/* Graceful fallback if adblocker / strict network blocks tiktok.com/embed.js */}
                {embedStatus === 'fallback' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3.5 bg-[#11151C] p-6 text-center">
                    <span className="inline-flex size-12 items-center justify-center rounded-full border border-[#2DD4BF]/40 bg-[#0F766E]/25 text-[#5EEAD4]">
                      <TikTokNoteIcon className="size-6" />
                    </span>
                    <div className="max-w-md space-y-1.5">
                      <h3 className="font-display text-base font-bold text-[#F7F6F2]">
                        {copy.fallbackTitle}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#CBD5E1]">
                        {copy.fallbackDesc}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <a
                        href={TIKTOK_CHANNEL.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-[#2DD4BF] bg-[#2DD4BF] px-4 py-2 font-mono text-[11px] font-extrabold text-[#090D12] uppercase transition-colors hover:bg-[#5EEAD4]"
                      >
                        <TikTokNoteIcon className="size-3.5" />
                        <span>{copy.watchChannelCta}</span>
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={handleRetryEmbed}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/25 bg-white/10 px-3.5 py-2 font-mono text-[11px] font-bold text-[#F7F6F2] uppercase transition-colors hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                      >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        <span>{copy.reloadEmbed}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default ChapterDemos;
