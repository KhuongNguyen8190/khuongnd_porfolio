import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Play,
  Radio,
  RefreshCw,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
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
  clamp01,
  disposeObjectTree,
  mountPinnedStage,
  smootherstep,
  type PinnedStageContext,
  type PinnedStageScene,
} from '../three/pinnedStage';
import type { Language } from '../types/portfolio';

interface TikTokChapterCopy {
  eyebrow: string;
  headlinePrimary: string;
  headlineAccent: string;
  subtitle: string;
  watchChannelCta: string;
  liveFeedBadge: string;
  creatorCardBadge: string;
  creatorCardTitle: string;
  creatorCardDesc: string;
  channelHighlights: readonly string[];
  copyChannelLink: string;
  channelLinkCopied: string;
  openTikTokProfile: string;
  reloadFeedLabel: string;
  loadingFeedTitle: string;
  loadingFeedHint: string;
  blockedFallbackNote: string;
  feedModeChannel: string;
  pinnedVideoPrefix: string;
}

const TIKTOK_COPY: Record<Language, TikTokChapterCopy> = {
  vi: {
    eyebrow: '05 · KÊNH TIKTOK CHÍNH THỨC',
    headlinePrimary: 'Video Mới Nhất Từ',
    headlineAccent: '@khng.ndk',
    subtitle:
      'Đồng bộ trực tiếp các video mới nhất từ kênh TikTok chính thức của Nguyễn Duy Khương (@khng.ndk).',
    watchChannelCta: 'Mở Kênh TikTok @khng.ndk',
    liveFeedBadge: 'TIKTOK CREATOR EMBED · ĐỒNG BỘ TRỰC TIẾP',
    creatorCardBadge: 'CREATOR PROFILE · TIKTOK',
    creatorCardTitle: 'Nguyễn Duy Khương · @khng.ndk',
    creatorCardDesc:
      'Theo dõi các video mới nhất được tải trực tiếp từ kênh TikTok @khng.ndk — chia sẻ quá trình lập trình, công nghệ, AI Coding và góc nhìn thực tế.',
    channelHighlights: [
      'Đồng bộ tự động danh sách video mới nhất từ @khng.ndk',
      'Xem nhanh trực tiếp ngay trên trang hoặc mở ứng dụng TikTok',
      'Quét mã hoặc sao chép liên kết tiktok.com/@khng.ndk',
    ],
    copyChannelLink: 'Sao chép link kênh',
    channelLinkCopied: 'Đã sao chép link',
    openTikTokProfile: 'Xem Toàn Bộ Video Trên TikTok',
    reloadFeedLabel: 'Tải lại khung TikTok',
    loadingFeedTitle: 'Đang kết nối trình phát chính thức từ TikTok (@khng.ndk)…',
    loadingFeedHint:
      'Nếu trình duyệt chặn cookie/script bên thứ ba khiến khung nhúng không hiển thị, bạn có thể mở trực tiếp kênh TikTok bên dưới.',
    blockedFallbackNote:
      'Trình chặn quảng cáo hoặc chế độ bảo mật trình duyệt đang ẩn widget nhúng TikTok. Nhấn nút bên dưới để xem toàn bộ video mới nhất trên @khng.ndk.',
    feedModeChannel: 'Feed Kênh @khng.ndk',
    pinnedVideoPrefix: 'Video #',
  },
  en: {
    eyebrow: '05 · OFFICIAL TIKTOK CHANNEL',
    headlinePrimary: 'Latest Videos From',
    headlineAccent: '@khng.ndk',
    subtitle:
      'Live creator feed pulling the latest videos directly from Nguyen Duy Khuong’s official TikTok channel (@khng.ndk).',
    watchChannelCta: 'Open TikTok @khng.ndk',
    liveFeedBadge: 'TIKTOK CREATOR EMBED · LIVE FEED',
    creatorCardBadge: 'CREATOR PROFILE · TIKTOK',
    creatorCardTitle: 'Nguyen Duy Khuong · @khng.ndk',
    creatorCardDesc:
      'Watch the newest videos streamed directly from TikTok @khng.ndk — covering software engineering, AI coding workflows, tech builds, and daily creator updates.',
    channelHighlights: [
      'Automatically syncs the latest public videos from @khng.ndk',
      'Browse inline via official TikTok widget or open in TikTok',
      'Quick-scan badge or 1-click copy for tiktok.com/@khng.ndk',
    ],
    copyChannelLink: 'Copy channel URL',
    channelLinkCopied: 'Link copied',
    openTikTokProfile: 'Watch All Videos on TikTok',
    reloadFeedLabel: 'Reload TikTok embed',
    loadingFeedTitle: 'Connecting official TikTok Creator feed (@khng.ndk)…',
    loadingFeedHint:
      'If strict browser tracking protection blocks third-party embeds, open the @khng.ndk TikTok channel directly below.',
    blockedFallbackNote:
      'Your browser privacy shield blocked the third-party TikTok widget. Click below to watch the latest videos directly on @khng.ndk.',
    feedModeChannel: 'Live @khng.ndk Feed',
    pinnedVideoPrefix: 'Video #',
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
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.13V9.4a6.33 6.33 0 0 0-1-.08A6.34 6.34 0 0 0 3 15.66a6.34 6.34 0 0 0 10.86 4.49 6.28 6.28 0 0 0 1.86-4.48V8.74a8.16 8.16 0 0 0 4.77 1.52V6.81a4.85 4.85 0 0 1-.9-.12Z" />
    </svg>
  );
}

function ChannelQrBadge() {
  const pattern = [
    '1111111010101111111',
    '1000001001011000001',
    '1011101011101011101',
    '1011101000111011101',
    '1011101010101011101',
    '1000001001101000001',
    '1111111010101111111',
    '0000000011010000000',
    '1011011100101101011',
    '0100100000010011100',
    '1101110000011100101',
    '0000000010110101010',
    '1111111001101010111',
    '1000001011010100010',
    '1011101000101110101',
    '1011101011010011011',
    '1011101010111010100',
    '1000001001001101011',
    '1111111010110110111',
  ];

  return (
    <div
      aria-hidden="true"
      className="relative inline-flex size-24 shrink-0 items-center justify-center rounded-[6px] border border-white/20 bg-[#F7F6F2] p-2 text-[#111113]"
    >
      <svg viewBox="0 0 19 19" className="size-full" shapeRendering="crispEdges">
        {pattern.map((row, y) =>
          row.split('').map((cell, x) =>
            cell === '1' ? (
              <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#111113" />
            ) : null,
          ),
        )}
      </svg>
      <span className="absolute inline-flex size-6 items-center justify-center rounded-[4px] border border-[#111113]/20 bg-[#F7F6F2] text-[#0F766E] shadow-xs">
        <TikTokNoteIcon className="size-3.5" />
      </span>
    </div>
  );
}

/**
 * Lightweight zero-GLB Three.js Architectural Screening Studio scene.
 * Bridges Act 04's dusk ocean horizon with Act 06's warm architectural lounge.
 */
function createDemosStudioScene(
  ctx: PinnedStageContext,
  activeFrameRef: MutableRefObject<number>,
): PinnedStageScene {
  const scene = new Scene();
  const bg = new Color('#0D1015');
  scene.background = bg;
  scene.fog = new FogExp2('#0D1015', 0.044);

  const camera = new PerspectiveCamera(44, 16 / 9, 0.1, 60);
  camera.position.set(-1.1, 0.42, 6.2);

  const hemi = new HemisphereLight('#94A3B8', '#090C10', 0.9);
  const ambient = new AmbientLight('#1E293B', 0.45);
  const tealRim = new DirectionalLight('#2DD4BF', 2.15);
  tealRim.position.set(4.8, 3.6, 3.2);
  const warmKey = new DirectionalLight('#F59E0B', 1.25);
  warmKey.position.set(-5.2, 2.4, 4.0);
  scene.add(hemi, ambient, tealRim, warmKey);

  const grid = new GridHelper(26, 26, new Color('#134E4A'), new Color('#1E293B'));
  grid.position.set(0, -2.25, -1.5);
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const m of gridMats) {
    m.transparent = true;
    m.opacity = 0.34;
  }
  scene.add(grid);

  const ringGroup = new Group();
  ringGroup.position.set(1.35, 0.15, -2.4);
  scene.add(ringGroup);

  const outerRingGeo = new RingGeometry(2.55, 2.58, ctx.isMobile ? 48 : 72);
  const outerRingMat = new MeshBasicMaterial({
    color: '#2DD4BF',
    transparent: true,
    opacity: 0.22,
  });
  const outerRing = new Mesh(outerRingGeo, outerRingMat);
  outerRing.rotation.x = -0.42;
  outerRing.rotation.y = -0.28;
  ringGroup.add(outerRing);

  const innerRingGeo = new RingGeometry(1.72, 1.74, ctx.isMobile ? 40 : 64);
  const innerRingMat = new MeshBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.16,
  });
  const innerRing = new Mesh(innerRingGeo, innerRingMat);
  innerRing.rotation.x = 0.36;
  innerRing.rotation.y = 0.24;
  ringGroup.add(innerRing);

  // Vertical 9:16 TikTok-proportioned holographic monoliths in the 3D background
  const framesRoot = new Group();
  scene.add(framesRoot);

  const bezelGeo = new BoxGeometry(1.08, 1.88, 0.06);
  const screenGeo = new PlaneGeometry(0.96, 1.72);
  const tickBarGeo = new BoxGeometry(0.78, 0.025, 0.02);
  const edgesGeo = new EdgesGeometry(bezelGeo);

  interface FrameRig {
    group: Group;
    screenMat: MeshStandardMaterial;
    edgeMat: LineBasicMaterial;
    tickMat: MeshBasicMaterial;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseRotY: number;
    highlight: number;
  }

  const frameRigs: FrameRig[] = [];
  const layouts = [
    { x: -2.55, y: 0.28, z: -2.2, rotY: 0.28 },
    { x: -0.75, y: -0.18, z: -1.7, rotY: 0.12 },
    { x: 1.45, y: 0.24, z: -1.4, rotY: -0.18 },
    { x: 3.05, y: -0.14, z: -2.1, rotY: -0.34 },
  ];

  layouts.forEach((slot, idx) => {
    const group = new Group();
    group.position.set(slot.x, slot.y, slot.z);
    group.rotation.y = slot.rotY;

    const bezelMat = new MeshStandardMaterial({
      color: '#131720',
      metalness: 0.76,
      roughness: 0.3,
    });
    const bezel = new Mesh(bezelGeo, bezelMat);
    group.add(bezel);

    const screenMat = new MeshStandardMaterial({
      color: '#0F172A',
      emissive: new Color(idx === 0 ? '#0F766E' : '#111827'),
      emissiveIntensity: idx === 0 ? 0.55 : 0.16,
      metalness: 0.35,
      roughness: 0.22,
    });
    const screen = new Mesh(screenGeo, screenMat);
    screen.position.z = 0.034;
    group.add(screen);

    const edgeMat = new LineBasicMaterial({
      color: idx === 0 ? '#2DD4BF' : '#334155',
      transparent: true,
      opacity: idx === 0 ? 0.85 : 0.38,
    });
    const wireframe = new LineSegments(edgesGeo, edgeMat);
    group.add(wireframe);

    const tickMat = new MeshBasicMaterial({
      color: idx === 0 ? '#5EEAD4' : '#475569',
      transparent: true,
      opacity: 0.75,
    });
    const tickBar = new Mesh(tickBarGeo, tickMat);
    tickBar.position.set(0, -0.76, 0.04);
    group.add(tickBar);

    framesRoot.add(group);
    frameRigs.push({
      group,
      screenMat,
      edgeMat,
      tickMat,
      baseX: slot.x,
      baseY: slot.y,
      baseZ: slot.z,
      baseRotY: slot.rotY,
      highlight: idx === 0 ? 1 : 0,
    });
  });

  const particleCount = ctx.isMobile ? 72 : 148;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    const t1 = ((i * 0.61803398875) % 1) - 0.5;
    const t2 = ((i * 0.38196601125) % 1) - 0.5;
    const t3 = ((i * 0.75487766625) % 1) - 0.5;
    positions[i * 3] = t1 * 13.5;
    positions[i * 3 + 1] = t2 * 6.2;
    positions[i * 3 + 2] = t3 * 7.5 - 1.2;
  }
  const particleGeo = new BufferGeometry();
  particleGeo.setAttribute('position', new BufferAttribute(positions, 3));
  const particleMat = new PointsMaterial({
    color: '#5EEAD4',
    size: ctx.isMobile ? 0.042 : 0.034,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const particles = new Points(particleGeo, particleMat);
  scene.add(particles);

  const activeTeal = new Color('#0F766E');
  const idleSlate = new Color('#111827');
  const activeEdge = new Color('#2DD4BF');
  const idleEdge = new Color('#334155');

  return {
    scene,
    camera,
    update: ({ progress, elapsed, delta }) => {
      const p = clamp01(progress);
      const dolly = smootherstep(p);

      camera.position.x = MathUtils.lerp(-1.15, 1.18, dolly);
      camera.position.y = MathUtils.lerp(0.46, 0.08, dolly) + Math.sin(elapsed * 0.55) * 0.04;
      camera.position.z = MathUtils.lerp(6.25, 4.95, Math.sin(p * Math.PI) * 0.65 + dolly * 0.35);
      camera.lookAt(MathUtils.lerp(-0.25, 0.65, dolly), 0.04, -1.75);

      outerRing.rotation.z = p * Math.PI * 0.85 + elapsed * 0.08;
      innerRing.rotation.z = -p * Math.PI * 1.1 - elapsed * 0.11;

      const selectedIdx = activeFrameRef.current;
      const damp = 1 - Math.exp(-8 * Math.max(0.001, delta));

      for (let i = 0; i < frameRigs.length; i += 1) {
        const rig = frameRigs[i];
        if (!rig) continue;
        const targetH = i === selectedIdx ? 1 : 0;
        rig.highlight += (targetH - rig.highlight) * damp;

        const wave = Math.sin(elapsed * 0.9 + i * 1.35) * 0.055;
        const scrubShift = (p - 0.5) * (0.35 + i * 0.08);
        rig.group.position.x = rig.baseX - scrubShift * 0.45;
        rig.group.position.y = rig.baseY + wave + rig.highlight * 0.08;
        rig.group.position.z = rig.baseZ + rig.highlight * 0.42;
        rig.group.rotation.y = rig.baseRotY + (0.5 - p) * 0.14;

        rig.screenMat.emissive.copy(idleSlate).lerp(activeTeal, rig.highlight);
        rig.screenMat.emissiveIntensity = 0.16 + rig.highlight * 0.48;
        rig.edgeMat.color.copy(idleEdge).lerp(activeEdge, rig.highlight);
        rig.edgeMat.opacity = 0.34 + rig.highlight * 0.56;
        rig.tickMat.opacity = 0.35 + rig.highlight * 0.55;
      }

      particles.rotation.y = p * 0.32 + elapsed * 0.025;
      particles.position.y = (p - 0.5) * 0.28;
    },
    dispose: () => {
      disposeObjectTree(scene);
    },
  };
}

function fallbackCopyText(text: string): boolean {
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

const TIKTOK_SCRIPT_ID = 'tiktok-official-embed-script';

function injectTikTokEmbedScript(forceReload = false): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(TIKTOK_SCRIPT_ID);
  if (existing && !forceReload) return;
  if (existing && forceReload) {
    existing.remove();
  }
  const script = document.createElement('script');
  script.id = TIKTOK_SCRIPT_ID;
  script.src = `https://www.tiktok.com/embed.js${forceReload ? `?t=${Date.now()}` : ''}`;
  script.async = true;
  document.body.appendChild(script);
}

export function ChapterDemos() {
  const { lang, pick } = usePreferences();
  const copy = TIKTOK_COPY[lang];
  const prefersReducedMotion = Boolean(useReducedMotion());

  const headingId = useId();

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContentRef = useRef<HTMLDivElement | null>(null);
  const embedHostRef = useRef<HTMLDivElement | null>(null);
  const activeFrameRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  // 'channel' renders official TikTok Creator Profile Feed (@khng.ndk's real latest videos);
  // numeric index renders an individual pinned TikTok video player if configured in tiktokVideos.ts.
  const [selectedVideoIdx, setSelectedVideoIdx] = useState<number | 'channel'>('channel');
  const [embedHydrated, setEmbedHydrated] = useState(false);
  const [embedSlowOrBlocked, setEmbedSlowOrBlocked] = useState(false);
  const [embedSeed, setEmbedSeed] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [liveStatusMsg, setLiveStatusMsg] = useState('');

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Lazily load TikTok's official embed.js ONLY when Act 05 becomes active in the continuous timeline
  // so initial Lighthouse CWV stays 99-100 with zero render-blocking third-party scripts!
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const slideHost = section.closest<HTMLElement>('[data-slide-active]');
    let activated = false;

    const tryActivate = () => {
      if (activated) return;
      const isActive = slideHost ? slideHost.dataset.slideActive === '1' : true;
      if (isActive) {
        activated = true;
        injectTikTokEmbedScript(false);
      }
    };

    tryActivate();

    const observer =
      slideHost && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(tryActivate)
        : null;
    if (slideHost && observer) {
      observer.observe(slideHost, { attributes: true, attributeFilter: ['data-slide-active'] });
    }

    return () => {
      observer?.disconnect();
    };
  }, []);

  // Watch embedHostRef for TikTok's injected <iframe> so we can smoothly hide the skeleton
  useEffect(() => {
    if (selectedVideoIdx !== 'channel') return undefined;
    const host = embedHostRef.current;
    if (!host) return undefined;

    const checkIframe = () => {
      if (host.querySelector('iframe')) {
        setEmbedHydrated(true);
        setEmbedSlowOrBlocked(false);
      }
    };

    checkIframe();
    const mut = new MutationObserver(checkIframe);
    mut.observe(host, { childList: true, subtree: true });

    const fallbackTimer = window.setTimeout(() => {
      if (!host.querySelector('iframe')) {
        setEmbedSlowOrBlocked(true);
      }
    }, 6500);

    return () => {
      mut.disconnect();
      window.clearTimeout(fallbackTimer);
    };
  }, [selectedVideoIdx, embedSeed]);

  const handleReloadEmbed = useCallback(() => {
    setEmbedHydrated(false);
    setEmbedSlowOrBlocked(false);
    setEmbedSeed((prev) => prev + 1);
    window.setTimeout(() => {
      injectTikTokEmbedScript(true);
    }, 40);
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
      setLiveStatusMsg(copy.channelLinkCopied);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedLink(false);
        setLiveStatusMsg('');
        copyTimerRef.current = null;
      }, 2200);
    }
  }, [copy.channelLinkCopied]);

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
      create: (ctx) => createDemosStudioScene(ctx, activeFrameRef),
      onProgress: (p) => {
        activeFrameRef.current = Math.min(3, Math.floor(clamp01(p) * 4));
        if (stageContentRef.current) {
          const driftY = (0.5 - p) * 10;
          stageContentRef.current.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;
        }
      },
    });
  }, [prefersReducedMotion]);

  const activePinnedVideo =
    typeof selectedVideoIdx === 'number' ? TIKTOK_PINNED_VIDEOS[selectedVideoIdx] : undefined;

  return (
    <section
      id="demos"
      ref={sectionRef}
      aria-labelledby={headingId}
      className="relative h-dvh w-full overflow-hidden bg-[#0D1015] text-[#F7F6F2]"
    >
      {/* Architectural Studio Radial Grid & Dusk-to-Lounge Continuity Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 58% at 72% 38%, rgba(15, 118, 110, 0.16) 0%, rgba(13, 16, 21, 0) 68%), radial-gradient(ellipse 65% 50% at 18% 82%, rgba(180, 83, 9, 0.10) 0%, rgba(13, 16, 21, 0) 64%), linear-gradient(180deg, #101824 0%, #0D1015 48%, #111113 100%)',
        }}
      />

      {/* Live Three.js Architectural 9:16 Monolith Studio Canvas (shared single WebGL context) */}
      {!prefersReducedMotion ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />
      ) : null}

      {/* Studio Contrast Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(13, 16, 21, 0.86) 0%, rgba(13, 16, 21, 0.56) 52%, rgba(13, 16, 21, 0.74) 100%)',
        }}
      />

      {/* Main Responsive Viewport Container */}
      <div
        ref={stageContentRef}
        className="relative z-20 mx-auto flex h-full w-full max-w-6xl flex-col justify-center px-4 pt-16 pb-4 will-change-transform sm:px-6 lg:px-8"
      >
        <div className="space-y-3.5 sm:space-y-4">
          {/* Top Editorial Masthead + Direct TikTok @khng.ndk CTA */}
          <div className="flex flex-col justify-between gap-3 border-b border-white/14 pb-3 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-1.5">
              <div className="flex items-center gap-3">
                <span className="editorial-eyebrow font-bold text-[#5EEAD4]">
                  {copy.eyebrow}
                </span>
                <span aria-hidden="true" className="h-px w-12 bg-[#2DD4BF]/60" />
                <span className="hidden font-mono text-[10.5px] font-semibold tracking-[0.12em] text-[#CBD5E1] uppercase sm:inline">
                  {TIKTOK_CHANNEL.handle}
                </span>
              </div>

              <h2
                id={headingId}
                className="editorial-display text-2xl font-extrabold tracking-[-0.03em] text-[#F7F6F2] sm:text-3xl lg:text-[2.2rem]"
              >
                <span>{copy.headlinePrimary}</span>{' '}
                <span className="text-[#5EEAD4]">{copy.headlineAccent}</span>
              </h2>

              <p className="editorial-body text-xs leading-relaxed text-[#CBD5E1] sm:text-[13px]">
                {copy.subtitle}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReloadEmbed}
                title={copy.reloadFeedLabel}
                aria-label={copy.reloadFeedLabel}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/22 bg-[#141820]/90 px-3 py-2 font-mono text-[11px] font-bold tracking-[0.06em] text-[#E2E8F0] uppercase transition-[border-color,color] duration-200 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
              >
                <RefreshCw className="size-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                <span className="hidden sm:inline">{copy.reloadFeedLabel}</span>
              </button>

              <a
                href={PROFILE.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-[#2DD4BF] bg-[#2DD4BF] px-3.5 py-2 font-mono text-[11px] font-extrabold tracking-[0.05em] text-[#090D12] uppercase transition-[background-color,border-color] duration-200 hover:border-[#5EEAD4] hover:bg-[#5EEAD4]"
              >
                <TikTokNoteIcon className="size-3.5 shrink-0" />
                <span>{copy.watchChannelCta}</span>
                <ArrowUpRight
                  className="size-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>

          {/* 12-Column Split: Left @khng.ndk Channel Identity (4 cols) + Right Official Live TikTok Video Feed (8 cols) */}
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-5">
            {/* Left 4 Columns: Official @khng.ndk Creator Identity & QR */}
            <div className="arch-surface-dark flex flex-col justify-between gap-3.5 p-4 lg:col-span-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
                  <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
                    {copy.creatorCardBadge}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#2DD4BF]">
                    <span className="size-1.5 rounded-full bg-[#2DD4BF]" />
                    LIVE
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <ChannelQrBadge />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="font-display text-base font-extrabold tracking-[-0.02em] text-[#F7F6F2] sm:text-lg">
                      {copy.creatorCardTitle}
                    </h3>
                    <p className="truncate font-mono text-[11px] text-[#5EEAD4]">
                      tiktok.com/@khng.ndk
                    </p>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#E2E8F0]">
                  {copy.creatorCardDesc}
                </p>

                <ul role="list" className="space-y-1.5 pt-0.5">
                  {copy.channelHighlights.map((item) => (
                    <li
                      key={item}
                      className="border-l-2 border-[#2DD4BF]/55 pl-2.5 text-[11.5px] leading-snug text-[#CBD5E1]"
                    >
                      {item}
                    </li>
                  ))}
                </ul>

                {/* Optional Pinned Video Selector Tabs if TIKTOK_PINNED_VIDEOS is populated */}
                {TIKTOK_PINNED_VIDEOS.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 border-t border-white/12 pt-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedVideoIdx('channel')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 py-1 font-mono text-[10.5px] font-bold transition-colors ${
                        selectedVideoIdx === 'channel'
                          ? 'border-[#2DD4BF] bg-[#0F766E]/35 text-[#5EEAD4]'
                          : 'border-white/16 bg-white/[0.04] text-[#CBD5E1] hover:border-[#2DD4BF]/60'
                      }`}
                    >
                      <Radio className="size-3" aria-hidden="true" />
                      <span>{copy.feedModeChannel}</span>
                    </button>

                    {TIKTOK_PINNED_VIDEOS.map((vid, idx) => (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => setSelectedVideoIdx(idx)}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-[4px] border px-2.5 py-1 font-mono text-[10.5px] font-bold transition-colors ${
                          selectedVideoIdx === idx
                            ? 'border-[#2DD4BF] bg-[#0F766E]/35 text-[#5EEAD4]'
                            : 'border-white/16 bg-white/[0.04] text-[#CBD5E1] hover:border-[#2DD4BF]/60'
                        }`}
                      >
                        <Play className="size-2.5 fill-current" aria-hidden="true" />
                        <span>
                          {vid.title ? pick(vid.title) : `${copy.pinnedVideoPrefix}${idx + 1}`}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 border-t border-white/12 pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyChannelUrl}
                    className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-white/22 bg-[#161B24] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F7F6F2] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="size-3.5 text-[#2DD4BF]" aria-hidden="true" />
                        <span>{copy.channelLinkCopied}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3.5 text-[#5EEAD4]" aria-hidden="true" />
                        <span>{copy.copyChannelLink}</span>
                      </>
                    )}
                  </button>
                  <span role="status" aria-live="polite" className="sr-only">
                    {liveStatusMsg}
                  </span>
                </div>

                <a
                  href={PROFILE.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-[4px] border border-[#2DD4BF]/55 bg-[#0F766E] px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-white uppercase transition-colors duration-150 hover:border-[#5EEAD4] hover:bg-[#115E59]"
                >
                  <TikTokNoteIcon className="size-3.5 shrink-0 text-[#5EEAD4]" />
                  <span>{copy.openTikTokProfile}</span>
                  <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right 8 Columns: Official Live TikTok @khng.ndk Creator Video Feed (or Pinned Video Player) */}
            <div className="arch-surface-dark flex flex-col overflow-hidden p-3.5 sm:p-4 lg:col-span-8">
              <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/12 pb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.12em] text-[#5EEAD4] uppercase">
                  <Radio className="size-3 text-[#2DD4BF]" aria-hidden="true" />
                  <span>{copy.liveFeedBadge}</span>
                </span>

                <a
                  href={PROFILE.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#E2E8F0] transition-colors hover:text-[#5EEAD4]"
                >
                  <span>{TIKTOK_CHANNEL.handle}</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>

              {activePinnedVideo ? (
                <div className="relative flex min-h-[380px] flex-1 items-center justify-center overflow-hidden rounded-[6px] border border-white/14 bg-[#090C10]">
                  <iframe
                    key={activePinnedVideo.id}
                    src={`https://www.tiktok.com/player/v1/${activePinnedVideo.id}?music_info=1&description=1`}
                    title={`TikTok video ${activePinnedVideo.id} by @khng.ndk`}
                    allow="fullscreen; autoplay; encrypted-media"
                    className="h-[430px] w-full border-0"
                  />
                </div>
              ) : (
                <div
                  data-lenis-prevent=""
                  className="relative flex max-h-[54dvh] min-h-[360px] flex-1 flex-col items-center justify-center overflow-y-auto rounded-[6px] border border-white/14 bg-[#090C10] p-2 sm:min-h-[410px] sm:p-3"
                >
                  {/* Official TikTok Creator Profile Embed — pulls @khng.ndk's real latest videos directly from TikTok */}
                  <div
                    key={embedSeed}
                    ref={embedHostRef}
                    className="flex w-full items-center justify-center"
                  >
                    <blockquote
                      className="tiktok-embed"
                      cite={TIKTOK_CHANNEL.creatorEmbedCite}
                      data-unique-id={TIKTOK_CHANNEL.uniqueId}
                      data-embed-type="creator"
                      style={{
                        maxWidth: '780px',
                        minWidth: '288px',
                        width: '100%',
                        margin: '0 auto',
                      }}
                    >
                      <section>
                        <a
                          target="_blank"
                          rel="noopener noreferrer"
                          href={TIKTOK_CHANNEL.creatorEmbedLink}
                        >
                          {TIKTOK_CHANNEL.handle}
                        </a>
                      </section>
                    </blockquote>
                  </div>

                  {/* Loading / Privacy-Blocked Status Overlay until TikTok's <iframe> hydrates */}
                  {!embedHydrated ? (
                    <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#090C10]/94 px-6 text-center">
                      {!embedSlowOrBlocked ? (
                        <span
                          aria-hidden="true"
                          className="size-7 animate-spin rounded-full border-2 border-[#2DD4BF]/25 border-t-[#2DD4BF]"
                        />
                      ) : (
                        <span className="inline-flex size-10 items-center justify-center rounded-full border border-[#2DD4BF]/40 bg-[#0F766E]/25 text-[#5EEAD4]">
                          <TikTokNoteIcon className="size-5" />
                        </span>
                      )}

                      <p className="font-display max-w-md text-sm font-bold text-[#F7F6F2] sm:text-base">
                        {embedSlowOrBlocked ? copy.blockedFallbackNote : copy.loadingFeedTitle}
                      </p>

                      {!embedSlowOrBlocked ? (
                        <p className="max-w-md text-xs leading-relaxed text-[#CBD5E1]">
                          {copy.loadingFeedHint}
                        </p>
                      ) : null}

                      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                        <a
                          href={PROFILE.tiktokUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 items-center gap-2 rounded-[4px] border border-[#2DD4BF] bg-[#2DD4BF] px-4 py-1.5 font-mono text-[11px] font-extrabold tracking-[0.05em] text-[#090D12] uppercase transition-colors hover:bg-[#5EEAD4]"
                        >
                          <TikTokNoteIcon className="size-3.5 shrink-0" />
                          <span>{copy.watchChannelCta}</span>
                          <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ChapterDemos;
