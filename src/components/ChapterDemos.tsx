import {
  ArrowUpRight,
  Check,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  Layers,
  Play,
  QrCode,
  Radio,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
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
import {
  clamp01,
  disposeObjectTree,
  mountPinnedStage,
  range01,
  smootherstep,
  type PinnedStageContext,
  type PinnedStageScene,
} from '../three/pinnedStage';
import type { Language, LocalizedText } from '../types/portfolio';

interface DemoTimestampBeat {
  time: string;
  label: LocalizedText;
}

interface FeaturedDemoReel {
  id: string;
  index: string;
  code: string;
  duration: string;
  durationSec: number;
  categoryBadge: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  previewImage: string;
  previewAlt: LocalizedText;
  liveDemoUrl?: string;
  repoUrl: string;
  techStack: readonly string[];
  timestamps: readonly DemoTimestampBeat[];
}

const FEATURED_DEMO_REELS: readonly FeaturedDemoReel[] = [
  {
    id: 'koi-pos-reel',
    index: '01',
    code: 'POS-RT-01',
    duration: '00:52',
    durationSec: 52,
    categoryBadge: {
      en: 'REAL-TIME POS · WEBSOCKET',
      vi: 'POS THỜI GIAN THỰC · WEBSOCKET',
    },
    title: {
      en: 'KOI Coffee & Beer Real-Time POS',
      vi: 'KOI Coffee & Beer Real-Time POS',
    },
    summary: {
      en: 'Touch-first tablet & mobile POS syncing orders, split bills, and cash-register shifts across terminals in real time over STOMP WebSockets.',
      vi: 'Hệ thống bán hàng POS cảm ứng đồng bộ đơn hàng, tách bill và đối soát ca thu ngân tức thời đa thiết bị qua STOMP WebSocket.',
    },
    previewImage: '/demos/koi-coffee.png',
    previewAlt: {
      en: 'KOI Coffee & Beer real-time POS dark interface and table order workflow preview',
      vi: 'Giao diện hệ thống bán hàng KOI Coffee & Beer Real-Time POS và luồng gọi món',
    },
    liveDemoUrl: 'https://koicoffeepos.vercel.app',
    repoUrl: 'https://github.com/KhuongNguyen8190/koi_coffee_frontend',
    techStack: ['React 19', 'Spring Boot 4', 'STOMP WebSocket', 'Aiven PostgreSQL'],
    timestamps: [
      {
        time: '00:08',
        label: {
          en: '1-tap menu ordering, parentOrderId bill splitting & instant VND/% discount engine',
          vi: 'Gọi món 1 chạm, tách bill (parentOrderId) & tính chiết khấu VNĐ/% tức thì',
        },
      },
      {
        time: '00:24',
        label: {
          en: 'Multi-device STOMP/SockJS state broadcast with 15s singleton heartbeat guard',
          vi: 'Đồng bộ hóa đơn & bàn đa thiết bị qua STOMP/SockJS với heartbeat 15 giây',
        },
      },
      {
        time: '00:41',
        label: {
          en: 'Single-session kickout (/topic/kickout) & cash-register shift variance audit',
          vi: 'Khóa phiên đơn thiết bị (/topic/kickout) & chốt ca đối soát két tiền thu ngân',
        },
      },
    ],
  },
  {
    id: 'gom-vietqr-reel',
    index: '02',
    code: 'FINT-QR-02',
    duration: '00:46',
    durationSec: 46,
    categoryBadge: {
      en: 'FINTECH · AUTO-VIETQR WEBHOOK',
      vi: 'FINTECH · AUTO-VIETQR WEBHOOK',
    },
    title: {
      en: 'GOM Badminton Auto-VietQR Webhook',
      vi: 'GOM Badminton Auto-VietQR Webhook',
    },
    summary: {
      en: 'Zero-friction court reservation flow generating dynamic ACB VietQR codes with 5-minute TTL locking and automated SePay webhook confirmation.',
      vi: 'Luồng đặt sân tự động sinh mã ACB VietQR động, khóa chỗ 5 phút và tự động khớp lệnh cọc qua SePay Webhook trong vài giây.',
    },
    previewImage: '/demos/gom-badminton.png',
    previewAlt: {
      en: 'GOM Badminton booking interface with automated SePay VietQR deposit checkout',
      vi: 'Giao diện đặt sân cầu lông GOM Badminton tích hợp thanh toán tự động SePay VietQR',
    },
    liveDemoUrl: 'https://gom-badminton.vercel.app',
    repoUrl: 'https://github.com/KhuongNguyen8190/gom_backend',
    techStack: ['React 19', 'Spring Boot 4.1', 'SePay Webhook', 'VietQR API'],
    timestamps: [
      {
        time: '00:06',
        label: {
          en: 'Rolling 6-day schedule selector with Monday rule & gender-tiered deposit QR',
          vi: 'Chọn lịch 6 ngày tiếp theo, tự tính cọc & sinh mã ACB VietQR theo mã đơn',
        },
      },
      {
        time: '00:22',
        label: {
          en: 'Spring Boot webhook verifies SePay Authorization header & confirms slot in <3s',
          vi: 'Backend Spring Boot xác thực SePay Webhook & tự động xác nhận chỗ dưới 3 giây',
        },
      },
      {
        time: '00:37',
        label: {
          en: 'Privacy-masked phone lookup (/tra-cuu) & 16-player daily capacity protection',
          vi: 'Tra cứu lịch ẩn danh theo SĐT (/tra-cuu) & khóa giới hạn 16 người/buổi',
        },
      },
    ],
  },
  {
    id: 'ai-webgl-reel',
    index: '03',
    code: 'AGNT-3D-03',
    duration: '01:04',
    durationSec: 64,
    categoryBadge: {
      en: 'AI CODING · 3D WEBGL PIPELINE',
      vi: 'AI CODING · 3D WEBGL PIPELINE',
    },
    title: {
      en: 'AI Coding & Agentic 3D WebGL Workflow',
      vi: 'AI Coding & Agentic 3D WebGL Workflow',
    },
    summary: {
      en: 'Multi-agent engineering workflow orchestrating Draco/WebP Three.js scenes, strict full-stack TypeScript contracts, and Gemini AI incident RCA.',
      vi: 'Quy trình AI Coding & Multi-Agent điều phối dựng cảnh Three.js Draco/WebP 120fps, chuẩn hóa kiến trúc Full-Stack và chẩn đoán sự cố Gemini AI.',
    },
    previewImage: '/assets/chapters/ch3-aiops.png',
    previewAlt: {
      en: 'AI-assisted engineering workflow and 3D WebGL telemetry diagnostics preview',
      vi: 'Trình diễn quy trình AI Coding, dựng cảnh 3D WebGL và chẩn đoán telemetry tự động',
    },
    repoUrl: 'https://github.com/KhuongNguyen8190/khuongnd_porfolio',
    techStack: ['Claude · Cursor · Gemini', 'Three.js WebGL', 'TypeScript', 'Playwright'],
    timestamps: [
      {
        time: '00:10',
        label: {
          en: 'Parallel multi-agent codebase planning across React 19, Spring Boot & SQL schemas',
          vi: 'Điều phối đa tác tử (Multi-Agent) giữ chuẩn kiểu dữ liệu xuyên suốt FE & BE',
        },
      },
      {
        time: '00:31',
        label: {
          en: 'Single-WebGL-context timeline scrubbing, Draco compression & Lighthouse 100 CWV',
          vi: 'Tối ưu 1 ngữ cảnh WebGL duy nhất, nén mô hình Draco & đạt 100 điểm CWV',
        },
      },
      {
        time: '00:50',
        label: {
          en: 'Automated Prometheus + ELK log synthesis via Gemini AI (-95% MTTR, <10s)',
          vi: 'Tự động đối chiếu cảnh báo Prometheus & ELK bằng Gemini AI (-95% MTTR)',
        },
      },
    ],
  },
  {
    id: 'nextjs-arch-reel',
    index: '04',
    code: 'NEXT-CWV-04',
    duration: '00:44',
    durationSec: 44,
    categoryBadge: {
      en: 'NEXT.JS 16 · 90+ CWV & CI/CD',
      vi: 'NEXT.JS 16 · 90+ CWV & CI/CD',
    },
    title: {
      en: 'Next.js 16 High-Speed Architecture',
      vi: 'Next.js 16 High-Speed Architecture',
    },
    summary: {
      en: 'High-velocity Next.js 16 flagship storefront combining AVIF/WebP media optimization, Zustand state, Zod webhooks, and Docker + Vercel CI/CD.',
      vi: 'Kiến trúc Next.js 16 tốc độ cao kết hợp tối ưu ảnh AVIF/WebP, Zustand store, Zod webhook và pipeline Docker + GitHub Actions CI/CD.',
    },
    previewImage: '/demos/realme-gt8.png',
    previewAlt: {
      en: 'Next.js 16 high-speed flagship architecture showcase with 90+ Core Web Vitals',
      vi: 'Giao diện kiến trúc Next.js 16 tốc độ cao đạt trên 90 điểm Core Web Vitals',
    },
    liveDemoUrl: 'https://realme-gt8-landingpage.vercel.app',
    repoUrl: 'https://github.com/KhuongNguyen8190/realme_gt8_landingpage',
    techStack: ['Next.js 16', 'Zustand + Zod', 'Gemini 3.1 API', 'Docker CI/CD'],
    timestamps: [
      {
        time: '00:07',
        label: {
          en: 'App Router streaming, next/image AVIF/WebP & code-split PreOrderForm (90+ CWV)',
          vi: 'Tối ưu App Router, ảnh AVIF/WebP & tải động form đặt trước đạt 90+ PageSpeed',
        },
      },
      {
        time: '00:21',
        label: {
          en: 'Persisted Zustand cart/wishlist, Zod validation & Gemini 3.1 Flash-Lite API',
          vi: 'Lưu trữ giỏ hàng Zustand, kiểm định schema Zod & tích hợp Gemini 3.1 Flash-Lite',
        },
      },
      {
        time: '00:35',
        label: {
          en: 'Multi-stage Node 20 Alpine standalone Dockerfile & GitHub Actions auto-release',
          vi: 'Đóng gói Docker Node 20 Alpine standalone & tự động triển khai qua GitHub Actions',
        },
      },
    ],
  },
];

interface DemosCopy {
  eyebrow: string;
  headlinePrimary: string;
  headlineAccent: string;
  subtitle: string;
  watchChannelCta: string;
  channelCardToggle: string;
  closeChannelCard: string;
  reelListAria: string;
  selectReelHint: string;
  timestampsHeading: string;
  openLiveDemo: string;
  viewSourceRepo: string;
  watchVideoCta: string;
  studioFeedLabel: string;
  creatorCardBadge: string;
  creatorCardTitle: string;
  creatorCardDesc: string;
  creatorPillars: readonly string[];
  copyChannelLink: string;
  channelLinkCopied: string;
  openTikTokProfile: string;
}

const DEMOS_COPY: Record<Language, DemosCopy> = {
  vi: {
    eyebrow: '05 · VIDEO DEMO & TIKTOK',
    headlinePrimary: 'Video Demo Sản Phẩm',
    headlineAccent: 'Mới Nhất',
    subtitle:
      'Trình chiếu thực tế luồng vận hành POS WebSocket, SePay VietQR, AI Coding & kiến trúc Next.js 16 trên kênh TikTok @khng.ndk.',
    watchChannelCta: '@khng.ndk · Xem Kênh TikTok',
    channelCardToggle: 'Thẻ Kênh & QR',
    closeChannelCard: 'Quay lại Video Demo',
    reelListAria: 'Danh mục 4 video demo kỹ thuật tiêu biểu',
    selectReelHint: '04 REEL THỰC CHIẾN · CHỌN HOẶC CUỘN ĐỂ XEM',
    timestampsHeading: 'Mốc Kỹ Thuật Chính Trong Video',
    openLiveDemo: 'Mở Bản Live Demo',
    viewSourceRepo: 'Xem Mã Nguồn GitHub',
    watchVideoCta: 'Xem Video Trên TikTok @khng.ndk',
    studioFeedLabel: 'STUDIO PREVIEW · 60FPS',
    creatorCardBadge: 'KÊNH TIKTOK CHÍNH THỨC · ZERO TRACKER EMBED',
    creatorCardTitle: 'Nguyễn Duy Khương · @khng.ndk',
    creatorCardDesc:
      'Nơi đăng tải các video quay màn hình thực tế: demo sản phẩm Full-Stack, luồng khớp lệnh ngân hàng tự động, tối ưu 3D WebGL và hậu trường AI Coding.',
    creatorPillars: [
      '01 · Demo thực tế POS & WebSocket đa thiết bị',
      '02 · Tích hợp SePay Webhook & VietQR tự động',
      '03 · Quy trình AI Coding, Multi-Agent & 3D WebGL',
      '04 · Triển khai Docker, Linux HA & tối ưu CWV',
    ],
    copyChannelLink: 'Sao chép link kênh',
    channelLinkCopied: 'Đã sao chép link',
    openTikTokProfile: 'Mở Kênh TikTok @khng.ndk',
  },
  en: {
    eyebrow: '05 · VIDEO DEMO & TIKTOK',
    headlinePrimary: 'Featured Product',
    headlineAccent: 'Video Demos',
    subtitle:
      'Walkthrough reels covering real-time WebSocket POS, automated SePay VietQR webhooks, AI-assisted coding & Next.js 16 builds on TikTok @khng.ndk.',
    watchChannelCta: 'Watch on TikTok @khng.ndk',
    channelCardToggle: 'Creator & QR Card',
    closeChannelCard: 'Back to Video Reel',
    reelListAria: 'Featured engineering product demo reels',
    selectReelHint: '04 ENGINEERING REELS · CLICK OR SCROLL',
    timestampsHeading: 'Key Engineering Timestamps',
    openLiveDemo: 'Open Live Demo',
    viewSourceRepo: 'View GitHub Source',
    watchVideoCta: 'Watch Video on TikTok @khng.ndk',
    studioFeedLabel: 'STUDIO PREVIEW · 60FPS',
    creatorCardBadge: 'OFFICIAL TIKTOK CHANNEL · ZERO TRACKER EMBED',
    creatorCardTitle: 'Nguyen Duy Khuong · @khng.ndk',
    creatorCardDesc:
      'Direct engineering screencasts featuring live Full-Stack product builds, automated bank webhook flows, 3D WebGL stages, and agentic coding workflows.',
    creatorPillars: [
      '01 · Multi-terminal STOMP WebSocket POS walkthroughs',
      '02 · Automated SePay Webhook & dynamic VietQR checkout',
      '03 · AI-assisted coding, multi-agent & 3D WebGL craft',
      '04 · Docker standalone CI/CD, Linux HA & 98–100 CWV',
    ],
    copyChannelLink: 'Copy channel URL',
    channelLinkCopied: 'Link copied',
    openTikTokProfile: 'Open TikTok @khng.ndk',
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

/**
 * Deterministic architectural QR-style matrix badge (decorative visual cue for @khng.ndk channel card).
 */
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
      className="relative inline-flex size-32 shrink-0 items-center justify-center rounded-[6px] border border-white/20 bg-[#F7F6F2] p-2.5 text-[#111113]"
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
      <span className="absolute inline-flex size-8 items-center justify-center rounded-[4px] border border-[#111113]/20 bg-[#F7F6F2] text-[#0F766E] shadow-xs">
        <TikTokNoteIcon className="size-4" />
      </span>
    </div>
  );
}

function formatSecondsToTimecode(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Lightweight zero-GLB Three.js Architectural Screening Studio scene.
 * Bridges Act 04's dusk ocean horizon with Act 06's warm architectural lounge
 * using floating anodized media monoliths, teal/amber studio rim lighting, and optical particles.
 */
function createDemosStudioScene(
  ctx: PinnedStageContext,
  activeReelRef: MutableRefObject<number>,
): PinnedStageScene {
  const scene = new Scene();
  const bg = new Color('#0D1015');
  scene.background = bg;
  scene.fog = new FogExp2('#0D1015', 0.044);

  const camera = new PerspectiveCamera(44, 16 / 9, 0.1, 60);
  camera.position.set(-1.1, 0.42, 6.2);

  // Studio illumination: cool slate fill + crisp architectural teal rim + warm sunset-amber key
  const hemi = new HemisphereLight('#94A3B8', '#090C10', 0.9);
  const ambient = new AmbientLight('#1E293B', 0.45);
  const tealRim = new DirectionalLight('#2DD4BF', 2.15);
  tealRim.position.set(4.8, 3.6, 3.2);
  const warmKey = new DirectionalLight('#F59E0B', 1.25);
  warmKey.position.set(-5.2, 2.4, 4.0);
  scene.add(hemi, ambient, tealRim, warmKey);

  // Architectural perspective floor grid
  const grid = new GridHelper(26, 26, new Color('#134E4A'), new Color('#1E293B'));
  grid.position.set(0, -2.25, -1.5);
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const m of gridMats) {
    m.transparent = true;
    m.opacity = 0.34;
  }
  scene.add(grid);

  // Orbital studio calibration rings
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

  // 4 Floating 3D Architectural Screening Monoliths corresponding to Reels 01..04
  const framesRoot = new Group();
  scene.add(framesRoot);

  const bezelGeo = new BoxGeometry(1.92, 1.16, 0.06);
  const screenGeo = new PlaneGeometry(1.76, 1.0);
  const tickBarGeo = new BoxGeometry(1.56, 0.025, 0.02);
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
    { x: -2.45, y: 0.62, z: -2.15, rotY: 0.28 },
    { x: -0.55, y: -0.34, z: -1.65, rotY: 0.12 },
    { x: 1.55, y: 0.48, z: -1.35, rotY: -0.18 },
    { x: 3.15, y: -0.22, z: -2.05, rotY: -0.34 },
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
    tickBar.position.set(0, -0.44, 0.04);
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

  // Subtle floating studio dust motes
  const particleCount = ctx.isMobile ? 72 : 148;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    // Deterministic Halton-like distribution so SSR/snapshots never jitter randomly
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

      // Continuous cinema dolly across the architectural studio
      camera.position.x = MathUtils.lerp(-1.15, 1.18, dolly);
      camera.position.y = MathUtils.lerp(0.46, 0.08, dolly) + Math.sin(elapsed * 0.55) * 0.04;
      camera.position.z = MathUtils.lerp(6.25, 4.95, Math.sin(p * Math.PI) * 0.65 + dolly * 0.35);
      camera.lookAt(MathUtils.lerp(-0.25, 0.65, dolly), 0.04, -1.75);

      // Calibrated orbital ring motion
      outerRing.rotation.z = p * Math.PI * 0.85 + elapsed * 0.08;
      innerRing.rotation.z = -p * Math.PI * 1.1 - elapsed * 0.11;

      const selectedIdx = activeReelRef.current;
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

export function ChapterDemos() {
  const { lang, pick } = usePreferences();
  const copy = DEMOS_COPY[lang];
  const prefersReducedMotion = Boolean(useReducedMotion());

  const headingId = useId();
  const tabPrefixId = useId();

  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageContentRef = useRef<HTMLDivElement | null>(null);
  const scrubFillRef = useRef<HTMLDivElement | null>(null);
  const timecodeRef = useRef<HTMLSpanElement | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [channelCardOpen, setChannelCardOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [liveStatusMsg, setLiveStatusMsg] = useState('');

  const activeReelRef = useRef(0);
  const manualLockUntilRef = useRef(0);
  const manualAnchorProgressRef = useRef<number | null>(null);
  const latestProgressRef = useRef(0);
  const copyTimerRef = useRef<number | null>(null);

  const activeReel = FEATURED_DEMO_REELS[activeReelIndex] ?? FEATURED_DEMO_REELS[0];

  useEffect(() => {
    activeReelRef.current = activeReelIndex;
  }, [activeReelIndex]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!channelCardOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setChannelCardOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [channelCardOpen]);

  const selectReelManual = useCallback((index: number, moveFocus = false) => {
    const clamped = Math.max(0, Math.min(FEATURED_DEMO_REELS.length - 1, index));
    activeReelRef.current = clamped;
    manualLockUntilRef.current = performance.now() + 4500;
    manualAnchorProgressRef.current = latestProgressRef.current;
    setChannelCardOpen(false);
    setActiveReelIndex(clamped);
    if (moveFocus) {
      tabRefs.current[clamped]?.focus();
    }
  }, []);

  const handleTabKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
      const last = FEATURED_DEMO_REELS.length - 1;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        selectReelManual(index >= last ? 0 : index + 1, true);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        selectReelManual(index <= 0 ? last : index - 1, true);
      } else if (event.key === 'Home') {
        event.preventDefault();
        selectReelManual(0, true);
      } else if (event.key === 'End') {
        event.preventDefault();
        selectReelManual(last, true);
      }
    },
    [selectReelManual],
  );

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
      create: (ctx) => createDemosStudioScene(ctx, activeReelRef),
      onProgress: (p) => {
        latestProgressRef.current = p;

        // Subtle GPU-only stage drift synchronized with continuous video scroll (CLS = 0)
        if (stageContentRef.current) {
          const driftY = (0.5 - p) * 10;
          stageContentRef.current.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;
        }

        // Scrub through Reels 01 -> 04 smoothly across [0.12 .. 0.88] unless user recently clicked a tab
        const now = performance.now();
        const anchorP = manualAnchorProgressRef.current;
        const scrolledPastManualLock =
          anchorP !== null && Math.abs(p - anchorP) > 0.2;

        if (scrolledPastManualLock) {
          manualAnchorProgressRef.current = null;
          manualLockUntilRef.current = 0;
        }

        let currentIdx = activeReelRef.current;
        if (now >= manualLockUntilRef.current) {
          const reelSpanT = range01(p, 0.12, 0.88);
          const mappedIdx = Math.min(
            FEATURED_DEMO_REELS.length - 1,
            Math.floor(reelSpanT * FEATURED_DEMO_REELS.length),
          );
          if (mappedIdx !== activeReelRef.current) {
            activeReelRef.current = mappedIdx;
            currentIdx = mappedIdx;
            setActiveReelIndex(mappedIdx);
          }
        }

        // Update monitor scrub hairline & live timecode at 60-120fps with zero React re-renders
        const reelMeta = FEATURED_DEMO_REELS[currentIdx] ?? FEATURED_DEMO_REELS[0];
        const segStart = 0.12 + (currentIdx / FEATURED_DEMO_REELS.length) * 0.76;
        const segEnd = segStart + 0.76 / FEATURED_DEMO_REELS.length;
        const localReelProgress =
          now < manualLockUntilRef.current ? clamp01(0.35 + p * 0.5) : range01(p, segStart, segEnd);

        if (scrubFillRef.current) {
          scrubFillRef.current.style.transform = `scaleX(${Math.max(0.08, localReelProgress).toFixed(4)})`;
        }
        if (timecodeRef.current && reelMeta) {
          const curSec = Math.round(localReelProgress * reelMeta.durationSec);
          timecodeRef.current.textContent = `${formatSecondsToTimecode(curSec)} / ${reelMeta.duration}`;
        }
      },
    });
  }, [prefersReducedMotion]);

  const activeTabId = `${tabPrefixId}-tab-${activeReel.id}`;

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

      {/* Live Lightweight Three.js Architectural Screening Studio Canvas (0 external GLBs) */}
      {!prefersReducedMotion ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 block h-full w-full"
        />
      ) : null}

      {/* Fine Studio Hairline Vignette for Guaranteed WCAG AA+ Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(13, 16, 21, 0.86) 0%, rgba(13, 16, 21, 0.56) 52%, rgba(13, 16, 21, 0.72) 100%)',
        }}
      />

      {/* Main Responsive Viewport Container */}
      <div
        ref={stageContentRef}
        data-lenis-prevent={prefersReducedMotion ? '' : undefined}
        className="relative z-20 mx-auto flex h-full w-full max-w-6xl flex-col justify-center overflow-y-auto px-4 pt-16 pb-4 will-change-transform sm:px-6 lg:overflow-visible lg:px-8"
      >
        <div className="space-y-3.5 sm:space-y-4">
          {/* Top Asymmetric Editorial Masthead + Direct TikTok @khng.ndk Actions */}
          <div className="flex flex-col justify-between gap-3 border-b border-white/14 pb-3 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-1.5">
              <div className="flex items-center gap-3">
                <span className="editorial-eyebrow font-bold text-[#5EEAD4]">
                  {copy.eyebrow}
                </span>
                <span aria-hidden="true" className="h-px w-12 bg-[#2DD4BF]/60" />
                <span className="hidden font-mono text-[10.5px] font-semibold tracking-[0.12em] text-[#CBD5E1] uppercase sm:inline">
                  {PROFILE.tiktokHandle}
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

            {/* Direct Prominent TikTok @khng.ndk Channel CTA + Creator QR Card Toggle */}
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setChannelCardOpen((prev) => !prev)}
                aria-expanded={channelCardOpen}
                className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[4px] border px-3 py-2 font-mono text-[11px] font-bold tracking-[0.06em] uppercase transition-[border-color,background-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  channelCardOpen
                    ? 'border-[#2DD4BF] bg-[#0F766E]/35 text-[#5EEAD4]'
                    : 'border-white/22 bg-[#141820]/90 text-[#E2E8F0] hover:border-[#2DD4BF] hover:text-[#5EEAD4]'
                }`}
              >
                <QrCode className="size-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                <span>{copy.channelCardToggle}</span>
              </button>

              <a
                href={PROFILE.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-10 items-center gap-2 rounded-[4px] border border-[#2DD4BF] bg-[#2DD4BF] px-3.5 py-2 font-mono text-[11px] font-extrabold tracking-[0.05em] text-[#090D12] uppercase transition-[background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#5EEAD4] hover:bg-[#5EEAD4]"
              >
                <TikTokNoteIcon className="size-3.5 shrink-0" />
                <span>{copy.watchChannelCta}</span>
                <ArrowUpRight
                  className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>

          {/* Main 12-Column Asymmetric Split Stage: Indexed Reel Ledger (5 cols) + Screening Monitor (7 cols) */}
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-5">
            {/* Left 5 Columns: Architectural 1px-Divided Reel Selector Ledger */}
            <div className="arch-surface-dark flex flex-col justify-between p-3 sm:p-3.5 lg:col-span-5">
              <div>
                <div className="mb-2 flex items-center justify-between border-b border-white/12 pb-2">
                  <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
                    {copy.selectReelHint}
                  </span>
                  <span className="font-mono text-[10.5px] font-bold tabular-nums text-[#E2E8F0]">
                    {activeReel.index} / 0{FEATURED_DEMO_REELS.length}
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-orientation="vertical"
                  aria-label={copy.reelListAria}
                  className="divide-y divide-white/10"
                >
                  {FEATURED_DEMO_REELS.map((reel, idx) => {
                    const isSelected = activeReelIndex === idx;
                    const tabId = `${tabPrefixId}-tab-${reel.id}`;
                    return (
                      <button
                        key={reel.id}
                        ref={(el) => {
                          tabRefs.current[idx] = el;
                        }}
                        id={tabId}
                        role="tab"
                        type="button"
                        aria-selected={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => selectReelManual(idx)}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                        className={`group relative flex w-full cursor-pointer items-start justify-between gap-2.5 px-3 py-2.5 text-left transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isSelected
                            ? 'bg-[#0F766E]/22 text-[#F7F6F2]'
                            : 'bg-transparent text-[#CBD5E1] hover:bg-white/[0.04] hover:text-[#F7F6F2]'
                        }`}
                      >
                        {/* Non-color active shape indicator (WCAG 1.4.1) */}
                        {isSelected ? (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-[2px] bg-[#2DD4BF]"
                          />
                        ) : null}

                        <div className="min-w-0 flex-1 pl-1">
                          <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] uppercase">
                            <span
                              className={`font-bold tabular-nums ${
                                isSelected ? 'text-[#5EEAD4]' : 'text-[#94A3B8]'
                              }`}
                            >
                              {reel.index}
                            </span>
                            <span aria-hidden="true" className="text-white/25">
                              ·
                            </span>
                            <span className="truncate font-semibold text-[#CBD5E1]">
                              {pick(reel.categoryBadge)}
                            </span>
                          </div>

                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span
                              className={`font-display text-xs font-bold tracking-[-0.01em] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-[13.5px] ${
                                isSelected
                                  ? 'text-[#F7F6F2]'
                                  : 'text-[#E2E8F0] group-hover:translate-x-0.5'
                              }`}
                            >
                              {pick(reel.title)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1 pt-0.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                              isSelected
                                ? 'border-[#2DD4BF]/45 bg-[#0F766E]/35 text-[#5EEAD4]'
                                : 'border-white/14 bg-white/[0.04] text-[#CBD5E1]'
                            }`}
                          >
                            <Play className="size-2.5 fill-current" aria-hidden="true" />
                            <span>{reel.duration}</span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Official TikTok Creator Strip */}
              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/12 pt-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-[4px] border border-[#2DD4BF]/35 bg-[#0F766E]/25 text-[#5EEAD4]">
                    <TikTokNoteIcon className="size-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-mono text-[11px] font-bold text-[#F7F6F2]">
                      {PROFILE.tiktokHandle}
                    </div>
                    <div className="truncate font-mono text-[10px] text-[#CBD5E1]">
                      tiktok.com/@khng.ndk
                    </div>
                  </div>
                </div>

                <a
                  href={PROFILE.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-[4px] border border-white/20 bg-white/[0.06] px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#F7F6F2] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                >
                  <span>TikTok</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Right 7 Columns: Active Screening Viewport OR Official @khng.ndk Creator QR Card */}
            <div className="arch-surface-dark flex flex-col justify-between overflow-hidden p-3.5 sm:p-4 lg:col-span-7">
              {channelCardOpen ? (
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-3">
                    <div>
                      <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
                        {copy.creatorCardBadge}
                      </span>
                      <h3 className="font-display mt-1 text-lg font-extrabold tracking-[-0.02em] text-[#F7F6F2] sm:text-xl">
                        {copy.creatorCardTitle}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setChannelCardOpen(false)}
                      className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/20 bg-white/[0.06] px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#E2E8F0] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                    >
                      <X className="size-3.5" aria-hidden="true" />
                      <span>{copy.closeChannelCard}</span>
                    </button>
                  </div>

                  <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                    <ChannelQrBadge />

                    <div className="min-w-0 flex-1 space-y-2.5">
                      <p className="text-xs leading-relaxed text-[#E2E8F0] sm:text-[13px]">
                        {copy.creatorCardDesc}
                      </p>

                      <ul role="list" className="space-y-1.5">
                        {copy.creatorPillars.map((pillar) => (
                          <li
                            key={pillar}
                            className="border-l-2 border-[#2DD4BF]/50 pl-2.5 font-mono text-[11px] text-[#CBD5E1]"
                          >
                            {pillar}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyChannelUrl}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[4px] border border-white/22 bg-[#161B24] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F7F6F2] transition-colors duration-150 hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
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
                      className="group inline-flex min-h-9 items-center gap-2 rounded-[4px] border border-[#2DD4BF] bg-[#2DD4BF] px-3.5 py-1.5 font-mono text-[11px] font-extrabold tracking-[0.05em] text-[#090D12] uppercase transition-colors duration-150 hover:border-[#5EEAD4] hover:bg-[#5EEAD4]"
                    >
                      <TikTokNoteIcon className="size-3.5 shrink-0" />
                      <span>{copy.openTikTokProfile}</span>
                      <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              ) : (
                <div
                  role="tabpanel"
                  aria-labelledby={activeTabId}
                  className="flex h-full flex-col justify-between gap-3"
                >
                  {/* Animated Studio Preview Frame */}
                  <div className="group/frame relative aspect-[16/8.2] w-full overflow-hidden rounded-[6px] border border-white/16 bg-[#090C10]">
                    <img
                      key={activeReel.id}
                      src={activeReel.previewImage}
                      alt={pick(activeReel.previewAlt)}
                      width={1280}
                      height={720}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/frame:scale-[1.025] motion-reduce:transition-none"
                    />

                    {/* Subtle Top & Bottom Broadcast Scrims */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(9,12,16,0.78) 0%, rgba(9,12,16,0.12) 34%, rgba(9,12,16,0.18) 62%, rgba(9,12,16,0.88) 100%)',
                      }}
                    />

                    {/* Top Monitor HUD */}
                    <div className="pointer-events-none absolute inset-x-3 top-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-white/18 bg-[#0D1015]/88 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] text-[#5EEAD4] uppercase">
                        <Radio className="size-3 text-[#2DD4BF]" aria-hidden="true" />
                        <span>{copy.studioFeedLabel}</span>
                      </span>

                      <span className="rounded-[3px] border border-white/18 bg-[#0D1015]/88 px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.1em] text-[#F7F6F2] tabular-nums">
                        {activeReel.code} · {PROFILE.tiktokHandle}
                      </span>
                    </div>

                    {/* Bottom Timecode & Continuous Scroll Scrubbing Rail */}
                    <div className="pointer-events-none absolute inset-x-3 bottom-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] font-semibold text-[#F7F6F2]">
                        <span className="truncate font-bold">
                          {activeReel.index} · {pick(activeReel.title)}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-[#5EEAD4] tabular-nums">
                          <Clock className="size-3" aria-hidden="true" />
                          <span ref={timecodeRef}>00:18 / {activeReel.duration}</span>
                        </span>
                      </div>

                      <div className="h-[3px] w-full overflow-hidden rounded-[1px] bg-white/20">
                        <div
                          ref={scrubFillRef}
                          style={{ transform: 'scaleX(0.35)' }}
                          className="h-full w-full origin-left bg-[#2DD4BF] will-change-transform"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Active Reel Description + Tech Stack + Key Engineering Timestamps */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-display text-base font-extrabold tracking-[-0.02em] text-[#F7F6F2] sm:text-lg">
                        {pick(activeReel.title)}
                      </h3>

                      <ul role="list" className="flex flex-wrap items-center gap-1">
                        {activeReel.techStack.map((tech) => (
                          <li
                            key={tech}
                            className="rounded-[3px] border border-white/16 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#E2E8F0]"
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="text-xs leading-relaxed text-[#CBD5E1]">
                      {pick(activeReel.summary)}
                    </p>

                    <div className="border-t border-white/12 pt-2">
                      <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-[#5EEAD4] uppercase">
                        <Layers className="size-3 shrink-0" aria-hidden="true" />
                        <span>{copy.timestampsHeading}</span>
                      </div>

                      <ol role="list" className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                        {activeReel.timestamps.map((beat) => (
                          <li
                            key={beat.time}
                            className="rounded-[4px] border border-white/12 bg-white/[0.03] px-2.5 py-1.5"
                          >
                            <span className="block font-mono text-[10px] font-bold tabular-nums text-[#5EEAD4]">
                              {beat.time}
                            </span>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#E2E8F0]">
                              {pick(beat.label)}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* Bottom Action Row: Live Demo (where available) / Repo + Watch on TikTok @khng.ndk */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-2.5">
                    {activeReel.liveDemoUrl ? (
                      <a
                        href={activeReel.liveDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-white/24 bg-[#161B24] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F7F6F2] transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                      >
                        <ExternalLink className="size-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                        <span>{copy.openLiveDemo}</span>
                        <span className="sr-only"> — {pick(activeReel.title)}</span>
                      </a>
                    ) : (
                      <a
                        href={activeReel.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex min-h-9 items-center gap-1.5 rounded-[4px] border border-white/24 bg-[#161B24] px-3 py-1.5 font-mono text-[11px] font-bold text-[#F7F6F2] transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#2DD4BF] hover:text-[#5EEAD4]"
                      >
                        <Code2 className="size-3.5 shrink-0 text-[#2DD4BF]" aria-hidden="true" />
                        <span>{copy.viewSourceRepo}</span>
                        <span className="sr-only"> — {pick(activeReel.title)}</span>
                      </a>
                    )}

                    <a
                      href={PROFILE.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex min-h-9 items-center gap-2 rounded-[4px] border border-[#2DD4BF]/55 bg-[#0F766E] px-3.5 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-white uppercase transition-[background-color,border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#5EEAD4] hover:bg-[#115E59]"
                    >
                      <TikTokNoteIcon className="size-3.5 shrink-0 text-[#5EEAD4]" />
                      <span>{copy.watchVideoCta}</span>
                      <ArrowUpRight
                        className="size-3.5 shrink-0 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </a>
                  </div>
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
