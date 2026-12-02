import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadGLBModel } from './gltfTransitionScenes';
import {
  clamp01,
  disposeObjectTree,
  easeInOutCubic,
  type PinnedStageContext,
  type PinnedStageFrame,
  type PinnedStageScene,
  range01,
  smootherstep,
} from './pinnedStage';

export type FlybyVariant = 'night' | 'dawn';

export interface RocketAnchorState {
  xPct: number;
  yPct: number;
  noseXPct?: number;
  noseYPct?: number;
  altitudeT: number;
}

export type RocketAnchorCallback = (anchor: RocketAnchorState) => void;

interface SkyPalette {
  top: string;
  mid: string;
  bottom: string;
  cloud: string;
  light: string;
  hemiSky: string;
  hemiGround: string;
}

/**
 * Edge contract (keeps the hand-off seamless with neighbouring chapters):
 * - from.top    === background colour of the chapter ABOVE
 * - to.bottom   === background colour of the chapter BELOW
 */
export const FLYBY_PALETTES: Record<FlybyVariant, { from: SkyPalette; to: SkyPalette }> = {
  night: {
    from: {
      top: '#101528',
      mid: '#16294A',
      bottom: '#0E2236',
      cloud: '#2A3D5E',
      light: '#7DD3FC',
      hemiSky: '#335C8A',
      hemiGround: '#0B1220',
    },
    to: {
      top: '#090E1A',
      mid: '#101D34',
      bottom: '#0B1220',
      cloud: '#283B54',
      light: '#CBD5E1',
      hemiSky: '#2C4D72',
      hemiGround: '#0B1220',
    },
  },
  dawn: {
    from: {
      top: '#101528',
      mid: '#1F2257',
      bottom: '#38306E',
      cloud: '#3A3A78',
      light: '#A5B4FC',
      hemiSky: '#4C4FA8',
      hemiGround: '#101528',
    },
    to: {
      top: '#B8CCF0',
      mid: '#E8C4B0',
      bottom: '#F0E6E0',
      cloud: '#F7DFC8',
      light: '#FDE6C4',
      hemiSky: '#C4D7F5',
      hemiGround: '#24354B',
    },
  },
};

/* ------------------------------------------------------------------ */
/* Procedural Smoke Puff Texture & Starfield Helpers                   */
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

function createSmokePuffTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(8190);
  ctx.clearRect(0, 0, 256, 256);

  // Soft overlapping organic cumulus puffs for billowing launchpad steam/smoke
  for (let i = 0; i < 18; i += 1) {
    const ang = rand() * Math.PI * 2;
    const dist = rand() * 44;
    const cx = 128 + Math.cos(ang) * dist;
    const cy = 128 + Math.sin(ang) * dist;
    const r = 46 + rand() * 48;
    const a = 0.16 + rand() * 0.16;
    const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    g.addColorStop(0, `rgba(255, 250, 245, ${a.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(220, 228, 240, ${(a * 0.55).toFixed(3)})`);
    g.addColorStop(1, 'rgba(200, 210, 228, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft outer circular feather so billboard edges are 100% invisible
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(128, 128, 32, 128, 128, 122);
  mask.addColorStop(0, 'rgba(255,255,255,1)');
  mask.addColorStop(0.7, 'rgba(255,255,255,0.65)');
  mask.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-over';

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createGlowTexture(inner: string, mid: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, inner);
  g.addColorStop(0.32, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Dynamic Plasma Exhaust Plume Shader (Mach Diamonds + Turbulence)    */
/* ------------------------------------------------------------------ */

function createPlasmaExhaustMaterial(mode: 'srb' | 'ssme' = 'srb'): ShaderMaterial {
  const isSsme = mode === 'ssme';
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uIsSsme: { value: isSsme ? 1.0 : 0.0 },
    },
    // NOTE: plume geometry is an open CylinderGeometry translated so its TOP (vUv.y = 1.0) sits
    // exactly inside the nozzle throat and its expanded BOTTOM (vUv.y = 0.0) is the feathered tail.
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uIsSsme;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec3 pos = position;
        // Organic flame turbulence: radial wobble grows toward the tail, pinned at the nozzle (uv.y = 1)
        float tail = 1.0 - uv.y;
        float wob =
          sin(uv.y * 19.0 - uTime * 31.0 + uv.x * 18.8496) * 0.07 +
          sin(uv.y * 41.0 - uTime * 47.0 - uv.x * 12.5664) * 0.035;
        float radialK = 1.0 + wob * smoothstep(0.0, 0.55, tail) * (uIsSsme > 0.5 ? 0.8 : 1.0);
        pos.xz *= radialK;
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uIsSsme;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      void main() {
        float y = vUv.y;
        float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.65);

        float shock = 0.5 + 0.5 * sin(y * (uIsSsme > 0.5 ? 36.0 : 24.0) + uTime * 36.0);
        float flicker = 0.88 + 0.12 * sin(uTime * 54.0 + vUv.x * 12.0);
        // Angular + longitudinal turbulence so the flame silhouette/brightness is organic, never a rigid cone
        float turb =
          0.84 +
          0.16 * sin(vUv.x * 25.1327 + y * 14.0 - uTime * 22.0) *
          sin(vUv.x * 12.5664 - y * 9.0 + uTime * 17.0);

        // SRB: blinding incandescent white-gold solid booster plume
        vec3 srbCore = vec3(1.0, 0.99, 0.92);
        vec3 srbMid = vec3(1.0, 0.72, 0.24);
        vec3 srbOuter = vec3(0.96, 0.34, 0.08);
        vec3 srbCol = mix(srbOuter, srbMid, smoothstep(0.12, 0.65, y));
        srbCol = mix(srbCol, srbCore, smoothstep(0.42, 0.94, y) * (0.76 + 0.24 * shock));

        // SSME (RS-25): translucent blue-white LH2/LOX Mach-diamond exhaust cone
        vec3 ssmeCore = vec3(0.92, 0.97, 1.0);
        vec3 ssmeMid = vec3(0.48, 0.78, 1.0);
        vec3 ssmeOuter = vec3(0.24, 0.45, 0.95);
        vec3 ssmeCol = mix(ssmeOuter, ssmeMid, smoothstep(0.15, 0.70, y));
        ssmeCol = mix(ssmeCol, ssmeCore, smoothstep(0.45, 0.95, y) * (0.65 + 0.35 * shock));

        vec3 col = mix(srbCol, ssmeCol, uIsSsme);
        col += vec3(0.32, 0.28, 0.22) * shock * smoothstep(0.25, 0.9, y);

        // Fully attached inside the nozzle bell (y = 1.0) and feathering smoothly to 0.0 at the tail (y = 0.0)
        float tailFade = pow(smoothstep(0.0, 0.78, y), 1.4) * (1.0 - smoothstep(0.985, 1.0, y));
        float alpha = tailFade * fresnel * flicker * turb * uIntensity * (uIsSsme > 0.5 ? 0.78 : 1.0);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

/* ------------------------------------------------------------------ */
/* Atmospheric Dusk-to-Cosmos Gradient Sky Dome Shader                 */
/* ------------------------------------------------------------------ */

function createAtmosphereSkyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTopColor: { value: new Color('#101528') },
      uMidColor: { value: new Color('#1A2E52') },
      uBottomColor: { value: new Color('#0E2236') },
      uHorizonGlow: { value: new Color('#F97316') },
      uHorizonStrength: { value: 0.42 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      uniform vec3 uHorizonGlow;
      uniform float uHorizonStrength;
      varying vec3 vDir;

      void main() {
        float h = clamp(vDir.y, -1.0, 1.0);
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.18, 0.18, h));
        col = mix(col, uTopColor, smoothstep(0.12, 0.68, h));
        // Subtle twilight glow band along the launchpad horizon
        float band = exp(-pow((h - 0.02) * 7.5, 2.0)) * uHorizonStrength;
        col += uHorizonGlow * band;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: DoubleSide,
    depthWrite: false,
  });
}

/* ------------------------------------------------------------------ */
/* Cape Canaveral Coastal Ground, Crawlerway & Atlantic Ocean Shader   */
/* ------------------------------------------------------------------ */

function createCapeCanaveralGroundMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIgnitionGlow: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIgnitionGlow;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.12 + vec2(4.7, 9.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 xz = vWorldPos.xz;
        float dist = length(xz);
        float n = fbm(xz * 0.045);
        float nFine = fbm(xz * 0.25);

        // 1. Concrete/gravel launch complex perimeter & crawlerway road (running toward +Z/+X)
        float crawlerway = smoothstep(5.5, 3.2, abs(xz.x - xz.y * 0.25)) * smoothstep(-10.0, 18.0, xz.y);
        vec3 gravelCol = mix(vec3(0.16, 0.17, 0.19), vec3(0.24, 0.25, 0.27), nFine);
        vec3 roadCol = vec3(0.28, 0.29, 0.31) * (0.85 + 0.3 * nFine);

        // 2. Cape Canaveral coastal dunes & twilight marshland
        vec3 marshCol = mix(vec3(0.07, 0.12, 0.10), vec3(0.14, 0.18, 0.14), n);
        vec3 duneCol = mix(marshCol, vec3(0.20, 0.19, 0.17), smoothstep(0.55, 0.85, n));

        // 3. Shimmering twilight Atlantic Ocean toward horizon (-Z / far perimeter)
        float coastLine = 115.0 + (n - 0.5) * 42.0 - xz.y * 0.35;
        float isOcean = smoothstep(coastLine - 18.0, coastLine + 24.0, dist);
        float ripple = sin(xz.x * 0.22 + xz.y * 0.18 + uTime * 1.4) * 0.5 + 0.5;
        vec3 oceanBase = mix(vec3(0.05, 0.11, 0.20), vec3(0.11, 0.19, 0.30), n * 0.6 + ripple * 0.4);
        // Subtle twilight sunset reflection path on Atlantic water
        float sunSpec = pow(max(0.0, 1.0 - abs(xz.x) / (dist + 60.0)), 6.0) * smoothstep(80.0, 260.0, dist);
        oceanBase += vec3(0.45, 0.26, 0.14) * sunSpec * (0.4 + 0.6 * ripple);

        // Blend perimeter gravel -> coastal dunes -> Atlantic Ocean
        float padZone = 1.0 - smoothstep(26.0, 44.0, dist + (n - 0.5) * 8.0);
        vec3 landCol = mix(duneCol, gravelCol, clamp(padZone, 0.0, 1.0));
        landCol = mix(landCol, roadCol, crawlerway * (1.0 - isOcean) * 0.8);
        vec3 col = mix(landCol, oceanBase, isOcean);

        // Dynamic fiery orange ignition bounce lighting across the launch pad perimeter!
        float fireBounce = exp(-dist * 0.032) * uIgnitionGlow;
        col += vec3(1.0, 0.48, 0.14) * fireBounce * 0.72;

        // Atmospheric twilight horizon haze
        float fogT = smoothstep(140.0, 460.0, dist);
        col = mix(col, vec3(0.08, 0.14, 0.24), fogT);

        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createFloodlightConeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.22 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fres = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.25);
        float fade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float a = fres * fade * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vec3(1.0, 0.94, 0.82), a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

/* ------------------------------------------------------------------ */
/* Ascent Vapor Trail Ribbon (Gaussian Cross-Section)                  */
/* ------------------------------------------------------------------ */

const VAPOR_SAMPLES = 56;

function createAscentVaporRibbon() {
  const positions = new Float32Array(VAPOR_SAMPLES * 2 * 3);
  const alphas = new Float32Array(VAPOR_SAMPLES * 2);
  const uvs = new Float32Array(VAPOR_SAMPLES * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i < VAPOR_SAMPLES; i += 1) {
    const along = i / (VAPOR_SAMPLES - 1);
    uvs[i * 4] = along;
    uvs[i * 4 + 1] = -1;
    uvs[i * 4 + 2] = along;
    uvs[i * 4 + 3] = 1;
    if (i < VAPOR_SAMPLES - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('aAlpha', new BufferAttribute(alphas, 1));
  geo.setAttribute('uv', new BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const mat = new ShaderMaterial({
    uniforms: {
      uColorHot: { value: new Color('#FDBA74') },
      uColorCool: { value: new Color('#CBD5E1') },
      uOpacity: { value: 0.72 },
    },
    vertexShader: /* glsl */ `
      attribute float aAlpha;
      varying float vAlpha;
      varying vec2 vUv;
      void main() {
        vAlpha = aAlpha;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorHot;
      uniform vec3 uColorCool;
      uniform float uOpacity;
      varying float vAlpha;
      varying vec2 vUv;
      void main() {
        float cross = vUv.y;
        float spread = mix(4.2, 1.8, vUv.x);
        float gaussian = exp(-cross * cross * spread);
        vec3 col = mix(uColorHot, uColorCool, smoothstep(0.0, 0.35, vUv.x));
        // Soft feathered head (no sharp diagonal cut at the nozzle end) + feathered tail
        float headFade = smoothstep(0.0, 0.22, vUv.x);
        float a = vAlpha * gaussian * headFade * uOpacity;
        if (a < 0.005) discard;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });

  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, positions, alphas, geo, mat };
}

interface SmokePuffParticle {
  mesh: Mesh;
  mat: MeshBasicMaterial;
  dirX: number;
  dirZ: number;
  speed: number;
  baseScale: number;
  phase: number;
  lift: number;
}

/* ------------------------------------------------------------------ */
/* Scene Factory: 3D Rocket Launch + Gravity Turn + Anchor Projection  */
/* ------------------------------------------------------------------ */

export function createPlaneFlybyScene(
  { renderer, isMobile }: PinnedStageContext,
  variant: FlybyVariant = 'night',
  onAnchor?: RocketAnchorCallback,
): PinnedStageScene {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const palette = FLYBY_PALETTES[variant];
  let isDisposed = false;

  const scene = new Scene();
  scene.background = new Color(palette.from.top);

  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  const camera = new PerspectiveCamera(44, 1, 0.2, 1800);
  camera.position.set(2.5, 8.5, 25);

  /* ---------- Sky Dome & Twinkling Starfield ---------- */
  const skyMat = createAtmosphereSkyMaterial();
  const skyDome = new Mesh(new SphereGeometry(900, 32, 24), skyMat);
  skyDome.renderOrder = -20;
  scene.add(skyDome);

  const starCount = isMobile ? 420 : 900;
  const starRand = mulberry32(4049);
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i += 1) {
    const theta = starRand() * Math.PI * 2;
    const phi = Math.acos(starRand() * 0.96 + 0.04); // Upper hemisphere
    const r = 420 + starRand() * 240;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(starPositions, 3));
  const starMat = new PointsMaterial({
    color: '#E2E8F0',
    size: isMobile ? 1.8 : 2.2,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  /* ---------- Launchpad Lighting & Terrain Apron ---------- */
  const hemi = new HemisphereLight(palette.from.hemiSky, palette.from.hemiGround, 0.95);
  scene.add(hemi);

  const keyLight = new DirectionalLight('#FFE6C7', 2.2);
  keyLight.position.set(18, 28, 22);
  scene.add(keyLight);

  const rimLight = new DirectionalLight('#38BDF8', 1.35);
  rimLight.position.set(-22, 16, -18);
  scene.add(rimLight);

  // Fiery dynamic orange-gold rocket engine ignition light
  const engineLight = new PointLight('#FF8A2B', 0, 58, 1.4);
  engineLight.position.set(0, 1.2, 1.5);
  scene.add(engineLight);

  // Cape Canaveral Coastal Ground, Crawlerway & Twilight Atlantic Ocean Horizon
  const groundMat = createCapeCanaveralGroundMaterial();
  const groundPlane = new Mesh(new PlaneGeometry(980, 980), groundMat);
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -3.85;
  scene.add(groundPlane);

  // 4 Dramatic Angled Pad Floodlight Glow Cones aimed up onto the Space Shuttle stack
  const floodConeMat = createFloodlightConeMaterial();
  const floodConeGeo = new ConeGeometry(3.2, 18.0, 20, 1, true);
  floodConeGeo.translate(0, -9.0, 0);
  const floodTarget = new Vector3(0, 7.5, 0);
  const floodConesGroup = new Group();
  const floodOrigins: readonly [number, number, number][] = [
    [-8.5, 3.7, 9.2],
    [8.5, 3.7, 9.2],
    [9.2, 3.7, -2.5],
    [-9.2, 3.7, -5.5],
  ];
  for (const [fx, fy, fz] of floodOrigins) {
    const beam = new Mesh(floodConeGeo, floodConeMat);
    beam.position.set(fx, fy, fz);
    beam.lookAt(floodTarget);
    beam.rotateX(-Math.PI / 2);
    floodConesGroup.add(beam);
  }
  scene.add(floodConesGroup);

  /* ---------- Rocket & Launchpad Containers (loaded from rocket_launch.glb) ---------- */
  const padGroup = new Group();
  scene.add(padGroup);

  const rocketGroup = new Group();
  scene.add(rocketGroup);

  let umbilicalLower: Object3D | null = null;
  let umbilicalUpper: Object3D | null = null;

  // Twin Blinding White-Gold SRB Plumes (under SRB_L & SRB_R) + 3 Blue-White RS-25 SSME Cones
  // Open cylinders: TOP (vUv.y = 1) is pinned inside the nozzle throat, expanded BOTTOM (vUv.y = 0) is the tail.
  const srbPlumeMat = createPlasmaExhaustMaterial('srb');
  const srbPlumeGeo = new CylinderGeometry(0.42, 1.65, 14.5, 24, 16, true);
  srbPlumeGeo.translate(0, -14.5 / 2, 0);
  const srbPlumeL = new Mesh(srbPlumeGeo, srbPlumeMat);
  srbPlumeL.position.set(-1.78, -0.18, 0);
  srbPlumeL.visible = false;
  const srbPlumeR = new Mesh(srbPlumeGeo, srbPlumeMat);
  srbPlumeR.position.set(1.78, -0.18, 0);
  srbPlumeR.visible = false;
  rocketGroup.add(srbPlumeL, srbPlumeR);

  const ssmePlumeMat = createPlasmaExhaustMaterial('ssme');
  const ssmePlumeGeo = new CylinderGeometry(0.16, 0.52, 5.2, 20, 12, true);
  ssmePlumeGeo.translate(0, -5.2 / 2, 0);
  const ssmePositions: readonly [number, number, number][] = [
    [0, 1.48, 2.02],
    [-0.34, 1.48, 1.62],
    [0.34, 1.48, 1.62],
  ];
  const ssmePlumes = ssmePositions.map(([sx, sy, sz]) => {
    const m = new Mesh(ssmePlumeGeo, ssmePlumeMat);
    m.position.set(sx, sy, sz);
    m.rotation.x = 0.14;
    m.visible = false;
    rocketGroup.add(m);
    return m;
  });

  const nozzleGlowTex = createGlowTexture('rgba(255,253,235,1)', 'rgba(255,180,75,0.68)');
  const nozzleGlowMat = new MeshBasicMaterial({
    map: nozzleGlowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  const nozzleGlowL = new Mesh(new PlaneGeometry(7.8, 7.8), nozzleGlowMat);
  nozzleGlowL.position.set(-1.78, -0.35, 0);
  const nozzleGlowR = new Mesh(new PlaneGeometry(7.8, 7.8), nozzleGlowMat);
  nozzleGlowR.position.set(1.78, -0.35, 0);
  rocketGroup.add(nozzleGlowL, nozzleGlowR);

  // Load sculpted Blender 5.3 Rocket + Steel Launchpad + Gantry Tower
  loadGLBModel('/assets/chapters/rocket_launch.glb')
    .then((glb) => {
      if (isDisposed) return;
      const rocketNode = glb.getObjectByName('Rocket_Group');
      const padNode = glb.getObjectByName('LaunchPad_Group');

      if (rocketNode) {
        rocketGroup.add(rocketNode);
      } else {
        rocketGroup.add(glb);
      }

      if (padNode) {
        padGroup.add(padNode);
        umbilicalLower = padNode.getObjectByName('Umbilical_Arm_Lower') ?? null;
        umbilicalUpper = padNode.getObjectByName('Umbilical_Arm_Upper') ?? null;
      }
    })
    .catch((err) => {
      console.warn('Rocket launch GLB load fallback:', err);
    });

  /* ---------- Billowing Volumetric Launchpad Ignition Smoke Cloud ---------- */
  const smokeTex = createSmokePuffTexture();
  const smokeGroup = new Group();
  scene.add(smokeGroup);

  const smokeCount = isMobile ? 22 : 34;
  const smokeRand = mulberry32(2027);
  const smokePuffs: SmokePuffParticle[] = [];
  for (let i = 0; i < smokeCount; i += 1) {
    const side = i % 2 === 0 ? 1 : -1;
    const spreadAng = (smokeRand() - 0.5) * 1.15;
    const dirX = side * Math.cos(spreadAng);
    const dirZ = Math.sin(spreadAng) * 0.72 + (smokeRand() - 0.5) * 0.35;
    const mat = new MeshBasicMaterial({
      map: smokeTex,
      color: new Color('#FDE6C4'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new Mesh(new PlaneGeometry(1, 1), mat);
    mesh.position.set(0, -0.5, 0);
    smokeGroup.add(mesh);
    smokePuffs.push({
      mesh,
      mat,
      dirX,
      dirZ,
      speed: 5.5 + smokeRand() * 11.5,
      baseScale: 3.4 + smokeRand() * 4.8,
      phase: smokeRand(),
      lift: 0.8 + smokeRand() * 2.6,
    });
  }

  /* ---------- Mid-Altitude Sunlit Cloud Layer (Shuttle Punches Through!) ---------- */
  const cloudDeckGroup = new Group();
  scene.add(cloudDeckGroup);
  const midCloudMeshes: Mesh[] = [];
  const midCloudCount = isMobile ? 12 : 18;
  const midCloudRand = mulberry32(7331);
  for (let i = 0; i < midCloudCount; i += 1) {
    const ang = (i / midCloudCount) * Math.PI * 2 + (midCloudRand() - 0.5) * 0.35;
    const rad = 11 + midCloudRand() * 32;
    const m = new Mesh(
      new PlaneGeometry(28 + midCloudRand() * 24, 18 + midCloudRand() * 14),
      new MeshBasicMaterial({
        map: smokeTex,
        color: new Color('#F8FAFC'),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    m.position.set(
      8 + Math.cos(ang) * rad,
      36 + midCloudRand() * 12,
      -5 + Math.sin(ang) * rad * 0.7,
    );
    cloudDeckGroup.add(m);
    midCloudMeshes.push(m);
  }

  /* ---------- Twin SRB Ascent Vapor Trail Ribbons (nothing trails from the External Tank) ---------- */
  const srbVaporRibbons = [-1.78, 1.78].map((lx) => {
    const ribbon = createAscentVaporRibbon();
    scene.add(ribbon.mesh);
    return { ...ribbon, localX: lx };
  });

  /* ---------- Rocket Trajectory Helper (Vertical Liftoff -> Gravity Turn -> Orbit -> Blast-Off Exit) ---------- */
  const rocketPosAt = (pVal: number, outPos: Vector3): number => {
    const ascentT = range01(pVal, 0.13, 0.88);
    // Smooth exponential-feel acceleration off the pad into orbit
    const climbCurve = Math.pow(ascentT, 1.72);
    const blastT = Math.pow(range01(pVal, 0.89, 1.0), 1.65);

    // Gravity turn pitches gracefully eastward (+X) starting after clearing the gantry tower
    const turnT = smootherstep(range01(pVal, 0.22, 0.82));
    const pitchZ = -turnT * 0.62;
    const blastDist = blastT * 145.0;
    const x = Math.pow(turnT, 1.55) * 48.0 - Math.sin(pitchZ) * blastDist;
    const y = climbCurve * 155.0 + Math.cos(pitchZ) * blastDist;
    const z = -turnT * 18.0;
    outPos.set(x, y, z);

    // Return pitch angle around Z (negative Z rotation tilts rocket nose toward +X!)
    return pitchZ;
  };

  /* ---------- Working Vectors & Palette Interpolation ---------- */
  const tmpColorTop = new Color();
  const tmpColorMid = new Color();
  const tmpColorBot = new Color();
  const fromTop = new Color(palette.from.top);
  const fromMid = new Color(palette.from.mid);
  const fromBot = new Color(palette.from.bottom);
  const toTop = new Color(palette.to.top);
  const toMid = new Color(palette.to.mid);
  const toBot = new Color(palette.to.bottom);
  const smokeWarm = new Color('#FFBB77');
  const smokeCool = new Color('#94A3B8');

  const tmpPos = new Vector3();
  const tmpPrev = new Vector3();
  const tmpFwd = new Vector3();
  const tmpSide = new Vector3();
  const tmpUp = new Vector3();
  const tmpView = new Vector3();
  const lookTarget = new Vector3();
  const anchorWorld = new Vector3();
  const noseWorld = new Vector3();
  const nozzleWorld = new Vector3();

  const update = ({ progress, elapsed, width, height }: PinnedStageFrame) => {
    const p = clamp01(progress);
    const isPortrait = width / Math.max(1, height) < 0.85;

    /* ---------- 1. Sky Atmosphere Transition (Dusk -> Deep Starry Space) ---------- */
    const spaceT = smootherstep(range01(p, 0.16, 0.62));
    tmpColorTop.copy(fromTop).lerp(toTop, spaceT);
    tmpColorMid.copy(fromMid).lerp(toMid, spaceT);
    tmpColorBot.copy(fromBot).lerp(toBot, spaceT);
    skyMat.uniforms.uTopColor.value.copy(tmpColorTop);
    skyMat.uniforms.uMidColor.value.copy(tmpColorMid);
    skyMat.uniforms.uBottomColor.value.copy(tmpColorBot);
    skyMat.uniforms.uHorizonStrength.value = MathUtils.lerp(0.45, 0.03, spaceT);

    starMat.opacity = MathUtils.lerp(0.28, 0.92, spaceT);
    stars.position.copy(camera.position);
    skyDome.position.copy(camera.position);

    /* ---------- 2. Umbilical Swing Arms Retract During Ignition (0.00 -> 0.16) ---------- */
    const retractT = easeInOutCubic(range01(p, 0.02, 0.15));
    if (umbilicalLower) {
      umbilicalLower.rotation.y = -retractT * 1.15;
    }
    if (umbilicalUpper) {
      umbilicalUpper.rotation.y = -retractT * 1.25;
    }

    /* ---------- 3. Rocket Position, Gravity Turn & Engine Plasma ---------- */
    const pitchZ = rocketPosAt(p, rocketGroup.position);
    rocketGroup.rotation.set(0, 0, pitchZ);

    // Engine ignition ramps on pad (0.02 -> 0.14), burns full thrust through ascent, flares at final blast-off (0.88 -> 1.00)
    const ignitionT = smootherstep(range01(p, 0.02, 0.14));
    const orbitThrottle = 1 - smootherstep(range01(p, 0.72, 0.86)) * 0.45;
    const blastBoost = smootherstep(range01(p, 0.86, 0.92));
    const thrust = ignitionT * Math.max(orbitThrottle, blastBoost);

    // Acoustic ignition vibration on the pad right before liftoff
    const padShake = Math.sin(range01(p, 0.04, 0.22) * Math.PI) * 0.09;
    if (padShake > 0.002) {
      rocketGroup.position.x += Math.sin(elapsed * 58) * padShake * 0.4;
    }

    const plumesVisible = thrust > 0.02;
    srbPlumeL.visible = plumesVisible;
    srbPlumeR.visible = plumesVisible;
    for (const sp of ssmePlumes) {
      sp.visible = plumesVisible;
    }
    if (plumesVisible) {
      srbPlumeMat.uniforms.uTime.value = elapsed;
      srbPlumeMat.uniforms.uIntensity.value = thrust;
      const flameLen = 0.4 + thrust * 0.98 + Math.sin(elapsed * 46) * 0.06;
      const flameWid = 0.78 + thrust * 0.36;
      srbPlumeL.scale.set(flameWid, flameLen, flameWid);
      srbPlumeR.scale.set(flameWid, flameLen, flameWid);

      ssmePlumeMat.uniforms.uTime.value = elapsed * 1.25;
      ssmePlumeMat.uniforms.uIntensity.value = thrust * 0.95;
      const ssmeLen = 0.55 + thrust * 0.75 + Math.cos(elapsed * 52) * 0.05;
      for (const sp of ssmePlumes) {
        sp.scale.set(0.9, ssmeLen, 0.9);
      }
    }

    nozzleGlowL.quaternion.copy(camera.quaternion);
    nozzleGlowR.quaternion.copy(camera.quaternion);
    nozzleGlowMat.opacity = thrust * (0.86 + Math.sin(elapsed * 40) * 0.12);
    const glowScale = 0.65 + thrust * 0.85;
    nozzleGlowL.scale.setScalar(glowScale);
    nozzleGlowR.scale.setScalar(glowScale);

    // Mid-altitude sunlit cloud layer billboards toward camera and fades cleanly as shuttle climbs to space
    const cloudLayerAlpha =
      smootherstep(range01(p, 0.14, 0.28)) * (1 - smootherstep(range01(p, 0.46, 0.64)));
    cloudDeckGroup.visible = cloudLayerAlpha > 0.01;
    if (cloudDeckGroup.visible) {
      for (const cm of midCloudMeshes) {
        cm.quaternion.copy(camera.quaternion);
        (cm.material as MeshBasicMaterial).opacity = 0.74 * cloudLayerAlpha;
      }
    }

    // Engine dynamic point light tracks nozzle base + coastal ground bounce glow + floodlight cones
    nozzleWorld.set(0, -0.5, 0).applyMatrix4(rocketGroup.matrixWorld);
    engineLight.position.set(nozzleWorld.x, Math.max(0.8, nozzleWorld.y), nozzleWorld.z + 2.0);
    engineLight.intensity = thrust * (isPortrait ? 48 : 70) * (0.9 + Math.sin(elapsed * 38) * 0.1);

    groundMat.uniforms.uTime.value = elapsed;
    groundMat.uniforms.uIgnitionGlow.value = thrust * (1 - smootherstep(range01(p, 0.22, 0.44)));

    const floodAlpha = (1 - smootherstep(range01(p, 0.16, 0.34))) * 0.2;
    floodConesGroup.visible = floodAlpha > 0.005;
    floodConeMat.uniforms.uOpacity.value = floodAlpha;

    /* ---------- 4. Billowing Launchpad Ignition Steam/Smoke Cloud ---------- */
    const smokeBurstT = range01(p, 0.03, 0.38);
    const smokeVisible = smokeBurstT > 0.005 && p < 0.44;
    smokeGroup.visible = smokeVisible;
    if (smokeVisible) {
      const smokeGlobalFade = 1 - smootherstep(range01(p, 0.24, 0.42));
      for (let i = 0; i < smokeCount; i += 1) {
        const sp = smokePuffs[i];
        const cycle = (smokeBurstT * 1.65 + sp.phase * 0.65) % 1.0;
        const dist = cycle * sp.speed * (0.7 + ignitionT * 0.9);
        const yLift = -0.6 + Math.pow(cycle, 0.85) * sp.lift * 2.4;

        sp.mesh.position.set(sp.dirX * dist, yLift, sp.dirZ * dist);
        sp.mesh.quaternion.copy(camera.quaternion);

        const sc = sp.baseScale * (0.45 + cycle * 1.45);
        sp.mesh.scale.setScalar(sc);

        // Warm amber glow near the flame trench -> cool silver-slate as smoke billows outward
        sp.mat.color.copy(smokeWarm).lerp(smokeCool, clamp01(cycle * 1.35));
        const puffAlpha = Math.sin(cycle * Math.PI) * 0.56 * ignitionT * smokeGlobalFade;
        sp.mat.opacity = puffAlpha;
      }
    }

    /* ---------- 5. Camera Choreography (Pad -> Liftoff Tracking -> Starry Orbit) ---------- */
    const altitudeT = clamp01(range01(p, 0.14, 0.62));
    const orbitSettleT = smootherstep(range01(p, 0.52, 0.92));

    // Act 1: Frame Space Shuttle Atlantis + LC-39A complex on LEFT/CENTER so slogan card has clean room on right
    const padCamX = isPortrait ? 1.5 : 5.2;
    const padCamY = isPortrait ? 9.6 : 9.0;
    const padCamZ = isPortrait ? 35.0 : 29.0;

    // Act 2 & 3: Track climbing rocket until p = 0.88, then lock camera so the rocket blasts off upward out of frame
    rocketPosAt(Math.min(p, 0.88), tmpPos);
    const chaseX = tmpPos.x + (isPortrait ? 1.5 : 6.2) + orbitSettleT * (isPortrait ? 4.0 : 12.0);
    const chaseY = tmpPos.y + MathUtils.lerp(4.2, -3.5, altitudeT) + orbitSettleT * 4.0;
    const chaseZ = tmpPos.z + (isPortrait ? 32.0 : 25.0) + orbitSettleT * 10.0;

    const camTrackBlend = easeInOutCubic(range01(p, 0.14, 0.42));
    const camShakeX = Math.sin(elapsed * 42) * padShake;
    const camShakeY = Math.cos(elapsed * 48) * padShake * 0.7;

    camera.position.set(
      MathUtils.lerp(padCamX, chaseX, camTrackBlend) + camShakeX,
      MathUtils.lerp(padCamY, chaseY, camTrackBlend) + camShakeY,
      MathUtils.lerp(padCamZ, chaseZ, camTrackBlend),
    );

    const padLookX = isPortrait ? 0.0 : 2.6;
    const padLookY = 6.2;
    const padLookZ = 0.0;

    const chaseLookX = tmpPos.x + (isPortrait ? 0.0 : 4.5) + orbitSettleT * (isPortrait ? 2.0 : 10.0);
    const chaseLookY = tmpPos.y + 5.2 - orbitSettleT * 2.5;
    const chaseLookZ = tmpPos.z;

    lookTarget.set(
      MathUtils.lerp(padLookX, chaseLookX, camTrackBlend),
      MathUtils.lerp(padLookY, chaseLookY, camTrackBlend),
      MathUtils.lerp(padLookZ, chaseLookZ, camTrackBlend),
    );
    camera.lookAt(lookTarget);

    /* ---------- 6. Twin SRB Ascent Vapor Trail Ribbons Behind Rocket ---------- */
    camera.getWorldDirection(tmpView);
    const showTrail = p > 0.14 && p < 0.88;
    const trailFade =
      smootherstep(range01(p, 0.14, 0.22)) * (1 - smootherstep(range01(p, 0.68, 0.88)));
    const trailSpan = Math.max(0.001, p - 0.14);
    const trailStep = Math.min(0.2, trailSpan);

    for (const vr of srbVaporRibbons) {
      vr.mesh.visible = showTrail;
      if (!showTrail) continue;
      vr.mat.uniforms.uOpacity.value = 0.72 * trailFade;

      for (let k = 0; k < VAPOR_SAMPLES; k += 1) {
        // Samples spread evenly along the flown path (never bunching or twisting at the clamp)
        const pk = p - (k / (VAPOR_SAMPLES - 1)) * trailStep;
        const pitchK = rocketPosAt(pk, tmpPos);
        rocketPosAt(Math.max(0.14, pk - 0.003), tmpPrev);
        tmpFwd.subVectors(tmpPos, tmpPrev);
        if (tmpFwd.lengthSq() < 1e-6) tmpFwd.set(0, 1, 0);
        tmpFwd.normalize();

        // Anchor each ribbon sample at the SRB nozzle exhaust (local x = ±1.78, y = -3.5), pitched with the stack
        const cp = Math.cos(pitchK);
        const sp = Math.sin(pitchK);
        tmpPos.x += vr.localX * cp - -3.5 * sp;
        tmpPos.y += vr.localX * sp + -3.5 * cp;

        tmpSide.crossVectors(tmpFwd, tmpView).normalize();
        if (!Number.isFinite(tmpSide.x)) tmpSide.set(1, 0, 0);

        const halfW = 0.3 + k * 0.055;
        tmpUp.copy(tmpSide).multiplyScalar(halfW);

        const i6 = k * 6;
        vr.positions[i6] = tmpPos.x + tmpUp.x;
        vr.positions[i6 + 1] = tmpPos.y + tmpUp.y;
        vr.positions[i6 + 2] = tmpPos.z + tmpUp.z;
        vr.positions[i6 + 3] = tmpPos.x - tmpUp.x;
        vr.positions[i6 + 4] = tmpPos.y - tmpUp.y;
        vr.positions[i6 + 5] = tmpPos.z - tmpUp.z;

        const life = 1 - k / (VAPOR_SAMPLES - 1);
        const alpha = Math.pow(life, 1.5) * 0.8;
        vr.alphas[k * 2] = alpha;
        vr.alphas[k * 2 + 1] = alpha;
      }
      (vr.geo.attributes.position as BufferAttribute).needsUpdate = true;
      (vr.geo.attributes.aAlpha as BufferAttribute).needsUpdate = true;
    }

    /* ---------- 7. 3D-to-Screen Anchor Projection for UI Text Tracking ---------- */
    if (onAnchor) {
      camera.updateMatrixWorld();
      rocketGroup.updateMatrixWorld();
      // Project mid-body of the rocket (local y = 6.2 along booster/interstage)
      anchorWorld.set(0, 6.2, 0).applyMatrix4(rocketGroup.matrixWorld);
      anchorWorld.project(camera);
      const xPct = MathUtils.clamp((anchorWorld.x * 0.5 + 0.5) * 100, 8, 92);
      const yPct = MathUtils.clamp((-anchorWorld.y * 0.5 + 0.5) * 100, 12, 86);

      // Project rocket nose / fairing apex (local y = 10.6)
      noseWorld.set(0, 10.6, 0).applyMatrix4(rocketGroup.matrixWorld);
      noseWorld.project(camera);
      const noseXPct = MathUtils.clamp((noseWorld.x * 0.5 + 0.5) * 100, 8, 92);
      const noseYPct = MathUtils.clamp((-noseWorld.y * 0.5 + 0.5) * 100, 10, 84);

      onAnchor({ xPct, yPct, noseXPct, noseYPct, altitudeT });
    }
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(scene);
    smokeTex.dispose();
    nozzleGlowTex.dispose();
    envTex.dispose();
  };

  return { scene, camera, update, dispose };
}
