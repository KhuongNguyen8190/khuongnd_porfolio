import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  FogExp2,
  Group,
  HemisphereLight,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  RepeatWrapping,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Water } from 'three/examples/jsm/objects/Water.js';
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

export const AIRLINER_CRUISE_TOP_BG = '#101528';
export const AIRLINER_CRUISE_BOTTOM_BG = '#F5EFE2';

export interface AirlinerCruiseAnchor {
  shipXPct: number;
  shipYPct: number;
  orbitT: number;
}

/* ------------------------------------------------------------------ */
/* Procedural GLSL Ocean Wake Shader (Zero Straight Cut Line Ever!)    */
/* ------------------------------------------------------------------ */

function createOceanWakeShaderMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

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
        float a = 0.52;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.1 + vec2(5.2, 2.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        // Stern is near vUv.x = 0.92, trailing smoothly toward vUv.x = 0.0
        float trail = clamp((0.92 - vUv.x) / 0.92, 0.0, 1.0);
        float yAbs = abs(vUv.y - 0.5) * 2.0;

        // Compact, realistic Kelvin V-wake arms widening behind the stern
        float armPos = 0.025 + trail * 0.24;
        float n = fbm(vec2(vUv.x * 11.0 + uTime * 0.55, vUv.y * 8.0));
        float nFine = fbm(vec2(vUv.x * 24.0 + uTime * 1.1, vUv.y * 16.0));
        float waveY = yAbs + (n - 0.5) * (0.045 + trail * 0.09);

        // Twin aerated V-wake crests + central turbulent propeller wash
        float armWidth = 0.04 + trail * 0.08;
        float vArms = exp(-pow((waveY - armPos) / armWidth, 2.0));
        float centerWash = exp(-pow(waveY / (0.065 + trail * 0.14), 2.0)) * 0.65;

        // Crisp organic foam texture broken up by fine FBM turbulence
        float foamPattern = smoothstep(0.24, 0.78, n * 0.55 + nFine * 0.45);
        float longitudinalDecay = pow(1.0 - trail, 1.25);

        // Curved teardrop radial + FBM noise fade so arms taper to feathery foam tips (zero straight cutoff!)
        float armReach = 0.82 - yAbs * 0.55 + (n - 0.5) * 0.22;
        float tailFade = 1.0 - smoothstep(armReach - 0.35, armReach, trail);

        // Soft outer safety perimeter mask well beyond the teardrop reach
        float perimeterSafe =
          smoothstep(0.0, 0.10, vUv.x) *
          smoothstep(1.0, 0.92, vUv.x) *
          smoothstep(0.0, 0.14, vUv.y) *
          smoothstep(1.0, 0.86, vUv.y);

        float alpha = (vArms * 0.85 + centerWash * 0.55) * (0.45 + 0.55 * foamPattern) * longitudinalDecay * tailFade * perimeterSafe * 0.88;
        if (alpha < 0.004) discard;

        vec3 warmFoam = vec3(1.0, 0.96, 0.91);
        vec3 aquaWash = vec3(0.76, 0.91, 0.96);
        vec3 col = mix(aquaWash, warmFoam, clamp(vArms + nFine * 0.4, 0.0, 1.0));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

function createSoftGlowSpriteTexture(innerColor: string, outerColor: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.35, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Atmospheric Gaussian Condensation Contrail Ribbon                   */
/* ------------------------------------------------------------------ */

const TRAIL_SAMPLES = 72;

function createContrailRibbon() {
  const positions = new Float32Array(TRAIL_SAMPLES * 2 * 3);
  const alphas = new Float32Array(TRAIL_SAMPLES * 2);
  const uvs = new Float32Array(TRAIL_SAMPLES * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i < TRAIL_SAMPLES; i += 1) {
    const along = i / (TRAIL_SAMPLES - 1);
    uvs[i * 4] = along;
    uvs[i * 4 + 1] = -1;
    uvs[i * 4 + 2] = along;
    uvs[i * 4 + 3] = 1;
    if (i < TRAIL_SAMPLES - 1) {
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
      uColor: { value: new Color('#FFF7EE') },
      uOpacity: { value: 0.78 },
      uTime: { value: 0 },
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
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying float vAlpha;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        // Smooth Gaussian cross-section fade so contrails look like soft jet vapor
        float cross = vUv.y;
        float wisp = vnoise(vec2(vUv.x * 18.0 - uTime * 0.6, cross * 3.5));
        float wisp2 = vnoise(vec2(vUv.x * 38.0 - uTime * 1.1, cross * 7.0));
        float spread = mix(4.8, 2.2, vUv.x);
        float gaussian = exp(-cross * cross * spread);
        float vapor = gaussian * (0.72 + 0.28 * wisp) * (0.82 + 0.18 * wisp2);
        float fadeTip = smoothstep(0.0, 0.06, vUv.x);
        float a = vAlpha * vapor * fadeTip * uOpacity;
        if (a < 0.004) discard;
        gl_FragColor = vec4(uColor, a);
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

/* ------------------------------------------------------------------ */
/* Volumetric-Style GLSL FBM Cloud Canopy Shader (Zero Polygon Edges!) */
/* ------------------------------------------------------------------ */

function createVolumetricCloudCanopyMaterial(
  layerSeed: number,
  isBaseDeck: boolean,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSweep: { value: 0 },
      uPlanePos: { value: new Vector2(-32, 4.5) },
      uSeed: { value: layerSeed },
      uIsBaseDeck: { value: isBaseDeck ? 1.0 : 0.0 },
      uSunColor: { value: new Color('#FFD8B2') },
      uHighlightColor: { value: new Color('#FFFBF5') },
      uShadowColor: { value: new Color('#7D8EAD') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSweep;
      uniform vec2 uPlanePos;
      uniform float uSeed;
      uniform float uIsBaseDeck;
      uniform vec3 uSunColor;
      uniform vec3 uHighlightColor;
      uniform vec3 uShadowColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 6; i++) {
          val += amp * noise2D(p);
          p = rot * p * 2.04 + vec2(13.1, 7.7);
          amp *= 0.50;
        }
        return val;
      }

      float billowFbm(vec2 p) {
        vec2 q = vec2(fbm(p + vec2(uSeed, 0.0)), fbm(p + vec2(5.2, 1.3 + uSeed)));
        float base = fbm(p + 0.58 * q);
        float ridges = 1.0 - abs(fbm(p * 1.9 - 0.35 * q) * 2.0 - 1.0);
        return base * 0.70 + ridges * 0.30;
      }

      void main() {
        vec2 pos = vWorldPos.xz;

        // Soft boundary fade only at very far plane perimeter (well outside viewport)
        vec2 edge = smoothstep(0.0, 0.06, vUv) * smoothstep(1.0, 0.94, vUv);
        float edgeMask = edge.x * edge.y;
        if (edgeMask < 0.005) discard;

        // STRICT 100% SOLID OPAQUE AHEAD OF AIRLINER (pos.x > uPlanePos.x - 1.5)!
        // Only strictly behind the airliner's tail (pos.x < uPlanePos.x - 2.0) does the V-wake open!
        float behindPlane = smoothstep(uPlanePos.x - 1.0, uPlanePos.x - 10.0, pos.x);
        float behindDist = max(0.0, uPlanePos.x - pos.x - 2.0);
        float activePart = smoothstep(0.01, 0.14, uSweep);
        float sideSign = (pos.y - uPlanePos.y * 0.35) >= 0.0 ? 1.0 : -1.0;

        // Curl cloud texture outward away from the jet wake
        vec2 partedPos = pos;
        partedPos.y -= sideSign * activePart * behindPlane * (behindDist * 0.24 + uSweep * 14.0);
        partedPos.x -= uSweep * 8.0 + uTime * (0.38 + uSeed * 0.1);

        vec2 p = partedPos * 0.048;
        float d = billowFbm(p);

        // Directional Beer-Lambert sunset lighting along sun vector (-0.32, -0.93)
        vec2 sunStep = vec2(-0.32, -0.93) * 0.20;
        float dSun = billowFbm(p + sunStep);
        float lightGrad = clamp((d - dSun) * 3.1 + 0.56, 0.0, 1.0);

        // Fluffy FBM V-wake erosion strictly behind the airliner's tail -> 0.0 ahead so alpha = 1.0!
        float latDist = abs(pos.y - mix(uPlanePos.y * 0.45, 0.0, uSweep));
        float wakeHalfW = behindDist * 0.58 + pow(uSweep, 1.5) * 32.0;
        float billowEdge = (d - 0.5) * 10.0;
        float rawOpen = 1.0 - smoothstep(wakeHalfW - 8.5, wakeHalfW + 7.5, latDist + billowEdge);
        float wakeOpen = rawOpen * behindPlane * activePart;
        float wakeMask = 1.0 - wakeOpen;

        // Global clear ONLY after the airliner has swept all the way across (0.80 -> 1.0)
        float globalFade = 1.0 - smoothstep(0.80, 1.0, uSweep);

        float alpha;
        if (uIsBaseDeck > 0.5) {
          // 100% SOLID OPAQUE thick stratocumulus blanket ahead of the airliner (ZERO see-through!)
          alpha = clamp(wakeMask * globalFade * edgeMask, 0.0, 1.0);
        } else {
          // Parallaxed high sunlit cumulus crests drifting atop the opaque base cloud sea
          float crest = smoothstep(0.42, 0.74, d);
          alpha = crest * wakeMask * globalFade * edgeMask * 0.92;
        }
        if (alpha < 0.008) discard;

        // Multi-scale sunlit cumulus shading: slate-blue troughs -> warm apricot -> glowing ivory crowns
        float crown = smoothstep(0.36, 0.84, d);
        vec3 col = mix(uShadowColor, uSunColor, lightGrad);
        col = mix(col, uHighlightColor, crown * 0.78 * (0.45 + 0.55 * lightGrad));

        // Glowing sunlit silver-lining along the parting V-wake walls
        float wakeRim = smoothstep(0.08, 0.55, wakeMask) * (1.0 - smoothstep(0.55, 0.98, wakeMask));
        col += vec3(0.28, 0.16, 0.07) * wakeRim * (0.5 + 0.5 * lightGrad);

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: isBaseDeck,
    side: DoubleSide,
  });
}

/* ------------------------------------------------------------------ */
/* High-Res Mipmapped Seamless Water Normal Map (Zero Pixelation)      */
/* ------------------------------------------------------------------ */

function createSeamlessWaterNormalTexture(size = 512, maxAnisotropy = 8): DataTexture {
  const data = new Uint8Array(size * size * 4);
  const harmonics = [
    { fx: 2, fy: 3, amp: 0.22, ph: 0.4 },
    { fx: -3, fy: 5, amp: 0.17, ph: 1.7 },
    { fx: 5, fy: -4, amp: 0.14, ph: 2.9 },
    { fx: 7, fy: 6, amp: 0.1, ph: 0.8 },
    { fx: -8, fy: 9, amp: 0.08, ph: 4.1 },
    { fx: 11, fy: -7, amp: 0.065, ph: 2.2 },
    { fx: 13, fy: 11, amp: 0.05, ph: 5.0 },
    { fx: -15, fy: -12, amp: 0.04, ph: 1.3 },
    { fx: 19, fy: -17, amp: 0.028, ph: 3.6 },
    { fx: -23, fy: 21, amp: 0.02, ph: 0.9 },
  ];

  const tau = Math.PI * 2;
  for (let y = 0; y < size; y += 1) {
    const v = (y / size) * tau;
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * tau;
      let dhdu = 0;
      let dhdv = 0;
      for (let i = 0; i < harmonics.length; i += 1) {
        const h = harmonics[i];
        const phase = h.fx * u + h.fy * v + h.ph;
        const c = Math.cos(phase);
        dhdu += h.amp * h.fx * c;
        dhdv += h.amp * h.fy * c;
      }
      const nx = -dhdu * 0.14;
      const ny = -dhdv * 0.14;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType);
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Scene Factory: Top-Down Overhead Airliner + Volumetric Cloud Reveal */
/*                -> Luxury Cruise Ship on Sunset Fjord Ocean          */
/* ------------------------------------------------------------------ */

export function createAirlinerCruiseScene(
  { renderer, isMobile }: PinnedStageContext,
  onAnchor?: (anchor: AirlinerCruiseAnchor) => void,
): PinnedStageScene {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  let isDisposed = false;

  const scene = new Scene();
  scene.background = new Color('#E4C2AC');
  scene.fog = new FogExp2('#DFC0AE', 0.00072);

  const pmrem = new PMREMGenerator(renderer);
  let envTex: Texture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.92;
  pmrem.dispose();

  const skyDomeGeo = new SphereGeometry(3800, 48, 32);
  skyDomeGeo.scale(-1, 1, 1);
  const skyDomeMat = new MeshBasicMaterial({
    color: '#E4C2AC',
    side: DoubleSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new Mesh(skyDomeGeo, skyDomeMat);
  skyDome.renderOrder = -20;
  skyDome.rotation.y = 0.55;
  scene.add(skyDome);

  let skyEquirectTex: Texture | null = null;
  new TextureLoader().load(
    '/assets/chapters/seasky_sky_equirect.jpg',
    (tex) => {
      if (isDisposed) {
        tex.dispose();
        return;
      }
      tex.mapping = EquirectangularReflectionMapping;
      tex.colorSpace = SRGBColorSpace;
      skyEquirectTex = tex;
      skyDomeMat.map = tex;
      skyDomeMat.color.set('#FFFFFF');
      skyDomeMat.needsUpdate = true;

      const envPmrem = new PMREMGenerator(renderer);
      const nextEnv = envPmrem.fromEquirectangular(tex).texture;
      envPmrem.dispose();
      envTex.dispose();
      envTex = nextEnv;
      scene.environment = envTex;
      scene.environmentIntensity = 0.98;
    },
    undefined,
    (err) => {
      console.warn('SeaSky equirect load fallback:', err);
    },
  );

  const camera = new PerspectiveCamera(44, 1, 0.2, 5000);
  camera.position.set(0, 56, 7);

  /* ---------- Warm Afternoon Sunset Lighting ---------- */
  const sunDir = new Vector3(-0.32, 0.18, -0.93).normalize();

  const hemi = new HemisphereLight('#C8DCF2', '#263C52', 0.98);
  scene.add(hemi);

  const sunLight = new DirectionalLight('#FFC68E', 3.0);
  sunLight.position.set(-34, 24, -88);
  scene.add(sunLight);

  const warmFill = new DirectionalLight('#90BEE6', 0.88);
  warmFill.position.set(36, 28, 44);
  scene.add(warmFill);

  /* ---------- Clean Sculpted Fjord Mountains (seasky_mountains.glb) ---------- */
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const mountainTexLoader = new TextureLoader();
  const mountainSnowDiffuse = mountainTexLoader.load('/assets/chapters/seasky_snow_diffuse.jpg');
  mountainSnowDiffuse.wrapS = RepeatWrapping;
  mountainSnowDiffuse.wrapT = RepeatWrapping;
  mountainSnowDiffuse.colorSpace = SRGBColorSpace;
  mountainSnowDiffuse.anisotropy = Math.min(8, maxAniso);

  const mountainRockNormal = mountainTexLoader.load('/assets/chapters/seasky_rock_normal.jpg');
  mountainRockNormal.wrapS = RepeatWrapping;
  mountainRockNormal.wrapT = RepeatWrapping;
  mountainRockNormal.anisotropy = Math.min(8, maxAniso);

  loadGLBModel('/assets/chapters/seasky_mountains.glb')
    .then((mountains) => {
      if (isDisposed) return;
      const mountainMat = new MeshStandardMaterial({
        map: mountainSnowDiffuse,
        normalMap: mountainRockNormal,
        normalScale: new Vector2(0.85, 0.85),
        vertexColors: true,
        roughness: 0.84,
        metalness: 0.03,
        envMapIntensity: 0.65,
      });
      mountains.traverse((child) => {
        if (child instanceof Mesh) {
          child.material = mountainMat;
        }
      });
      scene.add(mountains);
    })
    .catch((err) => {
      console.warn('SeaSky mountains GLB load fallback:', err);
    });

  /* ---------- Silky-Smooth Real-Time Planar Reflection Ocean (Water.js) ---------- */
  const waterNormals = createSeamlessWaterNormalTexture(512, maxAniso);
  const waterGeo = new PlaneGeometry(3600, 3600);
  const water = new Water(waterGeo, {
    textureWidth: isMobile ? 512 : 1024,
    textureHeight: isMobile ? 512 : 1024,
    waterNormals,
    sunDirection: sunDir,
    sunColor: 0xffc082,
    waterColor: 0x0b3148,
    distortionScale: 1.25,
    fog: true,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0;
  if (water.material.uniforms['size']) {
    water.material.uniforms['size'].value = 2.4;
  }
  scene.add(water);

  /* ---------- 2-Layer 100% Opaque Base Cloud Sea + Sunlit Cumulus Crests ---------- */
  const cloudLowerMat = createVolumetricCloudCanopyMaterial(0.0, true);
  const cloudUpperMat = createVolumetricCloudCanopyMaterial(4.7, false);

  const cloudLowerMesh = new Mesh(new PlaneGeometry(240, 175), cloudLowerMat);
  cloudLowerMesh.rotation.x = -Math.PI / 2;
  cloudLowerMesh.position.set(0, 19.2, 2.0);
  cloudLowerMesh.renderOrder = 4;
  scene.add(cloudLowerMesh);

  const cloudUpperMesh = new Mesh(new PlaneGeometry(220, 160), cloudUpperMat);
  cloudUpperMesh.rotation.x = -Math.PI / 2;
  cloudUpperMesh.position.set(0, 21.8, 2.5);
  cloudUpperMesh.renderOrder = 5;
  scene.add(cloudUpperMesh);

  /* ---------- Hero 1: Photorealistic Top-Down Airliner (airliner.glb) ---------- */
  const airlinerGroup = new Group();
  scene.add(airlinerGroup);

  const airlinerHolder = new Group();
  airlinerGroup.add(airlinerHolder);

  // Subtle wingtip navigation lights (port red, starboard emerald) + dorsal strobe
  const redGlowTex = createSoftGlowSpriteTexture('rgba(255,90,90,1)', 'rgba(239,68,68,0.45)');
  const greenGlowTex = createSoftGlowSpriteTexture('rgba(80,255,160,1)', 'rgba(16,185,129,0.45)');
  const whiteGlowTex = createSoftGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(254,240,138,0.5)');

  const makeNavLight = (tex: CanvasTexture, size: number) =>
    new Mesh(
      new PlaneGeometry(size, size),
      new MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
      }),
    );

  const portLight = makeNavLight(redGlowTex, 1.05);
  portLight.position.set(5.9, 0.35, -1.65);
  const starboardLight = makeNavLight(greenGlowTex, 1.05);
  starboardLight.position.set(-5.9, 0.35, -1.65);
  const strobeLight = makeNavLight(whiteGlowTex, 1.35);
  strobeLight.position.set(0, 0.95, 0.2);
  airlinerGroup.add(portLight, starboardLight, strobeLight);

  const engineOffsets = [new Vector3(2.05, -0.58, 0.45), new Vector3(-2.05, -0.58, 0.45)];
  const contrails = engineOffsets.map(() => createContrailRibbon());
  contrails.forEach((tr) => scene.add(tr.mesh));

  /* ---------- Hero 2: 3D Luxury Cruise Ship (cruise_ship_hull.glb) ---------- */
  const shipGroup = new Group();
  shipGroup.position.set(-2.5, 0.0, 0.0);
  scene.add(shipGroup);

  const shipHolder = new Group();
  shipHolder.rotation.y = Math.PI;
  shipGroup.add(shipHolder);

  const shipDeckGlow = new PointLight('#FFD59E', 1.6, 16);
  shipDeckGlow.position.set(0.5, 3.8, 2.8);
  shipGroup.add(shipDeckGlow);

  // Add wake directly to scene (flat & level at y = 0.15, never tilted by ship waveRoll/wavePitch!)
  const wakeMat = createOceanWakeShaderMaterial();
  const wakeMesh = new Mesh(new PlaneGeometry(28, 12), wakeMat);
  wakeMesh.rotation.set(-Math.PI / 2, 0, 0);
  wakeMesh.position.set(-15.2, 0.15, 0);
  wakeMesh.renderOrder = 2;
  scene.add(wakeMesh);

  // Load real 3D Commercial Airliner with photorealistic metallic PBR finish
  loadGLBModel('/assets/chapters/airliner.glb')
    .then((model) => {
      if (isDisposed) return;
      const bbox = new Box3().setFromObject(model);
      const size = bbox.getSize(new Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      // Cleanly scaled to 12.8 so both swept wingtips fit 100% inside the viewport with margin
      const scale = 12.8 / maxDim;
      model.scale.setScalar(scale);

      const center = bbox.getCenter(new Vector3()).multiplyScalar(scale);
      model.position.sub(center);

      model.traverse((child) => {
        if (child instanceof Mesh) {
          const cname = (child.name || '').toLowerCase();
          if (
            (cname.includes('wing') || cname.includes('flap')) &&
            !cname.includes('wingtip') &&
            !cname.includes('door') &&
            !cname.includes('actuator')
          ) {
            const posAttr = child.geometry?.attributes?.position;
            if (posAttr) {
              for (let i = 0; i < posAttr.count; i += 1) {
                const vx = posAttr.getX(i);
                const ax = Math.abs(vx);
                if (ax > 1.2 && ax < 3.6) {
                  posAttr.setX(i, Math.sign(vx) * 0.45);
                }
              }
              posAttr.needsUpdate = true;
              child.geometry.computeVertexNormals();
            }
          }

          if (child.material) {
            const polish = (m: MeshStandardMaterial) => {
              m.side = DoubleSide;
              const n = (m.name || '').toLowerCase();
              if (n.includes('window') || n.includes('glass') || cname.includes('cockpit')) {
                // Deep smoked mirror cockpit glass
                m.color.set('#081424');
                m.metalness = 0.95;
                m.roughness = 0.05;
                m.envMapIntensity = 1.6;
              } else if (
                n.includes('engine') ||
                n.includes('chrome') ||
                n.includes('metal') ||
                cname.includes('engine') ||
                cname.includes('nacelle') ||
                cname.includes('turbine')
              ) {
                // Polished bare chrome engine nacelles & intake lips
                m.color.set('#D8E0EA');
                m.metalness = 0.9;
                m.roughness = 0.14;
                m.envMapIntensity = 1.65;
              } else if (n.includes('tail') || cname.includes('tail') || cname.includes('rudder')) {
                // Signature metallic deep-teal vertical stabilizer
                m.color.set('#0F766E');
                m.metalness = 0.48;
                m.roughness = 0.24;
                m.envMapIntensity = 1.25;
              } else if (cname.includes('wing') || cname.includes('flap') || cname.includes('aileron')) {
                // Subtle brushed-aluminum wing panel tone
                m.color.set('#E4EAF2');
                m.metalness = 0.52;
                m.roughness = 0.28;
                m.envMapIntensity = 1.35;
              } else {
                // Pearlescent-metallic commercial airliner fuselage
                m.color.set('#F3F6FA');
                m.metalness = 0.58;
                m.roughness = 0.22;
                m.envMapIntensity = 1.45;
              }
              m.needsUpdate = true;
            };
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                if (m instanceof MeshStandardMaterial) polish(m);
              });
            } else if (child.material instanceof MeshStandardMaterial) {
              polish(child.material);
            }
          }
        }
      });

      airlinerHolder.add(model);
    })
    .catch((err) => {
      console.warn('Airliner GLB load fallback:', err);
    });

  // Load real 3D Luxury Cruise Ship
  loadGLBModel('/assets/chapters/cruise_ship_hull.glb')
    .then((model) => {
      if (isDisposed) return;
      const bbox = new Box3().setFromObject(model);
      const size = bbox.getSize(new Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 14.5 / maxDim;
      model.scale.setScalar(scale);

      const scaledBox = new Box3().setFromObject(model);
      const center = scaledBox.getCenter(new Vector3());
      model.position.set(-center.x, -scaledBox.min.y - 0.34, -center.z);

      model.traverse((child) => {
        if (child instanceof Mesh && child.material) {
          const polish = (m: MeshStandardMaterial) => {
            m.metalness = Math.min(m.metalness, 0.35);
            m.roughness = Math.max(m.roughness, 0.32);
            if (m.color.r > 0.9 && m.color.g > 0.9 && m.color.b > 0.9) {
              m.color.set('#EAEFF5');
            }
          };
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => {
              if (m instanceof MeshStandardMaterial) polish(m);
            });
          } else if (child.material instanceof MeshStandardMaterial) {
            polish(child.material);
          }
        }
      });

      shipHolder.add(model);
    })
    .catch((err) => {
      console.warn('Cruise ship GLB load fallback:', err);
    });

  /* ---------- Horizontal Top-Down Flight Path Starting Off-Screen Left (-46) ---------- */
  // Starts completely off-screen left (-46) so 100% of screen is thick opaque clouds at p = 0.00
  const airlinerPath = (t: number, out: Vector3) => {
    const x = MathUtils.lerp(-46.0, 44.0, t);
    const y = 25.5 + Math.sin(t * Math.PI) * 0.5;
    const z = MathUtils.lerp(5.0, 2.8, t);
    return out.set(x, y, z);
  };

  const tmpA = new Vector3();
  const tmpB = new Vector3();
  const tmpFwd = new Vector3();
  const tmpSide = new Vector3();
  const tmpUp = new Vector3();
  const tmpView = new Vector3();
  const tmpQuat = new Quaternion();
  const poseObj = new Object3D();
  const lookTarget = new Vector3();
  const anchorWorld = new Vector3();

  const airlinerPoseAt = (t: number, outPos: Vector3, outQuat: Quaternion) => {
    airlinerPath(t, outPos);
    airlinerPath(Math.min(1.02, t + 0.005), tmpB);
    poseObj.position.copy(outPos);
    poseObj.up.set(0, 1, 0);
    poseObj.lookAt(tmpB);
    poseObj.rotateZ(Math.sin(t * Math.PI) * 0.05);
    outQuat.copy(poseObj.quaternion);
  };

  const update = ({ progress, delta, elapsed, width, height }: PinnedStageFrame) => {
    const p = MathUtils.clamp(progress, 0, 1);
    const isPortrait = width / Math.max(1, height) < 0.85;

    // Silky-smooth ocean ripples & infinite sunset sky dome
    if (water.material.uniforms['time']) {
      water.material.uniforms['time'].value += delta * 0.45;
    }
    skyDome.position.copy(camera.position);

    /* ---------- Phase 1 (0.00 -> 0.26): Overhead Airliner Crosses & Parts Cloud Sea ---------- */
    const flightT = range01(p, 0.0, 0.26);
    airlinerPoseAt(flightT, airlinerGroup.position, tmpQuat);
    airlinerGroup.quaternion.copy(tmpQuat);
    airlinerGroup.position.y += Math.sin(elapsed * 1.5) * 0.07;
    airlinerGroup.visible = p < 0.30;

    // Billboard nav lights toward camera + pulsing aviation strobe
    portLight.quaternion.copy(camera.quaternion);
    starboardLight.quaternion.copy(camera.quaternion);
    strobeLight.quaternion.copy(camera.quaternion);
    const strobeFlash = Math.pow(Math.max(0, Math.sin(elapsed * 5.2)), 14);
    (strobeLight.material as MeshBasicMaterial).opacity = 0.15 + strobeFlash * 0.85;

    /* ---------- 100% Opaque Volumetric Cloud Sea V-Wake Reveal (0.02 -> 0.32) ---------- */
    const cloudSweep = smootherstep(range01(p, 0.02, 0.32));
    const showClouds = cloudSweep < 0.995;
    cloudLowerMesh.visible = showClouds;
    cloudUpperMesh.visible = showClouds;
    if (showClouds) {
      cloudLowerMat.uniforms.uTime.value = elapsed;
      cloudLowerMat.uniforms.uSweep.value = cloudSweep;
      cloudLowerMat.uniforms.uPlanePos.value.set(airlinerGroup.position.x, airlinerGroup.position.z);
      // Disable depthWrite during final fade so water reflections blend smoothly
      cloudLowerMat.depthWrite = cloudSweep < 0.45;

      cloudUpperMat.uniforms.uTime.value = elapsed * 1.15;
      cloudUpperMat.uniforms.uSweep.value = MathUtils.clamp(cloudSweep * 1.06, 0, 1);
      cloudUpperMat.uniforms.uPlanePos.value.set(airlinerGroup.position.x, airlinerGroup.position.z);
    }

    /* ---------- Revealed Cruise Ship Sailing Below (0.00 -> 1.00) ---------- */
    const voyageT = easeInOutCubic(range01(p, 0.0, 0.98));
    const shipX = MathUtils.lerp(-2.6, 1.8, voyageT);

    const waveH = Math.sin(elapsed * 1.1 + shipX * 0.15) * 0.03;
    const wavePitch = Math.cos(elapsed * 0.95) * 0.004;
    const waveRoll = Math.sin(elapsed * 0.85) * 0.01;

    shipGroup.position.set(shipX, waveH + 0.04, 0);
    shipGroup.rotation.x = wavePitch;
    shipGroup.rotation.y = 0.16 - voyageT * 0.22;
    shipGroup.rotation.z = waveRoll;

    // Keep wake flat on the ocean plane behind the ship stern (never dipped below water by ship roll!)
    const yaw = shipGroup.rotation.y;
    wakeMat.uniforms.uTime.value = elapsed;
    wakeMesh.position.set(shipX - Math.cos(yaw) * 15.2, 0.15, Math.sin(yaw) * 15.2);
    wakeMesh.rotation.set(-Math.PI / 2, 0, yaw);

    /* ---------- Phase 2 (0.24 -> 0.56): Camera Dive/Zoom -> Phase 3 (0.56 -> 1.00): Close-Up Orbit ---------- */
    const settleT = easeInOutCubic(range01(p, 0.24, 0.56));
    const orbitT = smootherstep(range01(p, 0.56, 1.0));

    const overheadX = 0.0;
    const overheadY = isPortrait ? 62.0 : 56.0;
    const overheadZ = isPortrait ? 9.5 : 7.0;

    const shipCamX = (isPortrait ? 4.8 : 6.2) - orbitT * 1.9;
    const shipCamY = (isPortrait ? 5.2 : 3.8) - orbitT * 0.55;
    const shipCamZ = (isPortrait ? 14.5 : 10.8) - orbitT * 1.4;

    const camX = MathUtils.lerp(overheadX, shipCamX, settleT);
    const camY = MathUtils.lerp(overheadY, shipCamY, settleT) + Math.sin(elapsed * 0.85) * 0.05;
    const camZ = MathUtils.lerp(overheadZ, shipCamZ, settleT);

    camera.position.set(camX, camY, camZ);

    const targetX = MathUtils.lerp(0.0, shipX + (isPortrait ? 0.0 : 0.45), settleT);
    const targetY = MathUtils.lerp(0.0, 1.55, settleT);
    const targetZ = MathUtils.lerp(1.5, -0.35, settleT);
    lookTarget.set(targetX, targetY, targetZ);
    camera.lookAt(lookTarget);

    if (onAnchor) {
      camera.updateMatrixWorld();
      anchorWorld.set(
        shipGroup.position.x + Math.cos(yaw) * 2.4,
        shipGroup.position.y + 2.6,
        shipGroup.position.z - Math.sin(yaw) * 2.4,
      );
      anchorWorld.project(camera);
      const shipXPct = MathUtils.clamp((anchorWorld.x * 0.5 + 0.5) * 100, 0, 100);
      const shipYPct = MathUtils.clamp((-anchorWorld.y * 0.5 + 0.5) * 100, 0, 100);
      onAnchor({ shipXPct, shipYPct, orbitT });
    }

    /* ---------- Atmospheric Gaussian Contrails Streaming Behind Overhead Airliner ---------- */
    camera.getWorldDirection(tmpView);
    const showTrails = flightT > 0.01 && p < 0.30;
    const trailFadeOut = 1 - smootherstep(range01(p, 0.22, 0.30));

    engineOffsets.forEach((offset, ei) => {
      const tr = contrails[ei];
      tr.mesh.visible = showTrails;
      if (!showTrails) return;

      tr.mat.uniforms.uOpacity.value = 0.76 * trailFadeOut;
      tr.mat.uniforms.uTime.value = elapsed;

      for (let k = 0; k < TRAIL_SAMPLES; k += 1) {
        const tk = flightT - k * 0.0045;
        const clampedT = Math.max(0, tk);
        airlinerPoseAt(clampedT, tmpA, tmpQuat);
        tmpB.copy(offset).applyQuaternion(tmpQuat).add(tmpA);

        airlinerPath(Math.max(0, clampedT - 0.005), tmpFwd);
        tmpFwd.sub(tmpA).normalize().negate();
        tmpSide.crossVectors(tmpFwd, tmpView).normalize();
        if (!Number.isFinite(tmpSide.x)) tmpSide.set(0, 0, 1);

        const halfW = 0.22 + k * 0.032;
        tmpUp.copy(tmpSide).multiplyScalar(halfW);

        const i6 = k * 6;
        tr.positions[i6] = tmpB.x + tmpUp.x;
        tr.positions[i6 + 1] = tmpB.y + tmpUp.y;
        tr.positions[i6 + 2] = tmpB.z + tmpUp.z;
        tr.positions[i6 + 3] = tmpB.x - tmpUp.x;
        tr.positions[i6 + 4] = tmpB.y - tmpUp.y;
        tr.positions[i6 + 5] = tmpB.z - tmpUp.z;

        const life = 1 - k / (TRAIL_SAMPLES - 1);
        const born = tk < 0 ? 0 : 1;
        const alpha = Math.pow(life, 1.35) * 0.78 * born;
        tr.alphas[k * 2] = alpha;
        tr.alphas[k * 2 + 1] = alpha;
      }

      (tr.geo.attributes.position as BufferAttribute).needsUpdate = true;
      (tr.geo.attributes.aAlpha as BufferAttribute).needsUpdate = true;
    });
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(scene);
    redGlowTex.dispose();
    greenGlowTex.dispose();
    whiteGlowTex.dispose();
    waterNormals.dispose();
    mountainSnowDiffuse.dispose();
    mountainRockNormal.dispose();
    envTex.dispose();
    skyEquirectTex?.dispose();
  };

  return { scene, camera, update, dispose };
}
