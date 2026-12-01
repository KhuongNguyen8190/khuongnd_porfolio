import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';

const TAU = Math.PI * 2;

export interface WaveConfig {
  L: number;   // wavelength in metres
  A: number;   // amplitude in metres
  deg: number; // heading offset in degrees
  Q: number;   // steepness factor
}

// 8-wave Gerstner spectrum inspired by Meng To / ThreeUI ultra-realistic ocean
export const DEFAULT_OCEAN_SPECTRUM: WaveConfig[] = [
  { L: 78.0, A: 0.38, deg: 0.0, Q: 0.16 },
  { L: 48.0, A: 0.24, deg: 22.0, Q: 0.14 },
  { L: 32.0, A: 0.16, deg: -18.0, Q: 0.12 },
  { L: 20.0, A: 0.10, deg: 36.0, Q: 0.10 },
  { L: 12.8, A: 0.06, deg: -28.0, Q: 0.08 },
  { L: 8.0, A: 0.035, deg: 14.0, Q: 0.06 },
  { L: 5.2, A: 0.020, deg: -46.0, Q: 0.04 },
  { L: 3.2, A: 0.010, deg: 60.0, Q: 0.03 },
];

export interface GerstnerWaves {
  list: Array<{
    L: number;
    A: number;
    Q: number;
    k: number;
    omega: number;
    dx: number;
    dz: number;
    QA: number;
    seed: number;
  }>;
  count: number;
  uPhase: Float32Array;
  time: number;
  amplitude: number;
  steepness: number;
  update: (dt: number) => void;
  height: (x: number, z: number) => number;
}

export function createGerstnerWaves({
  direction = 1.25,
  spectrum = DEFAULT_OCEAN_SPECTRUM,
  gravity = 9.81,
}: {
  direction?: number;
  spectrum?: WaveConfig[];
  gravity?: number;
} = {}): GerstnerWaves {
  const list = spectrum.map(({ L, A, deg, Q }, i) => {
    const k = TAU / L;
    const heading = direction + (deg * Math.PI) / 180;
    return {
      L,
      A,
      Q,
      k,
      omega: Math.sqrt(gravity * k),
      dx: Math.sin(heading),
      dz: Math.cos(heading),
      QA: Q / k,
      seed: (i * 2.39996) % TAU,
    };
  });

  const count = list.length;
  const uPhase = new Float32Array(count);

  const waves: GerstnerWaves = {
    list,
    count,
    uPhase,
    time: 0,
    amplitude: 1.0,
    steepness: 1.0,

    update(dt: number) {
      this.time += dt;
      for (let i = 0; i < count; i += 1) {
        const w = list[i];
        let ph = -w.omega * this.time + w.seed;
        ph %= TAU;
        if (ph < 0) ph += TAU;
        this.uPhase[i] = ph;
      }
    },

    height(x: number, z: number): number {
      let px = x;
      let pz = z;
      const a = this.amplitude;
      const q = this.steepness;

      // Invert horizontal displacement with 3 fixed-point steps for accurate physical buoyancy
      for (let step = 0; step < 3; step += 1) {
        let dx = 0;
        let dz = 0;
        for (let i = 0; i < count; i += 1) {
          const w = list[i];
          const th = w.k * (w.dx * px + w.dz * pz) + this.uPhase[i];
          const c = Math.cos(th);
          dx += w.QA * q * w.dx * c;
          dz += w.QA * q * w.dz * c;
        }
        px = x - dx;
        pz = z - dz;
      }

      let dy = 0;
      for (let i = 0; i < count; i += 1) {
        const w = list[i];
        const th = w.k * (w.dx * px + w.dz * pz) + this.uPhase[i];
        dy += w.A * a * Math.sin(th);
      }
      return dy;
    },
  };

  return waves;
}

/**
 * Creates infinite exponential radial rings ocean geometry.
 * Concentrates vertex density right around the camera and projects out to 3500m+
 * so the ocean meets the sky horizon seamlessly with zero rectangular edges.
 */
export function createOceanConcentricGeometry({
  rings = 140,
  segments = 220,
  maxRadius = 3800,
}: {
  rings?: number;
  segments?: number;
  maxRadius?: number;
} = {}): BufferGeometry {
  const pos: number[] = [0, 0, 0];
  const idx: number[] = [];

  const radiusAt = (i: number) => {
    const t = i / rings;
    return 10.0 * (Math.exp(3.6 * t) - 1.0) * (maxRadius / 360.0);
  };

  for (let i = 1; i <= rings; i += 1) {
    const r = radiusAt(i);
    for (let j = 0; j < segments; j += 1) {
      const a = (j / segments) * TAU;
      pos.push(Math.cos(a) * r, 0, Math.sin(a) * r);
    }
  }

  for (let j = 0; j < segments; j += 1) {
    idx.push(0, 1 + ((j + 1) % segments), 1 + j);
  }

  for (let i = 1; i < rings; i += 1) {
    const a = 1 + (i - 1) * segments;
    const b = 1 + i * segments;
    for (let j = 0; j < segments; j += 1) {
      const h = (j + 1) % segments;
      idx.push(a + j, a + h, b + j, a + h, b + h, b + j);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

const GERSTNER_GLSL = /* glsl */ `
#define NW 8
uniform vec4 uWaveDir[NW];   // dx, dz, k, A
uniform vec4 uWaveQ[NW];     // QA, L, 0, 0
uniform float uWavePhase[NW];
uniform float uAmp;
uniform float uSteep;

vec3 computeGerstner(vec2 p, float footprint, out vec3 dPdx, out vec3 dPdz, out float crest) {
  vec3 d = vec3(0.0);
  dPdx = vec3(1.0, 0.0, 0.0);
  dPdz = vec3(0.0, 0.0, 1.0);
  crest = 0.0;

  for (int i = 0; i < NW; i++) {
    vec4 w = uWaveDir[i];
    float L = uWaveQ[i].y;
    // Footprint fade stops distant waves from aliasing/boiling
    float fade = 1.0 - smoothstep(L * 0.16, L * 0.48, footprint);
    if (fade <= 0.0) continue;

    float A = w.w * fade * uAmp;
    float QA = uWaveQ[i].x * fade * uSteep;
    float th = w.z * dot(w.xy, p) + uWavePhase[i];
    float s = sin(th);
    float c = cos(th);

    d.y += A * s;
    d.x += QA * w.x * c;
    d.z += QA * w.y * c;

    float kA = w.z * A;
    float kQA = w.z * QA;
    dPdx.x -= kQA * w.x * w.x * s;
    dPdx.y += kA * w.x * c;
    dPdx.z -= kQA * w.x * w.y * s;

    dPdz.x -= kQA * w.x * w.y * s;
    dPdz.y += kA * w.y * c;
    dPdz.z -= kQA * w.y * w.y * s;

    crest += kQA * s;
  }
  return d;
}
`;

export interface OceanMaterialOptions {
  waves: GerstnerWaves;
  sunDir: Vector3;
  sunColor?: Color | string;
  deepColor?: Color | string;
  scatterColor?: Color | string;
  horizonColor?: Color | string;
  skyZenithColor?: Color | string;
  skyHorizonColor?: Color | string;
  isNight?: boolean;
}

export function createUltraOceanMaterial({
  waves,
  sunDir,
  sunColor = '#FFE2B8',
  deepColor = '#062038',
  scatterColor = '#14687A',
  horizonColor = '#E8A06C',
  skyZenithColor = '#24325A',
  skyHorizonColor = '#F2AA7A',
  isNight = false,
}: OceanMaterialOptions): ShaderMaterial {
  const waveDirArr = waves.list.map((w) => [w.dx, w.dz, w.k, w.A]);
  const waveQArr = waves.list.map((w) => [w.QA, w.L, 0, 0]);

  const uniforms = {
    uTime: { value: 0 },
    uCamPos: { value: new Vector3() },
    uSunDir: { value: sunDir.clone().normalize() },
    uSunColor: { value: new Color(sunColor) },
    uDeepColor: { value: new Color(deepColor) },
    uScatterColor: { value: new Color(scatterColor) },
    uHorizonColor: { value: new Color(horizonColor) },
    uSkyZenith: { value: new Color(skyZenithColor) },
    uSkyHorizon: { value: new Color(skyHorizonColor) },
    uWaveDir: { value: waveDirArr.map((v) => new Vector3(v[0], v[1], v[2])) },
    uWaveQ: { value: waveQArr.map((v) => new Vector3(v[0], v[1], v[2])) },
    uWavePhase: { value: waves.uPhase },
    uAmp: { value: 1.0 },
    uSteep: { value: 0.92 },
    uIsNight: { value: isNight ? 1.0 : 0.0 },
  };

  const vertexShader = /* glsl */ `
    ${GERSTNER_GLSL}
    varying vec3 vWorld;
    varying vec2 vBase;
    varying float vHeight;
    varying vec3 vVertexNormal;

    void main() {
      vec3 p = position;
      float r = length(p.xz);
      float spacing = 0.035 * (r + 14.0);
      vec3 dPdx, dPdz;
      float crest;
      vec3 d = computeGerstner(p.xz, spacing * 1.25, dPdx, dPdz, crest);
      vVertexNormal = normalize(cross(dPdz, dPdx));

      vec3 wp = p + d;
      vWorld = wp;
      vBase = p.xz;
      vHeight = d.y;
      gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
    }
  `;

  const fragmentShader = /* glsl */ `
    ${GERSTNER_GLSL}
    uniform float uTime;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform vec3 uDeepColor;
    uniform vec3 uScatterColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uSkyZenith;
    uniform vec3 uSkyHorizon;
    uniform float uIsNight;

    varying vec3 vWorld;
    varying vec2 vBase;
    varying float vHeight;
    varying vec3 vVertexNormal;

    void main() {
      vec3 toCam = uCamPos - vWorld;
      float dist = length(toCam);
      vec3 V = toCam / max(dist, 1e-4);

      vec2 fw2 = fwidth(vBase);
      float foot = max(fw2.x + fw2.y, 1e-3);
      vec3 dPdx, dPdz;
      float crest;
      computeGerstner(vBase, foot * 2.0, dPdx, dPdz, crest);
      vec3 N = normalize(cross(dPdz, dPdx));

      // Multi-octave micro-wave ripples for crisp, sparkling ocean surface detail
      float mr1 = sin(dot(vBase, vec2(1.4, 0.9)) * 0.55 + uTime * 2.2);
      float mr2 = cos(dot(vBase, vec2(-0.9, 1.6)) * 0.68 - uTime * 1.8);
      float mr3 = sin(dot(vBase, vec2(2.3, -1.7)) * 1.15 + uTime * 2.7) * 0.5;
      float rippleStr = clamp(1.0 - dist / 650.0, 0.0, 1.0) * 0.065;
      vec3 Nd = normalize(N + vec3((mr1 + mr3) * rippleStr, 0.0, (mr2 - mr3) * rippleStr));

      // Balanced Fresnel so rich sapphire/turquoise water body shows through
      float NdV = max(dot(Nd, V), 0.0);
      float F = 0.02 + 0.66 * pow(clamp(1.0 - NdV, 0.0, 1.0), 4.0);

      // Procedural sky reflection
      vec3 R = reflect(-V, Nd);
      R.y = abs(R.y) + 0.003;
      vec3 skyReflect = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.48));

      // Vibrant translucent subsurface scattering through wave crests
      float towardSun = pow(max(dot(-V.xz / max(length(V.xz), 1e-4), normalize(uSunDir.xz)), 0.0), 1.6);
      float hgtNorm = smoothstep(-0.22, 0.45, vHeight);
      float sss = (0.28 + towardSun * 0.72) * hgtNorm * (0.45 + (1.0 - N.y) * 2.8);
      vec3 body = mix(uDeepColor, uScatterColor, clamp(sss, 0.0, 1.0));

      vec3 col = mix(body, skyReflect, F);

      // HDR Sun Glitter path dancing across wave crests
      float rl = max(dot(R, normalize(uSunDir)), 0.0);
      float specBroad = pow(rl, 42.0) * (uIsNight > 0.5 ? 0.35 : 1.1);
      float specTight = pow(rl, 980.0) * (uIsNight > 0.5 ? 3.5 : 28.0);
      col += uSunColor * (specBroad + specTight);

      // Atmospheric horizon haze seamlessly merging sea into sky
      float fog = 1.0 - exp(-pow(dist * 0.00062, 1.65));
      col = mix(col, uHorizonColor, clamp(fog, 0.0, 1.0));

      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }
  `;

  return new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
  });
}

/**
 * Procedural atmospheric sky dome shader based on Rayleigh/Mie scattering.
 * Replaces blurry canvas blobs with radiant sun, golden horizon haze, and
 * soft dusk atmosphere that merges seamlessly with the ocean.
 */
export function createAtmosphericSkyMesh({
  radius = 4200,
  sunDir,
  sunColor = '#FFF0D4',
  zenithColor = '#1A2448',
  horizonColor = '#FFAA74',
  hazeColor = '#FF8244',
}: {
  radius?: number;
  sunDir: Vector3;
  sunColor?: Color | string;
  zenithColor?: Color | string;
  horizonColor?: Color | string;
  hazeColor?: Color | string;
}): Mesh {
  const geo = new BufferGeometry();
  // Simple inward sphere geometry for sky dome
  const latBands = 36;
  const lonBands = 48;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let lat = 0; lat <= latBands; lat += 1) {
    const theta = (lat * Math.PI) / latBands;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= lonBands; lon += 1) {
      const phi = (lon * 2 * Math.PI) / lonBands;
      const x = radius * sinTheta * Math.cos(phi);
      const y = radius * cosTheta;
      const z = radius * sinTheta * Math.sin(phi);
      positions.push(x, y, z);
    }
  }

  for (let lat = 0; lat < latBands; lat += 1) {
    for (let lon = 0; lon < lonBands; lon += 1) {
      const first = lat * (lonBands + 1) + lon;
      const second = first + lonBands + 1;
      // Inward facing normals
      indices.push(first, first + 1, second);
      indices.push(second, first + 1, second + 1);
    }
  }

  geo.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uSunColor: { value: new Color(sunColor) },
    uSkyZenith: { value: new Color(zenithColor) },
    uSkyHorizon: { value: new Color(horizonColor) },
    uSkyHaze: { value: new Color(hazeColor) },
  };

  const mat = new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyHaze;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i + vec2(0.0,0.0)), hash(i + vec2(1.0,0.0)), u.x),
                   mix(hash(i + vec2(0.0,1.0)), hash(i + vec2(1.0,1.0)), u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.1;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, 0.0, 1.0);

        // Smooth Rayleigh atmosphere blend from glowing horizon to twilight zenith
        vec3 sky = mix(uSkyHorizon, uSkyZenith, pow(h, 0.44));

        // Sun disc and luminous halo
        float sunCos = dot(dir, normalize(uSunDir));
        float halo = pow(max(sunCos, 0.0), 22.0) * 0.95;
        float disc = smoothstep(0.9982, 0.9997, sunCos) * 5.2;
        sky += uSunColor * (halo + disc);

        // Azimuthal warm glow around the setting sun
        float sunAz = max(dot(normalize(dir.xz), normalize(uSunDir.xz)), 0.0);
        sky += uSkyHaze * pow(sunAz, 3.2) * (1.0 - h * 0.8) * 0.72;

        // Elegant wispy sunset cirrus clouds with golden under-lighting
        if (dir.y > 0.02) {
          vec2 cloudP = dir.xz / (dir.y + 0.14) * 0.22 + vec2(uTime * 0.005, 0.0);
          float cNoise = fbm(cloudP);
          float cMask = smoothstep(0.48, 0.70, cNoise) * smoothstep(0.02, 0.25, dir.y);
          vec3 cloudCol = mix(vec3(0.94, 0.62, 0.45), vec3(1.0, 0.94, 0.84), sunCos * 0.45 + 0.55);
          sky = mix(sky, cloudCol, cMask * 0.55);
        }

        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }
    `,
    depthWrite: false,
    side: 2, // DoubleSide
  });

  const mesh = new Mesh(geo, mat);
  mesh.renderOrder = -100;
  return mesh;
}
