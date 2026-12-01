import {
  Color,
  DoubleSide,
  NormalBlending,
  RawShaderMaterial,
  ShaderMaterial,
  Texture,
  Vector2,
} from 'three';

export const STUDIO_COLORS = {
  canvas: 0xf6f7fb,
  surface: 0xffffff,
  surfaceElevated: 0xeef2f7,
  surfaceMuted: 0xe2e8f0,
  slate: 0x94a3b8,
  ink: 0x0f172a,
  teal: 0x0f766e,
  cyan: 0x0ea5e9,
  emerald: 0x10b981,
  cobalt: 0x2563eb,
  indigo: 0x4f46e5,
  violet: 0x7c3aed,
  amber: 0xb45309,
  gold: 0xd97706,
  red: 0xdc2626,
} as const;

/**
 * Full-viewport 2D Orthographic Architectural Paper & Fluid Data Wave Shader.
 * Renders crisp light-editorial canvas (`#F6F7FB`), blueprint micro-grid lines,
 * gentle simplex flow aurora ribbons tinted per chapter, and pointer TouchTexture ripple.
 */
const STUDIO_PAPER_VERTEX = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const STUDIO_PAPER_FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uScroll;
uniform float uReducedMotion;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform sampler2D uTouch;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 3; i++) {
    value += amp * valueNoise(p);
    p *= 2.02;
    amp *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  float motion = 1.0 - uReducedMotion;
  float t = uTime * 0.16 * motion;

  // Crisp #F6F7FB Studio Paper Base
  vec3 paper = vec3(0.9647, 0.9686, 0.9843);

  // Cursor TouchTexture ripple perturbation
  float touchHeat = texture2D(uTouch, uv).r;
  vec2 warpedUv = uv + vec2(touchHeat * 0.014, -touchHeat * 0.011) * motion;

  // Flowing 2D FBM aurora wave driven by scroll depth
  vec2 flowCoord = vec2(warpedUv.x * aspect * 1.35 + uScroll * 0.55, warpedUv.y * 1.45 - t * 0.45);
  float waveA = fbm(flowCoord + vec2(t * 0.35, -t * 0.25));
  float waveB = fbm(flowCoord * 1.45 - vec2(t * 0.2, uScroll * 1.1));

  // Soft chapter-coded directional luminance gradients (keeps foreground contrast high)
  vec2 pointerAnchor = vec2(0.5 + uPointer.x * 0.18, 0.5 + uPointer.y * 0.14);
  float spotDist = length((warpedUv - pointerAnchor) * vec2(aspect, 1.0));
  float cursorGlow = exp(-spotDist * spotDist * 2.6) * 0.065;

  float auroraMaskA = smoothstep(0.36, 0.88, waveA);
  float auroraMaskB = smoothstep(0.42, 0.92, waveB);

  vec3 col = paper;
  col = mix(col, uPrimaryColor, auroraMaskA * 0.055 + cursorGlow);
  col = mix(col, uSecondaryColor, auroraMaskB * 0.042 + touchHeat * 0.045);

  // Subtle architectural blueprint micro-grid lines (pure smoothstep — safe across WebGL1 & WebGL2)
  vec2 px = uv * uResolution;
  vec2 subGrid = fract(px / 36.0);
  float lineSmall = max(smoothstep(0.955, 1.0, subGrid.x), smoothstep(0.955, 1.0, subGrid.y));
  vec2 majGrid = fract(px / 144.0);
  float lineMajor = max(smoothstep(0.986, 1.0, majGrid.x), smoothstep(0.986, 1.0, majGrid.y));

  vec3 gridInk = mix(vec3(0.0588, 0.0902, 0.1647), uPrimaryColor, 0.35);
  col = mix(col, gridInk, lineSmall * 0.026 + lineMajor * 0.036);

  // Gentle vignette toward paper edges
  float vig = smoothstep(1.38, 0.32, length((uv - 0.5) * vec2(aspect, 1.0)));
  col = mix(vec3(0.933, 0.949, 0.972), col, 0.72 + 0.28 * vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function createStudioPaperShaderMaterial(touchTexture: Texture): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: STUDIO_PAPER_VERTEX,
    fragmentShader: STUDIO_PAPER_FRAGMENT,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uReducedMotion: { value: 0 },
      uResolution: { value: new Vector2(1280, 720) },
      uPointer: { value: new Vector2(0, 0) },
      uPrimaryColor: { value: new Color(STUDIO_COLORS.teal) },
      uSecondaryColor: { value: new Color(STUDIO_COLORS.cyan) },
      uTouch: { value: touchTexture },
    },
  });
}

/**
 * Interactive 2D Particle Grid Shader directly adapted from
 * `brunoimbrizi/interactive-particles` (`particle.vert` + `particle.frag`)
 * ported cleanly to Three.js RawShaderMaterial & light studio palette.
 */
const INTERACTIVE_PARTICLE_VERT = /* glsl */ `
precision highp float;

attribute vec3 position;
attribute vec3 offset;
attribute vec2 uv;
attribute float pindex;
attribute float angle;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;

uniform float uTime;
uniform float uRandom;
uniform float uSize;
uniform float uScroll;
uniform float uReducedMotion;
uniform vec2 uViewportSize;
uniform sampler2D uTouch;

varying vec2 vUv;
varying float vWeight;
varying float vTouch;

float hash1(float n) {
  return fract(sin(n) * 43758.5453123);
}

void main() {
  vUv = uv;
  float motion = 1.0 - uReducedMotion;

  vec2 puv = (offset.xy + uViewportSize * 0.5) / max(vec2(1.0), uViewportSize);
  float touchForce = texture2D(uTouch, clamp(puv, 0.0, 1.0)).r;
  vTouch = touchForce;

  vec3 displaced = offset;
  float phase = hash1(pindex) * 6.28318;
  displaced.x += cos(uTime * 0.45 + phase) * 3.5 * uRandom * motion;
  displaced.y += sin(uTime * 0.38 + phase + uScroll * 4.0) * 3.5 * uRandom * motion;

  // Radial cursor displacement from TouchTexture heat map
  displaced.x += cos(angle) * touchForce * 26.0 * motion;
  displaced.y += sin(angle) * touchForce * 26.0 * motion;

  float pulse = 0.72 + 0.28 * sin(uTime * 1.15 + pindex * 0.37) * motion;
  vWeight = hash1(pindex * 1.7 + 3.1);

  float particleSize = uSize * (0.8 + vWeight * 0.65 + touchForce * 0.9) * pulse;
  vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
  mvPosition.xy += position.xy * particleSize;

  gl_Position = projectionMatrix * mvPosition;
}
`;

const INTERACTIVE_PARTICLE_FRAG = /* glsl */ `
precision highp float;

varying vec2 vUv;
varying float vWeight;
varying float vTouch;

uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform float uOpacity;

void main() {
  float dist = length(vUv - 0.5);
  float alpha = smoothstep(0.5, 0.14, dist);
  if (alpha <= 0.01) discard;

  vec3 tint = mix(uPrimaryColor, uSecondaryColor, clamp(vWeight + vTouch * 0.5, 0.0, 1.0));
  gl_FragColor = vec4(tint, alpha * uOpacity * (0.55 + vTouch * 0.45));
}
`;

export function createInteractiveParticleGridMaterial(
  touchTexture: Texture,
  options?: { size?: number; opacity?: number; primaryHex?: number; secondaryHex?: number },
): RawShaderMaterial {
  return new RawShaderMaterial({
    vertexShader: INTERACTIVE_PARTICLE_VERT,
    fragmentShader: INTERACTIVE_PARTICLE_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uRandom: { value: 1.0 },
      uSize: { value: options?.size ?? 5.2 },
      uScroll: { value: 0 },
      uReducedMotion: { value: 0 },
      uViewportSize: { value: new Vector2(1280, 720) },
      uTouch: { value: touchTexture },
      uPrimaryColor: { value: new Color(options?.primaryHex ?? STUDIO_COLORS.teal) },
      uSecondaryColor: { value: new Color(options?.secondaryHex ?? STUDIO_COLORS.cobalt) },
      uOpacity: { value: options?.opacity ?? 0.38 },
    },
  });
}

/**
 * Kinetic 2D Typography Wave Ribbon Shader adapted from
 * `marioecg/codrops-kinetic-typo` (`planeVertex` / `planeFragment`)
 * + subtle TouchTexture & scroll velocity distortion for IT banners.
 */
const KINETIC_TYPO_PLANE_VERT = /* glsl */ `
varying vec2 vUv;
varying float vWave;

uniform float uTime;
uniform float uHover;
uniform float uReducedMotion;
uniform vec2 uPointer;

void main() {
  vUv = uv;
  vec3 pos = position;
  float motion = 1.0 - uReducedMotion;

  float wave = sin((pos.x * 1.45 - pos.y * 0.95) - uTime * 2.1) * (0.045 + uHover * 0.065);
  float cursorRipple = exp(-length((uv - (uPointer * 0.5 + 0.5)) * vec2(2.4, 1.2)) * 2.6) * uHover * 0.08;

  pos.z += (wave + cursorRipple) * motion;
  vWave = (wave + cursorRipple) * motion;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const KINETIC_TYPO_PLANE_FRAG = /* glsl */ `
precision highp float;

varying vec2 vUv;
varying float vWave;

uniform float uTime;
uniform float uScrollBias;
uniform float uHover;
uniform float uReducedMotion;
uniform sampler2D uTexture;
uniform vec2 uRepeat;
uniform vec3 uAccentColor;

void main() {
  float motion = 1.0 - uReducedMotion;
  float drift = uTime * 0.075 * motion + uScrollBias * 0.35;

  // Row-alternating horizontal marquee UV pan
  float rowSign = vUv.y > 0.5 ? 1.0 : -1.0;
  vec2 uv = fract(vUv * uRepeat + vec2(drift * rowSign, 0.0));

  // Subtle horizontal shear on wave crest
  float shift = vWave * 0.14;
  float r = texture2D(uTexture, fract(uv + vec2(shift, 0.0))).r;
  vec4 center = texture2D(uTexture, uv);
  float b = texture2D(uTexture, fract(uv - vec2(shift, 0.0))).b;

  vec3 texColor = vec3(
    mix(center.r, r, 0.55),
    center.g,
    mix(center.b, b, 0.55)
  );

  // Light shading depth on wave peaks
  float shade = clamp(1.0 - abs(vWave) * 1.65, 0.88, 1.0);
  vec3 finalColor = mix(texColor * shade, uAccentColor, uHover * (1.0 - center.r) * 0.18);

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

export function createKineticTypoPlaneMaterial(
  textTexture: Texture,
  options?: { repeatX?: number; repeatY?: number; accentHex?: number },
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: KINETIC_TYPO_PLANE_VERT,
    fragmentShader: KINETIC_TYPO_PLANE_FRAG,
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uScrollBias: { value: 0 },
      uReducedMotion: { value: 0 },
      uPointer: { value: new Vector2(0, 0) },
      uTexture: { value: textTexture },
      uRepeat: { value: new Vector2(options?.repeatX ?? 2.2, options?.repeatY ?? 2.0) },
      uAccentColor: { value: new Color(options?.accentHex ?? STUDIO_COLORS.teal) },
    },
  });
}

/**
 * Generates an offscreen CanvasTexture from a crisp IT/DevOps phrase for
 * the kinetic typography plane & interactive particle typography sampler.
 */
export function createTypographyCanvasTexture(options: {
  lines: string[];
  width?: number;
  height?: number;
  bgHex?: string;
  inkHex?: string;
  accentHex?: string;
  fontSize?: number;
}): { texture: Texture; canvas: HTMLCanvasElement } {
  const width = options.width ?? 1024;
  const height = options.height ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = options.bgHex ?? '#EEF2F7';
    ctx.fillRect(0, 0, width, height);

    const rowHeight = height / Math.max(1, options.lines.length);
    const fontSize = options.fontSize ?? Math.round(rowHeight * 0.48);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    options.lines.forEach((line, idx) => {
      const y = rowHeight * (idx + 0.5);
      const isAlt = idx % 2 === 1;
      ctx.font = `800 ${fontSize}px "Be Vietnam Pro", "JetBrains Mono", system-ui, sans-serif`;
      ctx.fillStyle = isAlt ? options.accentHex ?? '#0F766E' : options.inkHex ?? '#0F172A';
      const separator = '   //   ';
      const repeated = `${line}${separator}${line}${separator}`;
      ctx.fillText(repeated, 18, y);

      // Hairline editorial divider rule
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, rowHeight * (idx + 1));
      ctx.lineTo(width, rowHeight * (idx + 1));
      ctx.stroke();
    });
  }

  const texture = new Texture(canvas);
  texture.needsUpdate = true;
  return { texture, canvas };
}
