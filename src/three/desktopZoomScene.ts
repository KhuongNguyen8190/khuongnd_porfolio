import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  GridHelper,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadGLBModel } from './gltfTransitionScenes';
import {
  disposeObjectTree,
  easeInOutCubic,
  type PinnedStageContext,
  type PinnedStageFrame,
  type PinnedStageScene,
  range01,
  smootherstep,
} from './pinnedStage';

/* ------------------------------------------------------------------ */
/* Layout constants                                                    */
/* ------------------------------------------------------------------ */

export const DESK_BG = '#0F1926';
const DESK_TOP_Y = 0.76;
const SCREEN_W = 1.5;
const SCREEN_H = 0.84;
const SCREEN_CENTER = new Vector3(0, 1.38, -0.42);
const SCREEN_SURFACE_Z = SCREEN_CENTER.z + 0.028;
const FINAL_FOV = 36;

const MONO = '"JetBrains Mono", "Cascadia Code", Consolas, ui-monospace, monospace';
const SANS = '"Be Vietnam Pro", Inter, "Segoe UI", system-ui, sans-serif';

/* ------------------------------------------------------------------ */
/* Deterministic random                                                */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* ------------------------------------------------------------------ */
/* Canvas textures                                                     */
/* ------------------------------------------------------------------ */

const TELEMETRY_LINES = [
  'CLUSTER HEALTH  ·  29 LINUX NODES  [ONLINE]',
  'HA VIP          ·  FAILOVER < 2s   [99.9% SLA]',
  'AUTOMATION      ·  ANSIBLE + GITLAB CI/CD [OK]',
  'OBSERVABILITY   ·  PROMETHEUS + GRAFANA + ELK',
  'WAF + FAIL2BAN  ·  KERNEL SHIELD   [ACTIVE]',
  'INTERNAL NOC    ·  NEXT.JS 16 + LIVE TELEMETRY',
  'AI RCA ENGINE   ·  GEMINI TRIAGE   [-95% MTTR]',
  'INCIDENT TRIAGE ·  30m -> <1m      [VERIFIED]',
];
const TELEMETRY_TOTAL_CHARS = TELEMETRY_LINES.reduce((sum, l) => sum + l.length, 0);

function drawNocScreen(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  // Background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0B121D');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.045)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 54);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 54; y <= h; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Window top bar
  ctx.fillStyle = 'rgba(13, 20, 32, 0.96)';
  ctx.fillRect(0, 0, w, 54);
  ['#E11D48', '#D97706', '#0D9488'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(30 + i * 24, 27, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.font = `600 18px ${MONO}`;
  ctx.fillStyle = '#94A3B8';
  ctx.textBaseline = 'middle';
  ctx.fillText('SYSTEM ARCHITECTURE  ·  PRODUCTION TELEMETRY', 112, 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5EEAD4';
  const pulse = 0.55 + 0.45 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText('●', w - 310, 28);
  ctx.globalAlpha = 1;
  ctx.fillText('HA VIP · FAILOVER < 2s', w - 28, 28);
  ctx.textAlign = 'left';

  // Title block (this is what fills the viewport after the zoom)
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 22px ${MONO}`;
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText('ALI TECHNOLOGY JSC  ·  05/2026 – 10/2026', 70, 132);
  ctx.font = `800 72px ${SANS}`;
  const titleGrad = ctx.createLinearGradient(70, 0, 760, 0);
  titleGrad.addColorStop(0, '#F8FAFC');
  titleGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = titleGrad;
  ctx.fillText('ALI CORP // INFRA', 68, 222);
  ctx.font = `600 28px ${SANS}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('Linux HA  ·  Observability  ·  AIOps Tooling', 70, 280);

  // Node grid panel
  const gx = 70;
  const gy = 340;
  const gw = 700;
  const gh = 500;
  roundRect(ctx, gx, gy, gw, gh, 10);
  ctx.fillStyle = 'rgba(13, 21, 34, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = `700 18px ${MONO}`;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText('CLUSTER HEALTH  ·  29 LINUX NODES', gx + 24, gy + 42);

  const cols = 6;
  const tileW = 98;
  const tileH = 70;
  const gap = 12;
  const activeIdx = Math.floor(t / 1.6) % 29;
  for (let i = 0; i < 30; i += 1) {
    const cx = gx + 24 + (i % cols) * (tileW + gap);
    const cy = gy + 70 + Math.floor(i / cols) * (tileH + gap);
    const isVip = i === 29;
    const isActive = i === activeIdx;
    roundRect(ctx, cx, cy, tileW, tileH, 6);
    ctx.fillStyle = isVip
      ? 'rgba(20, 184, 166, 0.2)'
      : isActive
        ? `rgba(217, 119, 6, ${0.18 + 0.14 * pulse})`
        : 'rgba(15, 118, 110, 0.14)';
    ctx.fill();
    ctx.strokeStyle = isVip ? '#2DD4BF' : isActive ? '#F59E0B' : 'rgba(45, 212, 191, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.font = `700 15px ${MONO}`;
    ctx.fillStyle = '#F1F5F9';
    ctx.fillText(isVip ? 'HA VIP' : `vm-${String(i + 1).padStart(2, '0')}`, cx + 11, cy + 30);
    ctx.font = `500 13px ${MONO}`;
    ctx.fillStyle = isActive ? '#FDE68A' : '#99F6E4';
    ctx.fillText(isVip ? '< 2s' : isActive ? 'sync…' : 'healthy', cx + 11, cy + 54);
  }

  // Latency chart panel
  const cx0 = 830;
  const cy0 = 120;
  const cw = 700;
  const ch = 330;
  roundRect(ctx, cx0, cy0, cw, ch, 10);
  ctx.fillStyle = 'rgba(13, 21, 34, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.stroke();
  ctx.font = `700 18px ${MONO}`;
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText('SERVICE TELEMETRY  ·  p95 LATENCY', cx0 + 24, cy0 + 42);
  roundRect(ctx, cx0 + cw - 190, cy0 + 18, 166, 36, 6);
  ctx.fillStyle = 'rgba(13, 148, 136, 0.22)';
  ctx.fill();
  ctx.fillStyle = '#5EEAD4';
  ctx.font = `800 18px ${MONO}`;
  ctx.fillText('SLA 99.9%', cx0 + cw - 160, cy0 + 43);

  const points = 64;
  const plotX = cx0 + 24;
  const plotY = cy0 + 80;
  const plotW = cw - 48;
  const plotH = ch - 110;
  ctx.beginPath();
  for (let i = 0; i < points; i += 1) {
    const v =
      0.5 +
      0.22 * Math.sin(i * 0.33 + t * 1.3) +
      0.12 * Math.sin(i * 1.1 + t * 2.3) +
      0.06 * Math.sin(i * 2.7 - t * 3.1);
    const x = plotX + (i / (points - 1)) * plotW;
    const y = plotY + plotH - v * plotH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = '#2DD4BF';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.lineTo(plotX + plotW, plotY + plotH);
  ctx.lineTo(plotX, plotY + plotH);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
  fill.addColorStop(0, 'rgba(45, 212, 191, 0.26)');
  fill.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = fill;
  ctx.fill();

  // Architectural telemetry feed panel
  const tx = 830;
  const ty = 480;
  const tw = 700;
  const th = 360;
  roundRect(ctx, tx, ty, tw, th, 10);
  ctx.fillStyle = 'rgba(9, 14, 24, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.24)';
  ctx.stroke();
  ctx.font = `700 17px ${MONO}`;
  ctx.fillStyle = '#5EEAD4';
  ctx.fillText('ARCHITECTURE TELEMETRY  ·  ACTIVE SIGNALS', tx + 24, ty + 38);

  const cycle = TELEMETRY_TOTAL_CHARS + 60;
  let budget = Math.floor((t * 26) % cycle);
  ctx.font = `500 17px ${MONO}`;
  let lineY = ty + 84;
  let cursorX = tx + 24;
  let cursorY = lineY;
  for (let idx = 0; idx < TELEMETRY_LINES.length; idx += 1) {
    const line = TELEMETRY_LINES[idx];
    if (budget <= 0) break;
    const shown = line.slice(0, budget);
    budget -= line.length;
    ctx.fillStyle = idx % 2 === 0 ? '#E2E8F0' : '#5EEAD4';
    ctx.fillText(shown, tx + 24, lineY);
    cursorX = tx + 24 + ctx.measureText(shown).width + 4;
    cursorY = lineY;
    lineY += 34;
  }
  if (Math.sin(t * 6) > 0) {
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(cursorX, cursorY - 16, 10, 19);
  }
}

const CODE_LINES = [
  ['# ', 'High-Availability Infrastructure'],
  ['cluster:', ' 29-linux-nodes'],
  ['sla_target:', ' "99.9%"'],
  ['roles:', ''],
  ['  - ', 'nginx_ha_proxy'],
  ['  - ', 'keepalived_vrrp'],
  ['  - ', 'prometheus_grafana'],
  ['  - ', 'elk_observability'],
  ['  - ', 'waf_fail2ban_shield'],
  ['', ''],
  ['export ', 'async function analyzeIncident() {'],
  ['  const ', 'trace = await elk.correlate(id)'],
  ['  const ', 'rca = await gemini.diagnose(trace)'],
  ['  return ', '{ mttrReduction: "-95%", rca }'],
  ['}', ''],
  ['', ''],
  ['@RestController', ''],
  ['class ', 'OrderController {'],
  ['  @PostMapping(', '"/api/orders")'],
  ['  Order ', 'create(@Valid OrderDto d)'],
  ['    return ', 'service.place(d);'],
  ['}', ''],
];

function drawCodeScreen(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = '#0B111C';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#111927';
  ctx.fillRect(0, 0, w, 40);
  ctx.font = `600 15px ${MONO}`;
  ctx.fillStyle = '#94A3B8';
  ctx.textBaseline = 'middle';
  ctx.fillText('infra.yml · aiops-rca.ts', 16, 21);
  ctx.textBaseline = 'alphabetic';

  const lineH = 28;
  const offset = (t * 18) % (CODE_LINES.length * lineH);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 44, w, h - 44);
  ctx.clip();
  ctx.font = `500 16px ${MONO}`;
  for (let rep = 0; rep < 3; rep += 1) {
    CODE_LINES.forEach(([kw, rest], i) => {
      const y = 76 + (rep * CODE_LINES.length + i) * lineH - offset;
      if (y < 30 || y > h + 20) return;
      ctx.fillStyle = '#475569';
      ctx.fillText(String(i + 1).padStart(2, ' '), 10, y);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(kw, 46, y);
      const kwW = ctx.measureText(kw).width;
      ctx.fillStyle = rest.startsWith('"') || rest.includes('"') ? '#F59E0B' : '#5EEAD4';
      ctx.fillText(rest, 46 + kwW, y);
    });
  }
  ctx.restore();
}

function createSkylineTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 640);
  sky.addColorStop(0, '#0B1530');
  sky.addColorStop(0.6, '#1E1B4B');
  sky.addColorStop(1, '#312E81');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 640);

  const rand = mulberry32(42);
  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + rand() * 0.6})`;
    ctx.fillRect(rand() * 1024, rand() * 300, 2, 2);
  }
  // Moon
  const moon = ctx.createRadialGradient(800, 120, 10, 800, 120, 120);
  moon.addColorStop(0, 'rgba(241,245,249,0.95)');
  moon.addColorStop(0.25, 'rgba(203,213,225,0.5)');
  moon.addColorStop(1, 'rgba(203,213,225,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(660, 0, 280, 260);

  // Buildings (two depth rows)
  for (let row = 0; row < 2; row += 1) {
    let x = -20;
    while (x < 1024) {
      const bw = 50 + rand() * 90;
      const bh = (row === 0 ? 180 : 280) + rand() * (row === 0 ? 200 : 220);
      const by = 640 - bh;
      ctx.fillStyle = row === 0 ? '#151B3A' : '#0A1022';
      ctx.fillRect(x, by, bw, bh);
      for (let wy = by + 14; wy < 630; wy += 22) {
        for (let wx = x + 8; wx < x + bw - 10; wx += 16) {
          if (rand() > 0.62) {
            ctx.fillStyle = rand() > 0.7 ? 'rgba(103,232,249,0.75)' : 'rgba(251,191,36,0.7)';
            ctx.fillRect(wx, wy, 7, 10);
          }
        }
      }
      if (rand() > 0.75) {
        ctx.fillStyle = '#F43F5E';
        ctx.fillRect(x + bw / 2 - 2, by - 18, 4, 18);
      }
      x += bw + 6;
    }
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createHoloTexture(label: string, value: string, accent: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 288);
  roundRect(ctx, 8, 8, 496, 272, 26);
  ctx.fillStyle = 'rgba(8, 47, 73, 0.38)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();
  // corner ticks
  ctx.fillStyle = accent;
  ctx.fillRect(28, 28, 44, 5);
  ctx.fillRect(28, 28, 5, 44);
  ctx.fillRect(440, 255, 44, 5);
  ctx.fillRect(479, 216, 5, 44);
  ctx.font = `700 30px ${MONO}`;
  ctx.fillStyle = accent;
  ctx.fillText(label, 48, 104);
  ctx.font = `800 82px ${SANS}`;
  ctx.fillStyle = '#F0FDFA';
  ctx.fillText(value, 44, 206);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Scene factory                                                       */
/* ------------------------------------------------------------------ */

export interface DesktopZoomAnchor {
  screenXPct: number;
  screenYPct: number;
  zoomT: number;
}

export function createDesktopZoomScene(
  { renderer, isMobile }: PinnedStageContext,
  onAnchor?: (anchor: DesktopZoomAnchor) => void,
): PinnedStageScene {
  const scene = new Scene();
  scene.background = new Color(DESK_BG);
  scene.fog = new FogExp2(DESK_BG, 0.075);

  const pmrem = new PMREMGenerator(renderer as WebGLRenderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.56;
  pmrem.dispose();

  const camera = new PerspectiveCamera(42, 1, 0.03, 60);

  const root = new Group();
  scene.add(root);

  let isDisposed = false;

  /* ---------- Room Shell (Floor, Grid, Back Wall & Night Skyline Window) ---------- */
  const wallMat = new MeshStandardMaterial({ color: '#0D1726', roughness: 0.92, metalness: 0.05 });
  const floorMat = new MeshStandardMaterial({ color: '#0A1220', roughness: 0.48, metalness: 0.32 });

  const floor = new Mesh(new PlaneGeometry(16, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const grid = new GridHelper(16, 40, '#22D3EE', '#1E3A5F');
  const gridMats = (Array.isArray(grid.material) ? grid.material : [grid.material]) as Material[];
  gridMats.forEach((m) => {
    m.transparent = true;
    m.opacity = 0.14;
    m.depthWrite = false;
  });
  grid.position.y = 0.002;
  root.add(grid);

  const wall = new Mesh(new PlaneGeometry(14, 6), wallMat);
  wall.position.set(0, 3, -1.16);
  wall.receiveShadow = true;
  root.add(wall);

  // Night-city skyline glowing through the Blender architectural window mullions
  const skylineTex = createSkylineTexture();
  const windowGlass = new Mesh(
    new PlaneGeometry(1.76, 1.14),
    new MeshBasicMaterial({ map: skylineTex, toneMapped: false }),
  );
  windowGlass.position.set(2.85, 1.75, -1.14);
  root.add(windowGlass);

  /* ---------- Blender 5.3 Sculpted NOC Command Workstation (noc_workstation.glb) ---------- */
  const fanRings: MeshStandardMaterial[] = [];
  const fanBlades: Object3D[] = [];
  let kbUnderLedMat: MeshStandardMaterial | null = null;

  loadGLBModel('/assets/chapters/noc_workstation.glb')
    .then((model) => {
      if (isDisposed) {
        disposeObjectTree(model);
        return;
      }
      model.traverse((child) => {
        if (child.name.startsWith('PC_Fan_') && !child.name.includes('Hub') && !child.name.includes('Frame') && !child.name.includes('Ring')) {
          fanBlades.push(child);
        }
        if (child instanceof Mesh) {
          const isGlass = child.name.includes('Glass');
          child.castShadow = !isMobile && !isGlass;
          child.receiveShadow = !isGlass;

          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (m instanceof MeshStandardMaterial) {
              if (child.name.startsWith('PC_FanRing_')) {
                const cloned = m.clone();
                child.material = cloned;
                fanRings.push(cloned);
              } else if (child.name === 'KB_Under_LED') {
                const cloned = m.clone();
                child.material = cloned;
                kbUnderLedMat = cloned;
              } else if (isGlass) {
                m.transparent = true;
                m.opacity = 0.14;
                m.depthWrite = false;
                m.side = DoubleSide;
              }
            }
          });
        }
      });
      root.add(model);
    })
    .catch((err) => {
      console.warn('NOC workstation GLB load fallback:', err);
    });

  /* ---------- Live Animated Primary NOC Screen (flush inside Blender monitor bezel) ---------- */
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = isMobile ? 1280 : 1600;
  screenCanvas.height = isMobile ? 720 : 900;
  const screenCtx = screenCanvas.getContext('2d')!;
  screenCtx.scale(screenCanvas.width / 1600, screenCanvas.height / 900);
  drawNocScreen(screenCtx, 1600, 900, 0);
  const screenTex = new CanvasTexture(screenCanvas);
  screenTex.colorSpace = SRGBColorSpace;
  screenTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const screen = new Mesh(
    new PlaneGeometry(SCREEN_W, SCREEN_H),
    new MeshBasicMaterial({ map: screenTex, toneMapped: false }),
  );
  screen.position.set(SCREEN_CENTER.x, SCREEN_CENTER.y, SCREEN_SURFACE_Z);
  root.add(screen);

  /* ---------- Live Animated Side Portrait Code Screen (flush inside Blender portrait bezel) ---------- */
  const side = new Group();
  const sideW = 0.48;
  const sideH = 0.84;
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 480;
  codeCanvas.height = 840;
  const codeCtx = codeCanvas.getContext('2d')!;
  drawCodeScreen(codeCtx, 480, 840, 0);
  const codeTex = new CanvasTexture(codeCanvas);
  codeTex.colorSpace = SRGBColorSpace;
  const codeScreen = new Mesh(
    new PlaneGeometry(sideW, sideH),
    new MeshBasicMaterial({ map: codeTex, toneMapped: false }),
  );
  codeScreen.position.z = 0.021;
  side.add(codeScreen);
  side.position.set(-1.12, 1.42, -0.32);
  side.rotation.y = 0.5;
  root.add(side);

  /* ---------- Live RGB Wave Keycaps seated inside the Blender CNC Keyboard Chassis ---------- */
  const keyboard = new Group();
  const keyCols = 16;
  const keyRows = 5;
  const keyCount = keyCols * keyRows;
  const keyMesh = new InstancedMesh(
    new BoxGeometry(0.045, 0.016, 0.045),
    new MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, emissive: '#ffffff', emissiveIntensity: 0.4 }),
    keyCount,
  );
  const dummy = new Object3D();
  for (let i = 0; i < keyCount; i += 1) {
    const c = i % keyCols;
    const r = Math.floor(i / keyCols);
    dummy.position.set(-0.41 + c * 0.0548, 0.021, -0.11 + r * 0.055);
    dummy.updateMatrix();
    keyMesh.setMatrixAt(i, dummy.matrix);
    keyMesh.setColorAt(i, new Color('#22D3EE'));
  }
  keyMesh.castShadow = !isMobile;
  keyboard.add(keyMesh);
  keyboard.position.set(-0.05, DESK_TOP_Y + 0.013, 0.14);
  keyboard.rotation.x = 0.04;
  root.add(keyboard);

  /* ---------- Rising Coffee Steam Puffs above the Blender Ceramic KOI Mug ---------- */
  const steamMat = new MeshBasicMaterial({
    color: '#E2E8F0',
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const steam: Mesh[] = [];
  for (let i = 0; i < 4; i += 1) {
    const puff = new Mesh(new CircleGeometry(0.03 + i * 0.006, 20), steamMat.clone());
    puff.position.set(-0.72, DESK_TOP_Y + 0.15 + i * 0.06, 0.2);
    root.add(puff);
    steam.push(puff);
  }

  /* ---------- Floating architectural telemetry panels ---------- */
  const holoDefs: Array<[string, string, string, [number, number, number], number]> = [
    ['CLUSTER HEALTH', '29 NODES', '#5EEAD4', [-0.98, 2.02, -0.12], 0.25],
    ['PRODUCTION SLA', '99.9%', '#38BDF8', [0.98, 2.08, -0.08], -0.25],
    ['HA FAILOVER', '< 2s', '#F59E0B', [-1.75, 1.22, 0.42], 0.55],
    ['AI RCA MTTR', '-95%', '#2DD4BF', [1.85, 2.0, 0.45], -0.5],
  ];
  const holos: Mesh[] = [];
  holoDefs.forEach(([label, value, accent, pos, rotY]) => {
    const mesh = new Mesh(
      new PlaneGeometry(0.52, 0.29),
      new MeshBasicMaterial({
        map: createHoloTexture(label, value, accent),
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        toneMapped: false,
      }),
    );
    mesh.position.set(...pos);
    mesh.rotation.y = rotY;
    mesh.userData.baseY = pos[1];
    root.add(mesh);
    holos.push(mesh);
  });

  /* ---------- Data motes ---------- */
  const moteCount = isMobile ? 160 : 340;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount);
  const rand = mulberry32(7);
  for (let i = 0; i < moteCount; i += 1) {
    motePositions[i * 3] = (rand() - 0.5) * 7;
    motePositions[i * 3 + 1] = rand() * 3.2;
    motePositions[i * 3 + 2] = -1 + rand() * 4;
    moteSeeds[i] = rand();
  }
  const moteGeo = new BufferGeometry();
  moteGeo.setAttribute('position', new BufferAttribute(motePositions, 3));
  const motes = new Points(
    moteGeo,
    new PointsMaterial({
      color: '#67E8F9',
      size: 0.022,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  root.add(motes);

  /* ---------- Lighting ---------- */
  scene.add(new HemisphereLight('#3B5B8C', '#05080F', 0.6));
  const key = new DirectionalLight('#FFD9B0', 1.25);
  key.position.set(-3, 4.2, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -3;
  key.shadow.camera.right = 3;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -2;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const screenLight = new PointLight('#5EEAD4', 2.4, 3.2, 2);
  screenLight.position.set(0, 1.35, 0.15);
  scene.add(screenLight);
  const rgbLight = new PointLight('#0D9488', 2.4, 4, 2);
  rgbLight.position.set(1.5, 1.35, -0.4);
  scene.add(rgbLight);
  const neonFill = new PointLight('#38BDF8', 1.4, 4.5, 2);
  neonFill.position.set(0, 2.35, -0.85);
  scene.add(neonFill);

  /* ---------- Camera path ---------- */
  const lookStart = new Vector3(0.18, 1.12, -0.28);
  const lookTarget = new Vector3();
  const camPos = new Vector3();
  const anchorProj = new Vector3();
  let curve = new CatmullRomCurve3([new Vector3(), new Vector3()]);
  let finalDistance = 1.2;

  const rebuildPath = (aspect: number) => {
    const tanHalf = Math.tan(MathUtils.degToRad(FINAL_FOV / 2));
    const dHeight = SCREEN_H / 2 / tanHalf;
    const dWidth = SCREEN_W / 2 / (tanHalf * aspect);
    // "cover" framing: get close enough that the screen fills the whole viewport
    finalDistance = Math.min(dHeight, dWidth) * 0.965;

    const pull = aspect < 1 ? 1.65 : aspect < 1.4 ? 1.25 : 1;
    const startOffset = new Vector3(2.6, 1.08, 4.05).multiplyScalar(pull);
    const p0 = lookStart.clone().add(startOffset);
    const p1 = new Vector3(1.7 * pull, 1.82, 2.75 * pull);
    const p2 = new Vector3(0.55, 1.5, SCREEN_SURFACE_Z + finalDistance + 0.9);
    const p3 = new Vector3(SCREEN_CENTER.x, SCREEN_CENTER.y, SCREEN_SURFACE_Z + finalDistance);
    curve = new CatmullRomCurve3([p0, p1, p2, p3], false, 'centripetal');
  };

  const keyColor = new Color();
  let lastScreenDraw = -1;

  const update = ({ progress, elapsed }: PinnedStageFrame) => {
    /* Hold full 3D Desktop Workstation establishing shot across [0.00..0.10], then glide into screen [0.10..0.38] */
    const travel = easeInOutCubic(range01(progress, 0.10, 0.38));
    const aim = smootherstep(range01(progress, 0.10, 0.34));
    const settle = range01(progress, 0.38, 0.50);

    curve.getPointAt(travel, camPos);
    if (settle > 0) {
      camPos.z = SCREEN_SURFACE_Z + finalDistance * (1 - 0.05 * smootherstep(settle));
    }
    const swayAmp = (1 - travel) * 0.07;
    camPos.x += Math.sin(elapsed * 0.32) * swayAmp;
    camPos.y += Math.sin(elapsed * 0.47) * swayAmp * 0.5;
    camera.position.copy(camPos);

    lookTarget.lerpVectors(lookStart, SCREEN_CENTER, aim);
    camera.lookAt(lookTarget);
    camera.rotateZ(Math.sin(travel * Math.PI) * -0.045);

    const fov = MathUtils.lerp(42, FINAL_FOV, travel);
    if (Math.abs(camera.fov - fov) > 0.001) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    if (onAnchor) {
      camera.updateMatrixWorld();
      anchorProj.copy(SCREEN_CENTER).project(camera);
      const screenXPct = (anchorProj.x * 0.5 + 0.5) * 100;
      const screenYPct = (-anchorProj.y * 0.5 + 0.5) * 100;
      onAnchor({ screenXPct, screenYPct, zoomT: travel });
    }

    /* Living details (restrained architectural teal-slate spectrum) */
    const wave = 0.5 + 0.5 * Math.sin(elapsed * 0.5);
    fanRings.forEach((mat, i) => {
      const h = 0.48 + ((i * 0.03 + wave * 0.05) % 0.08);
      mat.emissive.setHSL(h, 0.72, 0.48);
      mat.color.setHSL(h, 0.72, 0.54);
    });
    fanBlades.forEach((b, i) => {
      b.rotation.z = elapsed * (7 + i);
    });
    rgbLight.color.setHSL(0.49 + wave * 0.05, 0.68, 0.48);
    if (kbUnderLedMat) {
      kbUnderLedMat.emissive.setHSL(0.49 + wave * 0.04, 0.72, 0.46);
    }

    for (let i = 0; i < keyCount; i += 1) {
      const c = i % keyCols;
      const r = Math.floor(i / keyCols);
      const pulseWave = 0.5 + 0.5 * Math.sin(elapsed * 1.6 + c * 0.25 + r * 0.3);
      keyColor.setHSL(0.48 + pulseWave * 0.07, 0.65, 0.44 + pulseWave * 0.14);
      keyMesh.setColorAt(i, keyColor);
    }
    if (keyMesh.instanceColor) keyMesh.instanceColor.needsUpdate = true;

    holos.forEach((h, i) => {
      h.position.y = (h.userData.baseY as number) + Math.sin(elapsed * 0.8 + i * 1.7) * 0.04;
      (h.material as MeshBasicMaterial).opacity = 0.85 * (1 - range01(progress, 0.2, 0.33));
    });

    steam.forEach((puff, i) => {
      const life = (elapsed * 0.35 + i * 0.25) % 1;
      puff.position.y = DESK_TOP_Y + 0.14 + life * 0.28;
      puff.position.x = -0.72 + Math.sin(elapsed * 1.3 + i) * 0.015;
      puff.scale.setScalar(0.6 + life * 1.4);
      (puff.material as MeshBasicMaterial).opacity = 0.2 * Math.sin(life * Math.PI);
      puff.quaternion.copy(camera.quaternion);
    });

    const pos = moteGeo.attributes.position as BufferAttribute;
    for (let i = 0; i < moteCount; i += 1) {
      const y = (moteSeeds[i] * 3.2 + elapsed * (0.05 + moteSeeds[i] * 0.08)) % 3.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    screenLight.intensity = 2.2 + Math.sin(elapsed * 2) * 0.15;

    /* Screen textures at ~8 fps */
    if (elapsed - lastScreenDraw > 0.125 || lastScreenDraw < 0) {
      lastScreenDraw = elapsed;
      drawNocScreen(screenCtx, 1600, 900, elapsed);
      screenTex.needsUpdate = true;
      drawCodeScreen(codeCtx, 480, 840, elapsed);
      codeTex.needsUpdate = true;
    }
  };

  const resize = (width: number, height: number) => {
    rebuildPath(width / height);
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(scene);
    steamMat.dispose();
    envTexture.dispose();
    screenTex.dispose();
    codeTex.dispose();
    skylineTex.dispose();
  };

  return { scene, camera, update, resize, dispose };
}
