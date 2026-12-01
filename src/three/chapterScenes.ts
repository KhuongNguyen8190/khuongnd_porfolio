import {
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  PlaneGeometry,
  Vector2,
} from 'three';
import type { ChapterId, ScrollySceneState } from '../types/portfolio';
import {
  createInteractiveParticleGridMaterial,
  createStudioPaperShaderMaterial,
  STUDIO_COLORS,
} from './sceneShaders';
import { TouchTexture } from './TouchTexture';
import type { SceneTextureKey, TextureLoadStatus } from './webglTelemetry';
import { SCENE_TEXTURE_KEYS } from './webglTelemetry';

export interface ChapterFrameInput {
  readonly elapsed: number;
  readonly delta: number;
  readonly state: ScrollySceneState;
  readonly pointerX: number;
  readonly pointerY: number;
  readonly reducedMotion: boolean;
}

export interface ChapterPalette {
  readonly primary: number;
  readonly secondary: number;
}

const CHAPTER_PALETTES: Record<ChapterId, ChapterPalette> = {
  prologue: { primary: STUDIO_COLORS.teal, secondary: STUDIO_COLORS.cyan },
  battleground: { primary: STUDIO_COLORS.cobalt, secondary: STUDIO_COLORS.emerald },
  skills: { primary: STUDIO_COLORS.violet, secondary: STUDIO_COLORS.emerald },
  projects: { primary: STUDIO_COLORS.amber, secondary: STUDIO_COLORS.cobalt },
  demos: { primary: STUDIO_COLORS.teal, secondary: STUDIO_COLORS.amber },
  contact: { primary: STUDIO_COLORS.teal, secondary: STUDIO_COLORS.emerald },
};

export interface ChapterScenesController {
  readonly root: Group;
  readonly touchTexture: TouchTexture;
  loadTextures: (
    onStatusChange: (key: SceneTextureKey, status: TextureLoadStatus) => void,
    timeoutMs?: number,
  ) => () => void;
  setViewport: (width: number, height: number) => void;
  addPointerTouch: (normX: number, normY: number) => void;
  update: (ctx: ChapterFrameInput, effectiveProgress: number) => void;
  dispose: () => void;
}

function createParticleMesh(
  viewportW: number,
  viewportH: number,
  isMobile: boolean,
): InstancedBufferGeometry {
  const cols = isMobile ? 12 : 22;
  const rows = isMobile ? 8 : 13;
  const count = cols * rows;

  const quadGeo = new PlaneGeometry(1, 1);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', quadGeo.getAttribute('position'));
  geometry.setAttribute('uv', quadGeo.getAttribute('uv'));
  if (quadGeo.index) {
    geometry.setIndex(quadGeo.index);
  }
  quadGeo.dispose();

  const offsets = new Float32Array(count * 3);
  const pindices = new Float32Array(count);
  const angles = new Float32Array(count);

  const cellW = viewportW / cols;
  const cellH = viewportH / rows;
  let idx = 0;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const jitterX = (((r * 17 + c * 31) % 100) / 100 - 0.5) * cellW * 0.45;
      const jitterY = (((r * 29 + c * 13) % 100) / 100 - 0.5) * cellH * 0.45;
      offsets[idx * 3] = -viewportW * 0.5 + (c + 0.5) * cellW + jitterX;
      offsets[idx * 3 + 1] = -viewportH * 0.5 + (r + 0.5) * cellH + jitterY;
      offsets[idx * 3 + 2] = 0.02;
      pindices[idx] = idx;
      angles[idx] = (idx * 2.39996) % (Math.PI * 2);
      idx += 1;
    }
  }

  geometry.setAttribute('offset', new InstancedBufferAttribute(offsets, 3));
  geometry.setAttribute('pindex', new InstancedBufferAttribute(pindices, 1));
  geometry.setAttribute('angle', new InstancedBufferAttribute(angles, 1));
  geometry.instanceCount = count;

  return geometry;
}

export function createChapterScenesController(options?: {
  isMobile?: boolean;
}): ChapterScenesController {
  const isMobile = options?.isMobile ?? false;
  const root = new Group();
  const touchTexture = new TouchTexture({ size: 96, maxAge: 88, radius: 0.16 });

  let currentW = 0;
  let currentH = 0;

  // Layer 1: Pure 2D Orthographic Architectural Paper & Blueprint Flow Quad
  const paperGeo = new PlaneGeometry(1, 1, 1, 1);
  const paperMat = createStudioPaperShaderMaterial(touchTexture.texture);
  const paperMesh = new Mesh(paperGeo, paperMat);
  paperMesh.position.set(0, 0, -0.5);
  root.add(paperMesh);

  // Layer 2: Interactive 2D GPU Particle Matrix (ported from brunoimbrizi/interactive-particles)
  const particleMat = createInteractiveParticleGridMaterial(touchTexture.texture, {
    size: isMobile ? 4.5 : 5.6,
    opacity: 0.34,
    primaryHex: STUDIO_COLORS.teal,
    secondaryHex: STUDIO_COLORS.cobalt,
  });

  const particleGeo = createParticleMesh(1280, 720, isMobile);
  const particleMesh = new Mesh(particleGeo, particleMat);
  particleMesh.frustumCulled = false;
  root.add(particleMesh);

  const targetPrimary = new Color(STUDIO_COLORS.teal);
  const targetSecondary = new Color(STUDIO_COLORS.cyan);
  const tmpPointer = new Vector2(0, 0);

  return {
    root,
    touchTexture,
    loadTextures: (onStatusChange, _timeoutMs) => {
      // Zero heavy external texture stalls: mark Light-Studio 2D shader plates ready immediately
      const raf = window.requestAnimationFrame(() => {
        for (const key of SCENE_TEXTURE_KEYS) {
          onStatusChange(key, 'loaded');
        }
      });
      return () => {
        window.cancelAnimationFrame(raf);
      };
    },
    setViewport: (width, height) => {
      const safeW = Math.max(320, width);
      const safeH = Math.max(320, height);
      if (Math.abs(safeW - currentW) < 4 && Math.abs(safeH - currentH) < 4) {
        return;
      }
      currentW = safeW;
      currentH = safeH;

      paperMesh.scale.set(safeW, safeH, 1);
      (paperMat.uniforms.uResolution.value as Vector2).set(safeW, safeH);
      (particleMat.uniforms.uViewportSize.value as Vector2).set(safeW, safeH);

      const cols = isMobile ? 12 : 22;
      const rows = isMobile ? 8 : 13;
      const offsets = particleGeo.getAttribute('offset') as InstancedBufferAttribute;
      const arr = offsets.array as Float32Array;
      const cellW = safeW / cols;
      const cellH = safeH / rows;
      let i = 0;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const jitterX = (((r * 17 + c * 31) % 100) / 100 - 0.5) * cellW * 0.45;
          const jitterY = (((r * 29 + c * 13) % 100) / 100 - 0.5) * cellH * 0.45;
          arr[i * 3] = -safeW * 0.5 + (c + 0.5) * cellW + jitterX;
          arr[i * 3 + 1] = -safeH * 0.5 + (r + 0.5) * cellH + jitterY;
          i += 1;
        }
      }
      offsets.needsUpdate = true;
    },
    addPointerTouch: (normX, normY) => {
      touchTexture.addTouch({ x: normX * 0.5 + 0.5, y: normY * 0.5 + 0.5 });
    },
    update: (ctx, effectiveProgress) => {
      if (!ctx.reducedMotion) {
        touchTexture.update(ctx.delta);
      }

      const palette = CHAPTER_PALETTES[ctx.state.activeChapter] ?? CHAPTER_PALETTES.prologue;
      if (ctx.state.activeChapter === 'skills' && ctx.state.aiopsSimPhase === 'triaging') {
        targetPrimary.setHex(STUDIO_COLORS.amber);
        targetSecondary.setHex(STUDIO_COLORS.violet);
      } else if (ctx.state.activeChapter === 'skills' && ctx.state.aiopsSimPhase === 'resolved') {
        targetPrimary.setHex(STUDIO_COLORS.emerald);
        targetSecondary.setHex(STUDIO_COLORS.teal);
      } else {
        targetPrimary.setHex(palette.primary);
        targetSecondary.setHex(palette.secondary);
      }

      const lerpAlpha = ctx.reducedMotion ? 1 : 0.08;
      (paperMat.uniforms.uPrimaryColor.value as Color).lerp(targetPrimary, lerpAlpha);
      (paperMat.uniforms.uSecondaryColor.value as Color).lerp(targetSecondary, lerpAlpha);
      (particleMat.uniforms.uPrimaryColor.value as Color).lerp(targetPrimary, lerpAlpha);
      (particleMat.uniforms.uSecondaryColor.value as Color).lerp(targetSecondary, lerpAlpha);

      paperMat.uniforms.uTime.value = ctx.elapsed;
      paperMat.uniforms.uScroll.value = effectiveProgress;
      paperMat.uniforms.uReducedMotion.value = ctx.reducedMotion ? 1 : 0;
      tmpPointer.set(ctx.pointerX, ctx.pointerY);
      (paperMat.uniforms.uPointer.value as Vector2).copy(tmpPointer);

      particleMat.uniforms.uTime.value = ctx.elapsed;
      particleMat.uniforms.uScroll.value = effectiveProgress;
      particleMat.uniforms.uReducedMotion.value = ctx.reducedMotion ? 1 : 0;

      // Whisper-subtle particle field behind Estheet-inspired gallery cards
      const targetOpacity = ctx.state.activeChapter === 'contact' ? 0.16 : 0.24;
      particleMat.uniforms.uOpacity.value = MathUtils.lerp(
        particleMat.uniforms.uOpacity.value as number,
        targetOpacity,
        lerpAlpha,
      );
    },
    dispose: () => {
      touchTexture.dispose();
      paperGeo.dispose();
      paperMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    },
  };
}
