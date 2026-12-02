import { ChevronsDown } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Euler, Mesh, Object3D, PlaneGeometry, Quaternion } from 'three';
import { usePreferences } from '../context/PreferencesContext';
import { PROFILE } from '../data/cvData';

export interface BootPreloaderProps {
  done: boolean;
  onComplete: () => void;
  onPreloadReady?: () => void;
  onAssetsPreloaded?: () => void;
}

const DOOR_EASE = [0.76, 0, 0.24, 1] as const;
const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

const BONE_KEYS = [
  'Pelvis',
  'Spine',
  'Chest',
  'Neck',
  'Head',
  'UpperArm_L',
  'Forearm_L',
  'Hand_L',
  'UpperArm_R',
  'Forearm_R',
  'Hand_R',
  'Thigh_L',
  'Shin_L',
  'Foot_L',
  'Thigh_R',
  'Shin_R',
  'Foot_R',
] as const;

type BoneKey = (typeof BONE_KEYS)[number];

interface BoneBinding {
  node: Object3D;
  restQuat: Quaternion;
  restPosY: number;
}

interface CharacterRig {
  root: Object3D | null;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRotY: number;
  bones: Partial<Record<BoneKey, BoneBinding>>;
}

function findNode(root: Object3D, exactName: string): Object3D | null {
  let found: Object3D | null = null;
  root.traverse((obj) => {
    if (found) return;
    if (obj.name === exactName || obj.name.startsWith(`${exactName}.`)) {
      found = obj;
    }
  });
  return found;
}

function bindCharacterRig(model: Object3D, prefix: string): CharacterRig {
  const root = findNode(model, prefix);
  const bones: Partial<Record<BoneKey, BoneBinding>> = {};
  if (root) {
    for (const key of BONE_KEYS) {
      const boneNode = findNode(root, `${prefix}_${key}`);
      if (boneNode) {
        bones[key] = {
          node: boneNode,
          restQuat: boneNode.quaternion.clone(),
          restPosY: boneNode.position.y,
        };
      }
    }
  }
  return {
    root,
    baseX: root?.position.x ?? 0,
    baseY: root?.position.y ?? 0,
    baseZ: root?.position.z ?? 0,
    baseRotY: root?.rotation.y ?? 0,
    bones,
  };
}

interface PoseScratch {
  euler: Euler;
  quat: Quaternion;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function poseBone(
  rig: CharacterRig,
  key: BoneKey,
  scratch: PoseScratch,
  rx: number,
  ry = 0,
  rz = 0,
): void {
  const b = rig.bones[key];
  if (!b) return;
  scratch.euler.set(rx, ry, rz, 'XYZ');
  scratch.quat.setFromEuler(scratch.euler);
  b.node.quaternion.copy(b.restQuat).multiply(scratch.quat);
}

function setPelvisOffset(rig: CharacterRig, dy: number): void {
  const b = rig.bones.Pelvis;
  if (!b) return;
  b.node.position.y = b.restPosY + dy;
}

/**
 * Applies a biomechanically accurate full-body human walk blended with an idle work pose.
 * @param walkWeight 0 = standing/working at waypoint, 1 = full natural stride
 */
function applyHumanLocomotion(
  rig: CharacterRig,
  scratch: PoseScratch,
  stridePhase: number,
  walkWeight: number,
  idleTime: number,
  idleVariant: number,
): void {
  const w = clamp(walkWeight, 0, 1);
  const iw = 1 - w;

  const sinP = Math.sin(stridePhase);
  const cosP = Math.cos(stridePhase);

  // Pelvis vertical double-bounce + subtle counter-yaw (zero unnatural sideways tilt)
  const walkBob = (-0.012 + Math.cos(stridePhase * 2) * 0.016) * w;
  const idleBreath = Math.sin(idleTime * 1.6 + idleVariant) * 0.004 * iw;
  setPelvisOffset(rig, walkBob + idleBreath);

  poseBone(
    rig,
    'Pelvis',
    scratch,
    0.025 * w,
    sinP * 0.075 * w + Math.sin(idleTime * 0.5 + idleVariant) * 0.035 * iw,
    cosP * 0.012 * w,
  );

  // Spine & Chest axial counter-rotation + slight forward stride lean
  poseBone(
    rig,
    'Spine',
    scratch,
    0.035 * w + 0.02 * iw,
    -sinP * 0.05 * w,
    -cosP * 0.01 * w,
  );
  poseBone(
    rig,
    'Chest',
    scratch,
    0.025 * w + Math.sin(idleTime * 1.6 + idleVariant) * 0.014 * iw,
    -sinP * 0.065 * w - Math.sin(idleTime * 0.5 + idleVariant) * 0.025 * iw,
    0,
  );

  // Neck & Head natural horizon stabilization + inspection look-around when paused
  const inspectYaw = Math.sin(idleTime * 0.85 + idleVariant * 2.1) * 0.24 * iw;
  const inspectPitch = (0.06 + Math.sin(idleTime * 1.2 + idleVariant) * 0.05) * iw;
  poseBone(rig, 'Neck', scratch, inspectPitch * 0.4, inspectYaw * 0.35, 0);
  poseBone(rig, 'Head', scratch, -0.02 * w + inspectPitch * 0.6, sinP * 0.025 * w + inspectYaw * 0.65, 0);

  // Left & Right Legs: Alternating hip flexion/extension + knee bends ONLY during forward swing (cos > 0)
  const pL = stridePhase;
  const pR = stridePhase + Math.PI;
  const hipL = Math.sin(pL) * 0.54 * w;
  const hipR = Math.sin(pR) * 0.54 * w;

  // Forward swing velocity = cos(p) > 0 -> knee bends backward (-rx) to clear the floor; stance leg stays straight
  const swingL = Math.max(0, Math.cos(pL));
  const swingR = Math.max(0, Math.cos(pR));
  const kneeFlexL = (0.04 + Math.pow(swingL, 1.15) * 0.72) * w + 0.03 * iw;
  const kneeFlexR = (0.04 + Math.pow(swingR, 1.15) * 0.72) * w + 0.05 * iw;

  poseBone(rig, 'Thigh_L', scratch, hipL + 0.015 * iw, 0, 0);
  poseBone(rig, 'Shin_L', scratch, -kneeFlexL, 0, 0);
  poseBone(rig, 'Foot_L', scratch, (swingL * 0.22 - Math.max(0, -Math.sin(pL)) * 0.14) * w, 0, 0);

  poseBone(rig, 'Thigh_R', scratch, hipR - 0.015 * iw, 0, 0);
  poseBone(rig, 'Shin_R', scratch, -kneeFlexR, 0, 0);
  poseBone(rig, 'Foot_R', scratch, (swingR * 0.22 - Math.max(0, -Math.sin(pR)) * 0.14) * w, 0, 0);

  // Arms: Biomechanical opposite pendulum swing with dynamic elbow flexion, shoulder pitch & wrist lag
  const armSwingL = -sinP * 0.62 * w + 0.14 * iw;
  const armSwingR = sinP * 0.62 * w + (0.36 + Math.sin(idleTime * 1.9 + idleVariant) * 0.07) * iw;
  const elbowL = (0.22 + Math.max(0, -sinP) * 0.56) * w + 0.34 * iw;
  const elbowR = (0.22 + Math.max(0, sinP) * 0.56) * w + (0.88 + Math.sin(idleTime * 2.3 + idleVariant) * 0.10) * iw;

  poseBone(rig, 'UpperArm_L', scratch, armSwingL, -sinP * 0.12 * w, 0.10 + Math.abs(sinP) * 0.04 * w);
  poseBone(rig, 'Forearm_L', scratch, elbowL, 0.08 * w, 0);
  poseBone(rig, 'Hand_L', scratch, (0.12 + cosP * 0.14) * w + 0.12 * iw, 0, 0);

  poseBone(rig, 'UpperArm_R', scratch, armSwingR, -sinP * 0.12 * w, -0.10 - Math.abs(sinP) * 0.04 * w);
  poseBone(rig, 'Forearm_R', scratch, elbowR, -0.08 * w, 0);
  poseBone(rig, 'Hand_R', scratch, (0.12 - cosP * 0.14) * w + Math.sin(idleTime * 3.1 + idleVariant) * 0.14 * iw, 0, 0);
}

/* ------------------------------------------------------------------ */
/* Unreal Engine Style Volumetric Window God-Ray Shader                */
/* ------------------------------------------------------------------ */
const GODRAY_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const GODRAY_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vWorldPos;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    // Soft Fresnel grazing-angle fade so volumetric planes never show hard edges
    float viewFade = pow(clamp(abs(dot(vNormalW, viewDir)), 0.0, 1.0), 0.72);

    // Smooth lateral beam profile + window mullion sub-streaks
    float across = sin(vUv.x * 3.14159265);
    across = pow(max(0.0, across), 1.65);
    float streaks = 0.78 + 0.22 * sin(vUv.x * 22.0 + uTime * 0.25) * sin(vUv.x * 9.0 - uTime * 0.14);

    // Distance attenuation from window top (vUv.y = 1) down into room floor (vUv.y = 0)
    float along = pow(clamp(vUv.y, 0.0, 1.0), 1.15) * smoothstep(0.0, 0.18, vUv.y);

    float alpha = across * along * streaks * viewFade * uIntensity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

/* ------------------------------------------------------------------ */
/* Floating Golden Dust Motes Shader                                   */
/* ------------------------------------------------------------------ */
const DUST_VERT = /* glsl */ `
  uniform float uTime;
  attribute float aPhase;
  attribute float aScale;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y += mod(uTime * 0.065 + aPhase * 3.2, 3.4) - 1.2;
    p.x += sin(uTime * 0.35 + aPhase * 6.28) * 0.18;
    p.z += cos(uTime * 0.28 + aPhase * 4.71) * 0.18;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(aScale * (18.0 / max(1.0, -mv.z)), 1.5, 7.0);
    vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase * 12.0));
    gl_Position = projectionMatrix * mv;
  }
`;

const DUST_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float mask = smoothstep(0.5, 0.08, d);
    gl_FragColor = vec4(uColor, mask * vAlpha * 0.42);
  }
`;

export function BootPreloader({
  done,
  onComplete,
  onPreloadReady,
  onAssetsPreloaded,
}: BootPreloaderProps) {
  const { pick, t } = usePreferences();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [opening, setOpening] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [allAssetsReady, setAllAssetsReady] = useState(false);
  const [heroCarReady, setHeroCarReady] = useState(() =>
    typeof window !== 'undefined'
      ? Boolean((window as Window & { __HERO_CAR_READY__?: boolean }).__HERO_CAR_READY__)
      : false,
  );
  const [loadPercent, setLoadPercent] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const openingRef = useRef(false);
  const openingStartRef = useRef<number | null>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollAccumRef = useRef(0);
  const onPreloadReadyRef = useRef(onPreloadReady);
  const onAssetsPreloadedRef = useRef(onAssetsPreloaded);

  useEffect(() => {
    onPreloadReadyRef.current = onPreloadReady;
  }, [onPreloadReady]);

  useEffect(() => {
    onAssetsPreloadedRef.current = onAssetsPreloaded;
  }, [onAssetsPreloaded]);

  useEffect(() => {
    openingRef.current = opening;
    if (opening && openingStartRef.current === null) {
      openingStartRef.current = performance.now();
    }
  }, [opening]);

  // Listen for Hero's 3D Ferrari SF90 car mounting & GPU-compiling behind the Start screen
  useEffect(() => {
    if (done || prefersReducedMotion || heroCarReady) return undefined;
    const onHeroCarReady = () => setHeroCarReady(true);
    window.addEventListener('portfolio:hero-car-ready', onHeroCarReady, { once: true });

    // Once all GLBs are cached in memory, trigger mounting of the 5 acts behind BootPreloader
    // and set a safe fallback timer so non-#prologue deep links never wait indefinitely.
    let fallbackTimer: number | null = null;
    if (allAssetsReady) {
      onAssetsPreloadedRef.current?.();
      fallbackTimer = window.setTimeout(() => {
        setHeroCarReady(true);
      }, 3500);
    }

    return () => {
      window.removeEventListener('portfolio:hero-car-ready', onHeroCarReady);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
    };
  }, [done, prefersReducedMotion, heroCarReady, allAssetsReady]);

  // Immediately preload ALL 3D GLB models & textures across the entire site on entry
  // before unlocking Start / scroll-down navigation.
  useEffect(() => {
    if (done) return undefined;
    let cancelled = false;

    onPreloadReadyRef.current?.();

    const safetyTimeout = window.setTimeout(() => {
      if (!cancelled) {
        setLoadPercent(100);
        setAllAssetsReady(true);
        onAssetsPreloadedRef.current?.();
      }
    }, 25000);

    import('../three/gltfTransitionScenes')
      .then(({ preloadAll3DAssets }) =>
        preloadAll3DAssets((loaded, total) => {
          if (cancelled) return;
          // Reserve final 5% (95% -> 100%) for mounting & GPU-warming the Ferrari SF90 car scene
          const pct = total > 0 ? Math.min(95, Math.round((loaded / total) * 95)) : 95;
          setLoadPercent(pct);
        }),
      )
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) {
          window.clearTimeout(safetyTimeout);
          setAllAssetsReady(true);
          onAssetsPreloadedRef.current?.();
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimeout);
    };
  }, [done]);

  const canEnter =
    allAssetsReady && (prefersReducedMotion || (sceneReady && heroCarReady));
  const displayPercent = canEnter ? 100 : loadPercent;

  const triggerStart = useCallback(() => {
    if (!canEnter || openingRef.current || done) return;
    onPreloadReadyRef.current?.();
    if (prefersReducedMotion || !sceneReady) {
      onComplete();
      return;
    }
    openingRef.current = true;
    setOpening(true);
    window.setTimeout(() => {
      onComplete();
    }, 1700);
  }, [canEnter, done, onComplete, prefersReducedMotion, sceneReady]);

  // Support 100% scroll-driven entry (wheel + touch swipe) ONLY after all 3D models finish loading!
  useEffect(() => {
    if (done || !canEnter) return undefined;

    const onWheel = (e: WheelEvent) => {
      if (openingRef.current) return;
      if (e.deltaY > 0) {
        scrollAccumRef.current += e.deltaY;
        if (scrollAccumRef.current > 32) {
          triggerStart();
        }
      }
    };

    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (openingRef.current) return;
      const dy = touchStartY - (e.touches[0]?.clientY ?? touchStartY);
      if (dy > 24) {
        triggerStart();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
    };
  }, [done, canEnter, triggerStart]);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pointerRef.current.x = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointerRef.current.y = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  }, []);

  // Full-Viewport Live 3D Tech Office HQ Scene (boots immediately on page entry)
  useEffect(() => {
    if (done || prefersReducedMotion) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let disposed = false;
    let bootRafId = 0;
    let cleanupScene: (() => void) | null = null;

    const nextFrame = () =>
      new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });

    const boot3D = async () => {
      try {
        const [THREE, { RoomEnvironment }, gltfMod, stageMod] = await Promise.all([
          import('three'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
          import('../three/gltfTransitionScenes'),
          import('../three/pinnedStage'),
        ]);
        if (disposed) return;

        const {
          ACESFilmicToneMapping,
          AdditiveBlending,
          BufferAttribute,
          BufferGeometry,
          Color,
          DirectionalLight,
          DoubleSide,
          EquirectangularReflectionMapping,
          Euler: ThreeEuler,
          FogExp2,
          Group,
          HemisphereLight,
          MeshBasicMaterial,
          PCFShadowMap,
          PerspectiveCamera,
          PlaneGeometry: ThreePlaneGeometry,
          PMREMGenerator,
          PointLight,
          Points,
          Quaternion: ThreeQuaternion,
          Scene,
          ShaderMaterial,
          SphereGeometry,
          SRGBColorSpace,
          TextureLoader,
          WebGLRenderer,
        } = THREE;
        const { loadGLBModel, startIdleAssetPreload } = gltfMod;
        const { disposeObjectTree, easeInOutCubic, range01 } = stageMod;
        const scratch: PoseScratch = {
          euler: new ThreeEuler(),
          quat: new ThreeQuaternion(),
        };

        let renderer: InstanceType<typeof WebGLRenderer>;
        try {
          renderer = new WebGLRenderer({
            canvas,
            antialias: true,
            alpha: false,
            stencil: false,
            powerPreference: 'high-performance',
          });
        } catch {
          if (!disposed) setSceneReady(true);
          return;
        }

        const gl = renderer.getContext();
        const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
        const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) ?? '') : '';
        const isSoftwareRenderer = /swiftshader|llvmpipe|software|microsoft basic render/i.test(rendererStr);

        const dpr = isSoftwareRenderer ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
        renderer.setPixelRatio(dpr);
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.84;
        renderer.outputColorSpace = SRGBColorSpace;
        renderer.shadowMap.enabled = !isSoftwareRenderer;
        renderer.shadowMap.type = PCFShadowMap;

        const scene = new Scene();
        scene.background = new Color(0x182030);
        scene.fog = new FogExp2(0x1b2232, 0.009);

        await nextFrame();
        if (disposed) {
          renderer.dispose();
          return;
        }

        const pmrem = new PMREMGenerator(renderer);
        const fallbackEnv = isSoftwareRenderer ? null : pmrem.fromScene(new RoomEnvironment(), 0.04);
        if (fallbackEnv) {
          scene.environment = fallbackEnv.texture;
          scene.environmentIntensity = 0.44;
        }

        // Load panoramic golden-hour sunset sky texture for background vista only (keeps RoomEnvironment PMREM pre-cached with zero recompile hitch)
        const texLoader = new TextureLoader();
        let skyTexDisposed = false;
        texLoader.load(
          '/assets/chapters/sunset_ocean_sky_equirect.jpg',
          (tex) => {
            if (skyTexDisposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = SRGBColorSpace;
            tex.mapping = EquirectangularReflectionMapping;
            scene.background = tex;
          },
          undefined,
          () => {
            // Keep RoomEnvironment fallback cleanly
          },
        );

    const camera = new PerspectiveCamera(42, 16 / 9, 0.1, 120);
    camera.position.set(0, 2.35, 6.2);
    camera.lookAt(0, 1.42, -2.0);

    // 1. Primary Unreal-Style Golden-Hour Sun Light Casting High-Contrast Window Mullion Shadows (1024px for 144fps!)
    const sunsetKey = new DirectionalLight(0xffb866, 2.45);
    sunsetKey.position.set(-8.6, 6.6, -14.2);
    sunsetKey.target.position.set(1.6, 0.0, 0.8);
    sunsetKey.castShadow = true;
    sunsetKey.shadow.mapSize.set(1024, 1024);
    sunsetKey.shadow.camera.near = 1.5;
    sunsetKey.shadow.camera.far = 34.0;
    sunsetKey.shadow.camera.left = -12.0;
    sunsetKey.shadow.camera.right = 12.0;
    sunsetKey.shadow.camera.top = 9.0;
    sunsetKey.shadow.camera.bottom = -9.0;
    sunsetKey.shadow.bias = -0.00045;
    sunsetKey.shadow.normalBias = 0.02;
    scene.add(sunsetKey);
    scene.add(sunsetKey.target);

    // 2. Balanced UE5 Indirect Fill (low light count for silky-smooth 144fps!)
    const skyFill = new HemisphereLight(0xcbd5e1, 0x2a1d14, 0.48);
    scene.add(skyFill);

    const ceilingLinearFill = new PointLight(0xfff1dc, 3.2, 22, 1.5);
    ceilingLinearFill.position.set(0, 3.65, 0.8);
    scene.add(ceilingLinearFill);

    // Warm golden-hour rim light outside the back glass curtain wall
    const doorwaySunset = new PointLight(0xff9e3d, 3.2, 20, 1.4);
    doorwaySunset.position.set(0, 2.5, -7.8);
    scene.add(doorwaySunset);

    // Glowing distant solar disc halo outside the back-left panoramic windows
    const sunHaloGeo = new SphereGeometry(2.8, 24, 24);
    const sunHaloMat = new MeshBasicMaterial({
      color: new Color(0xffd28a),
      transparent: true,
      opacity: 0.55,
      fog: false,
    });
    const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHalo.position.set(-15.5, 8.8, -46.0);
    scene.add(sunHalo);

    // 3. Volumetric Window God-Ray Shafts Slanting Cleanly From Upper Windows (subtle UE5 atmospheric scattering)
    const godRayMat = new ShaderMaterial({
      vertexShader: GODRAY_VERT,
      fragmentShader: GODRAY_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.038 },
        uColor: { value: new Color(0xffc97d) },
      },
    });

    const godRayGroup = new Group();
    const beamConfigs = [
      { x: -6.0, y: 2.35, z: -3.4, w: 2.4, h: 6.2, rx: -0.88, ry: -0.32, rz: -0.24 },
      { x: -3.8, y: 2.35, z: -3.2, w: 2.1, h: 6.0, rx: -0.88, ry: -0.32, rz: -0.24 },
      { x: 0.4, y: 2.40, z: -3.2, w: 2.5, h: 6.0, rx: -0.90, ry: -0.28, rz: -0.20 },
      { x: 4.7, y: 2.35, z: -3.2, w: 2.2, h: 6.0, rx: -0.88, ry: -0.30, rz: -0.22 },
      { x: 7.0, y: 2.35, z: -3.4, w: 2.2, h: 6.0, rx: -0.88, ry: -0.30, rz: -0.22 },
    ];
    const beamGeos: PlaneGeometry[] = [];
    for (const cfg of beamConfigs) {
      const g = new ThreePlaneGeometry(cfg.w, cfg.h, 1, 1);
      beamGeos.push(g);
      const m = new THREE.Mesh(g, godRayMat);
      m.position.set(cfg.x, cfg.y, cfg.z);
      m.rotation.set(cfg.rx, cfg.ry, cfg.rz);
      m.renderOrder = 8;
      godRayGroup.add(m);
    }
    scene.add(godRayGroup);

    // 4. Floating Golden Dust Motes Caught in the Window Sunbeams
    const moteCount = 160;
    const motePos = new Float32Array(moteCount * 3);
    const motePhase = new Float32Array(moteCount);
    const moteScale = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i += 1) {
      motePos[i * 3] = (Math.random() - 0.5) * 14.0;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 3.2;
      motePos[i * 3 + 2] = -5.2 + Math.random() * 8.5;
      motePhase[i] = Math.random();
      moteScale[i] = 1.2 + Math.random() * 2.4;
    }
    const dustGeo = new BufferGeometry();
    dustGeo.setAttribute('position', new BufferAttribute(motePos, 3));
    dustGeo.setAttribute('aPhase', new BufferAttribute(motePhase, 1));
    dustGeo.setAttribute('aScale', new BufferAttribute(moteScale, 1));
    const dustMat = new ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new Color(0xffe4b5) },
      },
    });
    const dustPoints = new Points(dustGeo, dustMat);
    dustPoints.renderOrder = 9;
    scene.add(dustPoints);

    const officeRoot = new Group();
    scene.add(officeRoot);

    let directorRig: CharacterRig = { root: null, baseX: 0, baseY: 0, baseZ: 1.65, baseRotY: 0, bones: {} };
    let walker1Rig: CharacterRig = { root: null, baseX: -2.65, baseY: 0, baseZ: -0.65, baseRotY: 0, bones: {} };
    let walker2Rig: CharacterRig = { root: null, baseX: 2.85, baseY: 0, baseZ: -1.85, baseRotY: 0, bones: {} };
    let chatter1Rig: CharacterRig = { root: null, baseX: -4.35, baseY: 0, baseZ: -3.35, baseRotY: 0, bones: {} };
    let chatter2Rig: CharacterRig = { root: null, baseX: -3.25, baseY: 0, baseZ: -3.25, baseRotY: 0, bones: {} };
    let coder1Rig: CharacterRig = { root: null, baseX: -4.36, baseY: 0, baseZ: 0.11, baseRotY: 0, bones: {} };
    let coder2Rig: CharacterRig = { root: null, baseX: 4.85, baseY: 0, baseZ: -1.05, baseRotY: 0, bones: {} };

    let exitDoorL: Object3D | null = null;
    let exitDoorR: Object3D | null = null;
    let doorLX = 0;
    let doorRX = 0;

    const resize = () => {
      if (disposed) return;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    resize();
    window.addEventListener('resize', resize);

    loadGLBModel('/assets/chapters/office_hq.glb')
      .then((model) => {
        if (disposed) {
          disposeObjectTree(model);
          return;
        }

        // Enable real-time shadows on all opaque geometry & prevent SkinnedMesh frustum-cull popping
        model.traverse((obj) => {
          const mesh = obj as Mesh;
          if (!mesh.isMesh) return;
          mesh.frustumCulled = false;
          const isWindowGlass =
            mesh.name.includes('Window_Glass') ||
            mesh.name.includes('Exit_Door') ||
            mesh.name.includes('Neon_Sign') ||
            mesh.name.includes('Exterior');
          mesh.castShadow = !isWindowGlass;
          mesh.receiveShadow = !mesh.name.includes('Window_Glass') && !mesh.name.includes('Neon_Sign');
        });

        officeRoot.add(model);

        directorRig = bindCharacterRig(model, 'Director_Group');
        walker1Rig = bindCharacterRig(model, 'Walker_1');
        walker2Rig = bindCharacterRig(model, 'Walker_2');
        chatter1Rig = bindCharacterRig(model, 'Chatter_1');
        chatter2Rig = bindCharacterRig(model, 'Chatter_2');
        coder1Rig = bindCharacterRig(model, 'Coder_1');
        coder2Rig = bindCharacterRig(model, 'Coder_2');

        exitDoorL = findNode(model, 'Exit_Door_L');
        exitDoorR = findNode(model, 'Exit_Door_R');
        if (exitDoorL) doorLX = exitDoorL.position.x;
        if (exitDoorR) doorRX = exitDoorR.position.x;

        // Pre-compile WebGL shaders once on load & reveal canvas only after first complete posed frame
        renderer.compile(scene, camera);
        window.requestAnimationFrame(() => {
          if (!disposed) {
            setSceneReady(true);
            onPreloadReadyRef.current?.();
            startIdleAssetPreload(0);
          }
        });
      })
      .catch(() => {
        // Keep lightweight architectural facade visible if GLB fails
        if (!disposed) {
          setSceneReady(true);
          onPreloadReadyRef.current?.();
          startIdleAssetPreload(0);
        }
      });

    let rafId = 0;
    let smoothPtrX = 0;
    let smoothPtrY = 0;
    const startMs = performance.now();
    let prevMs = startMs;

    // Autonomous office waypoint agents (collision-free aisles in Three.js coordinates: X right, Z toward camera)
    interface Waypoint {
      x: number;
      z: number;
      lookYaw: number;
    }
    interface OfficeWalkerAgent {
      x: number;
      z: number;
      yaw: number;
      targetIdx: number;
      state: 'walking' | 'pausing';
      pauseLeft: number;
      stridePhase: number;
      walkBlend: number;
      speed: number;
      variant: number;
      waypoints: Waypoint[];
    }

    const createWalkerAgent = (
      startX: number,
      startZ: number,
      speed: number,
      variant: number,
      waypoints: Waypoint[],
    ): OfficeWalkerAgent => ({
      x: startX,
      z: startZ,
      yaw: 0,
      targetIdx: Math.floor(Math.random() * waypoints.length),
      state: 'walking',
      pauseLeft: 0,
      stridePhase: Math.random() * Math.PI * 2,
      walkBlend: 1,
      speed,
      variant,
      waypoints,
    });

    // Left aisle (X = -2.0..-2.8, clear of left desks at X = -4.15 and sprint board at Z = -4.1)
    const walker1Agent = createWalkerAgent(-2.55, -0.65, 0.86, 0.7, [
      { x: -2.45, z: -2.45, lookYaw: -2.4 }, // Inspecting sprint board from aisle
      { x: -2.55, z: -0.55, lookYaw: -1.6 }, // Checking in with Coder_1 at left desk
      { x: -2.20, z: 1.35, lookYaw: 0.4 },   // Front-left studio walkway
      { x: -2.65, z: -1.65, lookYaw: -1.8 }, // Checking mid-left dual-monitor station
      { x: -2.25, z: -3.85, lookYaw: 2.9 },  // Looking out left panoramic window bay
    ]);

    // Right aisle (X = +2.2..+3.5, clear of NOC desk at X = +4.65, server bay at X = +5.8, lounge at X = +4.65)
    const walker2Agent = createWalkerAgent(2.85, -1.85, 0.82, 2.3, [
      { x: 3.35, z: -3.45, lookYaw: 2.1 },   // Inspecting 42U HA server rack telemetry LEDs
      { x: 2.65, z: -1.35, lookYaw: 1.5 },   // Checking in with Coder_2 at right NOC desk
      { x: 2.85, z: 0.85, lookYaw: 1.7 },    // Beside executive lounge coffee table
      { x: 2.35, z: -4.25, lookYaw: 3.0 },   // Looking out right panoramic window bay
      { x: 2.45, z: -0.25, lookYaw: -0.6 },  // Center-right aisle overview
    ]);

    const stepWalkerRig = (agent: OfficeWalkerAgent, dt: number, elapsed: number, rig: CharacterRig) => {
      if (!rig.root) return;
      const wp = agent.waypoints[agent.targetIdx];
      if (!wp) return;

      if (agent.state === 'pausing') {
        agent.pauseLeft -= dt;
        agent.walkBlend = lerp(agent.walkBlend, 0, Math.min(1, dt * 6.5));

        let diff = wp.lookYaw - agent.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        agent.yaw += diff * Math.min(1, dt * 4.2);

        rig.root.position.set(agent.x, rig.baseY, agent.z);
        rig.root.rotation.y = agent.yaw;
        applyHumanLocomotion(rig, scratch, agent.stridePhase, agent.walkBlend, elapsed, agent.variant);

        if (agent.pauseLeft <= 0) {
          let nextIdx = Math.floor(Math.random() * agent.waypoints.length);
          if (nextIdx === agent.targetIdx) {
            nextIdx = (nextIdx + 1 + Math.floor(Math.random() * (agent.waypoints.length - 1))) % agent.waypoints.length;
          }
          agent.targetIdx = nextIdx;
          agent.state = 'walking';
        }
        return;
      }

      const dx = wp.x - agent.x;
      const dz = wp.z - agent.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.14) {
        agent.state = 'pausing';
        agent.pauseLeft = 1.8 + Math.random() * 2.8;
        return;
      }

      agent.walkBlend = lerp(agent.walkBlend, 1, Math.min(1, dt * 6.0));
      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - agent.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      agent.yaw += diff * Math.min(1, dt * 5.8);

      const step = Math.min(dist, agent.speed * dt);
      agent.x += (dx / dist) * step;
      agent.z += (dz / dist) * step;
      agent.stridePhase += dt * agent.speed * 4.5;

      rig.root.position.set(agent.x, rig.baseY, agent.z);
      rig.root.rotation.y = agent.yaw;
      applyHumanLocomotion(rig, scratch, agent.stridePhase, agent.walkBlend, elapsed, agent.variant);
    };

    const poseSeatedEngineer = (rig: CharacterRig, elapsed: number, seed: number) => {
      if (!rig.root) return;
      // Lower pelvis onto ergonomic chair seat (0.46m vs standing 0.90m -> -0.42m offset)
      setPelvisOffset(rig, -0.42);
      const burst = Math.max(0, Math.sin(elapsed * 0.85 + seed + Math.sin(elapsed * 0.35 + seed) * 1.8));
      const scanYaw = Math.sin(elapsed * 0.62 + seed * 1.7) * 0.22;

      poseBone(rig, 'Pelvis', scratch, -0.06, 0, 0);
      poseBone(rig, 'Spine', scratch, 0.11, scanYaw * 0.18, 0);
      poseBone(rig, 'Chest', scratch, 0.08 + Math.sin(elapsed * 1.8 + seed) * 0.012, scanYaw * 0.25, 0);
      poseBone(rig, 'Neck', scratch, 0.04, scanYaw * 0.35, 0);
      poseBone(rig, 'Head', scratch, -0.05 + Math.sin(elapsed * 2.4 + seed) * 0.025 * burst, scanYaw * 0.55, 0);

      // Seated 90-degree hips & knees with feet planted cleanly on the floor
      poseBone(rig, 'Thigh_L', scratch, 1.48, 0.06, 0);
      poseBone(rig, 'Shin_L', scratch, -1.48, 0, 0);
      poseBone(rig, 'Foot_L', scratch, 0.02, 0, 0);

      poseBone(rig, 'Thigh_R', scratch, 1.48, -0.06, 0);
      poseBone(rig, 'Shin_R', scratch, -1.48, 0, 0);
      poseBone(rig, 'Foot_R', scratch, 0.02, 0, 0);

      // Forearms raised cleanly above desk (Z=0.74m) resting on keyboard & mouse
      const keyL = Math.sin(elapsed * 13.5 + seed) * 0.055 * burst;
      const keyR = Math.cos(elapsed * 14.8 + seed) * 0.055 * burst;
      poseBone(rig, 'UpperArm_L', scratch, 0.62, -0.08, 0.08);
      poseBone(rig, 'Forearm_L', scratch, 1.34 + keyL * 0.4, 0.14, 0);
      poseBone(rig, 'Hand_L', scratch, -0.18 + keyL, 0, 0);

      poseBone(rig, 'UpperArm_R', scratch, 0.62, 0.08, -0.08);
      poseBone(rig, 'Forearm_R', scratch, 1.34 + keyR * 0.4, -0.14, 0);
      poseBone(rig, 'Hand_R', scratch, -0.18 + keyR, 0, 0);
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - prevMs) * 0.001, 0.05);
      prevMs = now;
      const elapsed = (now - startMs) * 0.001;

      smoothPtrX += (pointerRef.current.x - smoothPtrX) * 0.06;
      smoothPtrY += (pointerRef.current.y - smoothPtrY) * 0.06;

      godRayMat.uniforms.uTime.value = elapsed;
      dustMat.uniforms.uTime.value = elapsed;

      // 1. Autonomous natural roaming engineers with full 17-bone gait
      stepWalkerRig(walker1Agent, dt, elapsed, walker1Rig);
      stepWalkerRig(walker2Agent, dt, elapsed, walker2Rig);

      // 2. Seated engineers with realistic seated hip/knee/elbow/typing mechanics
      poseSeatedEngineer(coder1Rig, elapsed, 0.4);
      poseSeatedEngineer(coder2Rig, elapsed, 2.7);

      // 3. Sprint-board collaborators: organic speaker/listener gesture exchange
      const talkTurn = 0.5 + 0.5 * Math.sin(elapsed * 0.48 + Math.sin(elapsed * 0.21) * 1.5);
      const listenTurn = 1 - talkTurn;

      if (chatter1Rig.root) {
        setPelvisOffset(chatter1Rig, Math.sin(elapsed * 1.5) * 0.004);
        poseBone(chatter1Rig, 'Pelvis', scratch, 0, Math.sin(elapsed * 0.4) * 0.05, 0.025);
        poseBone(chatter1Rig, 'Spine', scratch, 0.02, talkTurn * 0.06, 0);
        poseBone(chatter1Rig, 'Chest', scratch, 0.02, talkTurn * 0.08, 0);
        poseBone(
          chatter1Rig,
          'Head',
          scratch,
          Math.sin(elapsed * 2.6) * 0.07 * talkTurn + 0.03 * listenTurn,
          -0.18 + Math.sin(elapsed * 0.7) * 0.16,
          0,
        );
        poseBone(chatter1Rig, 'Thigh_L', scratch, 0.03, 0, 0);
        poseBone(chatter1Rig, 'Shin_L', scratch, -0.06, 0, 0);
        poseBone(chatter1Rig, 'Thigh_R', scratch, -0.02, 0, 0);
        poseBone(chatter1Rig, 'Shin_R', scratch, -0.03, 0, 0);
        poseBone(chatter1Rig, 'UpperArm_L', scratch, 0.22, 0, 0.05);
        poseBone(chatter1Rig, 'Forearm_L', scratch, 0.78, 0.15, 0);
        poseBone(
          chatter1Rig,
          'UpperArm_R',
          scratch,
          0.25 + talkTurn * (0.38 + Math.sin(elapsed * 2.4) * 0.14),
          0,
          -0.08,
        );
        poseBone(
          chatter1Rig,
          'Forearm_R',
          scratch,
          0.55 + talkTurn * (0.62 + Math.cos(elapsed * 2.9) * 0.18),
          0,
          0,
        );
        poseBone(chatter1Rig, 'Hand_R', scratch, Math.sin(elapsed * 3.4) * 0.18 * talkTurn, 0, 0);
      }

      if (chatter2Rig.root) {
        setPelvisOffset(chatter2Rig, Math.sin(elapsed * 1.4 + 1.1) * 0.004);
        poseBone(chatter2Rig, 'Pelvis', scratch, 0, -Math.sin(elapsed * 0.37) * 0.05, -0.025);
        poseBone(chatter2Rig, 'Spine', scratch, 0.02, -listenTurn * 0.06, 0);
        poseBone(chatter2Rig, 'Chest', scratch, 0.02, -listenTurn * 0.08, 0);
        poseBone(
          chatter2Rig,
          'Head',
          scratch,
          Math.sin(elapsed * 2.3 + 0.9) * 0.07 * listenTurn + Math.sin(elapsed * 3.1) * 0.04 * talkTurn,
          0.16 + Math.cos(elapsed * 0.65) * 0.15,
          0,
        );
        poseBone(chatter2Rig, 'Thigh_L', scratch, -0.02, 0, 0);
        poseBone(chatter2Rig, 'Shin_L', scratch, -0.04, 0, 0);
        poseBone(chatter2Rig, 'Thigh_R', scratch, 0.03, 0, 0);
        poseBone(chatter2Rig, 'Shin_R', scratch, -0.07, 0, 0);
        poseBone(
          chatter2Rig,
          'UpperArm_L',
          scratch,
          0.22 + listenTurn * (0.36 + Math.cos(elapsed * 2.2) * 0.14),
          0,
          0.08,
        );
        poseBone(
          chatter2Rig,
          'Forearm_L',
          scratch,
          0.52 + listenTurn * (0.58 + Math.sin(elapsed * 2.7) * 0.18),
          0,
          0,
        );
        poseBone(chatter2Rig, 'UpperArm_R', scratch, 0.18, 0, -0.05);
        poseBone(chatter2Rig, 'Forearm_R', scratch, 0.68, -0.14, 0);
      }

      // 4. Lead Engineer (Director_Group): Executive contrapposto idle -> Full-skeleton exit walk into golden sunset
      if (openingRef.current && openingStartRef.current !== null) {
        const openSec = (now - openingStartRef.current) * 0.001;
        const turnT = easeInOutCubic(range01(openSec, 0.0, 0.36));
        const walkT = easeInOutCubic(range01(openSec, 0.08, 1.52));
        const walkWeight = Math.min(1, openSec * 4.2);
        const stridePhase = openSec * 9.2;

        if (directorRig.root) {
          directorRig.root.rotation.y = lerp(directorRig.baseRotY, Math.PI, turnT);
          directorRig.root.position.x = directorRig.baseX;
          directorRig.root.position.z = lerp(directorRig.baseZ, -6.9, walkT);
          directorRig.root.position.y = directorRig.baseY;
        }
        applyHumanLocomotion(directorRig, scratch, stridePhase, walkWeight, elapsed, 0.0);

        const doorT = easeInOutCubic(range01(openSec, 0.32, 1.12));
        if (exitDoorL) exitDoorL.position.x = doorLX - doorT * 1.55;
        if (exitDoorR) exitDoorR.position.x = doorRX + doorT * 1.55;
        doorwaySunset.intensity = 3.2 + doorT * 14;
        godRayMat.uniforms.uIntensity.value = 0.038 + doorT * 0.075;

        const camT = easeInOutCubic(range01(openSec, 0.38, 1.65));
        const camX = lerp(smoothPtrX * 0.38, 0, camT);
        const camY = lerp(2.35 - smoothPtrY * 0.16, 1.82, camT);
        const camZ = lerp(6.2, -4.4, camT);
        camera.position.set(camX, camY, camZ);
        camera.lookAt(0, lerp(1.42, 1.52, camT), lerp(-2.0, -9.5, camT));
      } else {
        if (directorRig.root) {
          directorRig.root.position.set(directorRig.baseX, directorRig.baseY, directorRig.baseZ);
          directorRig.root.rotation.y =
            directorRig.baseRotY + Math.sin(elapsed * 0.34) * 0.06 + smoothPtrX * 0.08;
        }
        setPelvisOffset(directorRig, Math.sin(elapsed * 1.5) * 0.005);
        poseBone(directorRig, 'Pelvis', scratch, 0, Math.sin(elapsed * 0.42) * 0.035, 0.02);
        poseBone(directorRig, 'Spine', scratch, 0.015, -Math.sin(elapsed * 0.42) * 0.02, -0.015);
        poseBone(
          directorRig,
          'Chest',
          scratch,
          0.01 + Math.sin(elapsed * 1.5) * 0.012,
          smoothPtrX * 0.05,
          0,
        );
        poseBone(directorRig, 'Neck', scratch, smoothPtrY * 0.04, smoothPtrX * 0.08, 0);
        poseBone(
          directorRig,
          'Head',
          scratch,
          Math.sin(elapsed * 0.75) * 0.035 + smoothPtrY * 0.07,
          Math.sin(elapsed * 0.48 + Math.sin(elapsed * 0.21)) * 0.16 + smoothPtrX * 0.14,
          0,
        );
        poseBone(directorRig, 'Thigh_L', scratch, 0.02, 0.02, 0);
        poseBone(directorRig, 'Shin_L', scratch, -0.05, 0, 0);
        poseBone(directorRig, 'Thigh_R', scratch, -0.02, -0.02, 0);
        poseBone(directorRig, 'Shin_R', scratch, -0.03, 0, 0);
        poseBone(directorRig, 'UpperArm_L', scratch, 0.08 + Math.sin(elapsed * 0.9) * 0.03, 0, 0.05);
        poseBone(directorRig, 'Forearm_L', scratch, 0.26 + Math.sin(elapsed * 1.1) * 0.04, 0.08, 0);
        poseBone(directorRig, 'Hand_L', scratch, 0.06, 0, 0);
        poseBone(directorRig, 'UpperArm_R', scratch, 0.12 + Math.cos(elapsed * 0.85) * 0.03, 0, -0.05);
        poseBone(directorRig, 'Forearm_R', scratch, 0.34 + Math.cos(elapsed * 1.05) * 0.04, -0.08, 0);
        poseBone(directorRig, 'Hand_R', scratch, 0.08, 0, 0);

        camera.position.set(smoothPtrX * 0.38, 2.35 - smoothPtrY * 0.16, 6.2);
        camera.lookAt(0, 1.42, -2.0);
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!disposed && rafId === 0) {
        prevMs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    }

    cleanupScene = () => {
      skyTexDisposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      disposeObjectTree(officeRoot);
      for (const g of beamGeos) g.dispose();
      godRayMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      sunHaloGeo.dispose();
      sunHaloMat.dispose();
      if (scene.background && typeof (scene.background as { dispose?: () => void }).dispose === 'function') {
        (scene.background as { dispose: () => void }).dispose();
      }
      fallbackEnv?.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
      } catch {
        // Keep lightweight architectural facade visible if 3D init fails
        if (!disposed) {
          setSceneReady(true);
          onPreloadReadyRef.current?.();
        }
      }
    };

    // Yield one animation frame so interaction stays responsive before Three.js boots
    bootRafId = window.requestAnimationFrame(() => {
      if (!disposed) {
        void boot3D();
      }
    });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(bootRafId);
      cleanupScene?.();
    };
  }, [done, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {!done ? (
        <motion.div
          key="start-gate"
          role="dialog"
          aria-modal="true"
          aria-label={t.preloader.dialogAriaLabel}
          data-testid="boot-preloader"
          onPointerMove={handlePointerMove}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: EDITORIAL_EASE }}
          className={`no-print fixed inset-0 z-50 flex flex-col items-center justify-end overflow-hidden bg-[#111113] px-4 pb-7 text-center text-[#F7F6F2] sm:px-6 sm:pb-9 ${opening ? 'pointer-events-none' : ''
            }`}
        >
          {/* Instant Architectural Studio Facade (zero-cost CSS backdrop before 3D HQ fades in) */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0"
            style={{
              background:
                'radial-gradient(75% 60% at 50% 34%, rgba(245, 168, 92, 0.20) 0%, rgba(15, 118, 110, 0.12) 42%, rgba(17, 17, 19, 0.98) 84%), linear-gradient(180deg, #161b26 0%, #111113 100%)',
            }}
          />

          {/* Full-Viewport Live 3D Tech Office HQ Canvas (stays hidden until GLB is loaded & posed so no empty sky flashes!) */}
          {!prefersReducedMotion && (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`pointer-events-none fixed inset-0 z-0 block h-full w-full transition-opacity duration-300 ease-out ${
                sceneReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Golden-Hour Sunset Doorway Flood Veil as Director Exits (soft warm glow — never bright white flash) */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={opening ? { opacity: [0, 0.38, 0.1] } : { opacity: 0 }}
            transition={{ duration: 0.65, delay: 0.95, ease: DOOR_EASE }}
            className="pointer-events-none fixed inset-0 z-10"
            style={{
              background:
                'radial-gradient(68% 68% at 50% 42%, rgba(245, 168, 92, 0.52) 0%, rgba(217, 119, 6, 0.28) 52%, rgba(17, 17, 19, 0.65) 100%)',
            }}
          />

          {/* Top Editorial Metadata Strip (shifted left of top-right language pill) */}
          <motion.div
            aria-hidden="true"
            animate={opening ? { opacity: 0, y: -10 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
            className="pointer-events-none fixed top-4 right-28 left-4 z-20 mx-auto flex max-w-6xl items-center justify-between gap-3 sm:left-6"
          >
            <div className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-[#111113]/75 px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#F7F6F2]/90 backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-[var(--color-accent)]" />
              <span>{t.preloader.pillLeft}</span>
            </div>

            <div className="hidden items-center gap-2 rounded-md border border-white/15 bg-[#111113]/75 px-3 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#F7F6F2]/85 backdrop-blur-md sm:inline-flex">
              <span>{t.preloader.pillRight}</span>
            </div>
          </motion.div>

          {/* Compact Lower-Third Editorial Entry Panel (initial={false} for instant frame-1 LCP & CLS=0) */}
          <motion.div
            initial={false}
            animate={opening ? { opacity: 0, y: 16 } : { opacity: 1, y: 0 }}
            transition={{ duration: opening ? 0.24 : 0.3, ease: EDITORIAL_EASE }}
            className="relative z-20 flex w-full max-w-md flex-col items-center rounded-xl border border-white/16 bg-[#0E1117]/78 px-6 py-4 shadow-[0_24px_56px_-18px_rgba(0,0,0,0.78)] backdrop-blur-md will-change-[transform,opacity]"
          >
            <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#5EEAD4]">
              {t.preloader.eyebrow}
            </span>

            <h1 className="font-display mt-1.5 text-balance text-2xl font-extrabold tracking-[-0.03em] text-[#F7F6F2] sm:text-3xl">
              {pick(PROFILE.name)}
            </h1>

            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-[#F7F6F2]/75">
              {t.preloader.roleSubtitle}
            </p>

            <div className="mt-3.5 flex w-full max-w-[240px] flex-col items-center gap-2">
              <button
                type="button"
                disabled={!canEnter}
                aria-busy={!canEnter}
                onClick={triggerStart}
                className={`group inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full border px-5 py-2 font-mono text-xs font-semibold tracking-wider backdrop-blur-sm transition-[background-color,border-color,color,opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  canEnter
                    ? 'cursor-pointer border-white/25 bg-white/10 text-[#F7F6F2] hover:border-[#5EEAD4] hover:bg-[#0F766E]/60'
                    : 'cursor-wait border-white/15 bg-white/5 text-[#F7F6F2]/75'
                }`}
              >
                {canEnter ? (
                  <>
                    <span>{t.preloader.startButton}</span>
                    <ChevronsDown
                      className="size-4 animate-bounce text-[#5EEAD4]"
                      aria-hidden="true"
                    />
                  </>
                ) : (
                  <>
                    <span className="tabular-nums">
                      {t.preloader.preparingButton} {displayPercent}%
                    </span>
                    <span
                      aria-hidden="true"
                      className="size-3.5 animate-spin rounded-full border-2 border-[#5EEAD4]/30 border-t-[#5EEAD4]"
                    />
                  </>
                )}
              </button>

              {!canEnter && (
                <div
                  aria-hidden="true"
                  className="h-0.5 w-full overflow-hidden rounded-full bg-white/15"
                >
                  <div
                    className="h-full origin-left bg-[#2DD4BF] transition-transform duration-200 ease-out"
                    style={{ transform: `scaleX(${Math.max(0.06, displayPercent / 100)})` }}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default BootPreloader;
