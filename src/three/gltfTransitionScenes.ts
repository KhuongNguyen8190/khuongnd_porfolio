import {
  AmbientLight,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  Vector3,
} from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  disposeObjectTree,
  easeInOutCubic,
  type PinnedStageContext,
  type PinnedStageFrame,
  type PinnedStageScene,
  range01,
  smootherstep,
} from './pinnedStage';

// Shared GLTF & DRACO Loader instance with cached models
let sharedLoader: GLTFLoader | null = null;

export function getSharedGLTFLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/gltf/');
    sharedLoader.setDRACOLoader(dracoLoader);
  }
  return sharedLoader;
}

const modelCache = new Map<string, Group>();
const inFlightLoads = new Map<string, Promise<Group>>();
const warmedImages = new Set<string>();

function markCachedResources(root: Group): void {
  root.traverse((obj) => {
    const mesh = obj as {
      geometry?: { userData?: Record<string, unknown> };
      material?: unknown;
    };
    if (mesh.geometry) {
      mesh.geometry.userData = mesh.geometry.userData ?? {};
      mesh.geometry.userData.__glbCached = true;
    }
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const mat of materials as Array<
      Record<string, unknown> & { userData?: Record<string, unknown> }
    >) {
      mat.userData = mat.userData ?? {};
      mat.userData.__glbCached = true;
      for (const value of Object.values(mat)) {
        if (value && typeof value === 'object' && 'isTexture' in value) {
          const tex = value as { userData?: Record<string, unknown> };
          tex.userData = tex.userData ?? {};
          tex.userData.__glbCached = true;
        }
      }
    }
  });
}

function fetchAndCacheGLB(url: string): Promise<Group> {
  const cached = modelCache.get(url);
  if (cached) {
    return Promise.resolve(cached);
  }
  let pending = inFlightLoads.get(url);
  if (!pending) {
    const loader = getSharedGLTFLoader();
    pending = loader
      .loadAsync(url)
      .then((gltf) => {
        markCachedResources(gltf.scene);
        modelCache.set(url, gltf.scene);
        inFlightLoads.delete(url);
        return gltf.scene;
      })
      .catch((err) => {
        inFlightLoads.delete(url);
        throw err;
      });
    inFlightLoads.set(url, pending);
  }
  return pending;
}

export async function loadGLBModel(url: string): Promise<Group> {
  const scene = await fetchAndCacheGLB(url);
  return cloneSkeleton(scene) as Group;
}

/** Preloads a GLB into the in-memory cache without cloning it yet. */
export function preloadGLBAsset(url: string): Promise<void> {
  if (modelCache.has(url)) return Promise.resolve();
  return fetchAndCacheGLB(url)
    .then(() => undefined)
    .catch(() => undefined);
}

/** Warms the browser HTTP cache for a 3D texture image at low priority. */
export function preloadImageAsset(url: string): Promise<void> {
  if (typeof window === 'undefined' || warmedImages.has(url)) {
    return Promise.resolve();
  }
  warmedImages.add(url);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = url;
  });
}

interface ChapterAssetManifest {
  glbs: readonly string[];
  images: readonly string[];
}

const CHAPTER_ASSET_MANIFESTS: readonly ChapterAssetManifest[] = [
  // 0: Hero / Prologue (bugattiHighwayScene)
  {
    glbs: [
      '/assets/chapters/highway_props.glb',
      '/assets/chapters/ferrari_sf90_clean.glb',
      '/assets/chapters/buildings_skyline.glb',
    ],
    images: [
      '/assets/chapters/ferrari_realistic_sky.jpg',
      '/assets/chapters/wet_road_albedo.jpg',
      '/assets/chapters/wet_road_normal.jpg',
      '/assets/chapters/wet_road_roughness.jpg',
    ],
  },
  // 1: Battleground (desktopZoomScene)
  {
    glbs: ['/assets/chapters/noc_workstation.glb'],
    images: [],
  },
  // 2: Skills (planeFlybyScene)
  {
    glbs: ['/assets/chapters/rocket_launch.glb'],
    images: [],
  },
  // 3: Projects / Arsenal (airlinerCruiseScene)
  {
    glbs: [
      '/assets/chapters/seasky_mountains.glb',
      '/assets/chapters/cruise_ship_hull.glb',
      '/assets/chapters/airliner.glb',
    ],
    images: [
      '/assets/chapters/seasky_sky_equirect.jpg',
      '/assets/chapters/seasky_snow_diffuse.jpg',
      '/assets/chapters/seasky_rock_normal.jpg',
    ],
  },
  // 4: Contact / Footer (SofaLoungeBackdrop)
  {
    glbs: [
      '/assets/chapters/lounge_interior.glb',
      '/assets/chapters/chess_set_opt.glb',
      '/assets/chapters/sofa_set.glb',
    ],
    images: [],
  },
];

function scheduleIdleStep(cb: () => void, delayMs = 120): void {
  if (typeof window === 'undefined') return;
  const win = window as Window & {
    requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(cb, { timeout: 1200 });
  } else {
    window.setTimeout(cb, delayMs);
  }
}

let idlePreloadRunning = false;

/**
 * Proactively preloads GLB models & textures for a specific chapter (and optionally queues the rest in idle time).
 */
export function preloadChapterAssets(chapterIndex: number): void {
  const manifest = CHAPTER_ASSET_MANIFESTS[chapterIndex];
  if (!manifest) return;
  for (const img of manifest.images) {
    void preloadImageAsset(img);
  }
  for (const glb of manifest.glbs) {
    void preloadGLBAsset(glb);
  }
}

/**
 * Preloads EVERY 3D GLB model and texture across the entire portfolio (Office HQ + all 5 chapters)
 * with bounded concurrency and real-time progress reporting.
 */
export async function preloadAll3DAssets(
  onProgress?: (loaded: number, total: number) => void,
): Promise<void> {
  const glbSet = new Set<string>(['/assets/chapters/office_hq.glb']);
  const imgSet = new Set<string>(['/assets/chapters/sunset_ocean_sky_equirect.jpg']);

  for (const manifest of CHAPTER_ASSET_MANIFESTS) {
    for (const g of manifest.glbs) glbSet.add(g);
    for (const img of manifest.images) imgSet.add(img);
  }

  const tasks: Array<() => Promise<void>> = [
    ...Array.from(glbSet).map((url) => () => preloadGLBAsset(url)),
    ...Array.from(imgSet).map((url) => () => preloadImageAsset(url)),
  ];

  const total = tasks.length;
  let loaded = 0;
  onProgress?.(0, total);

  const CONCURRENCY = 4;
  let cursor = 0;

  const worker = async () => {
    while (cursor < tasks.length) {
      const idx = cursor;
      cursor += 1;
      const task = tasks[idx];
      if (!task) continue;
      try {
        await task();
      } catch {
        // Never stall preloader on a single failed asset
      } finally {
        loaded += 1;
        onProgress?.(loaded, total);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, tasks.length) }, () => worker()));
}

/**
 * Sequentially warms all remaining chapter GLBs and textures during browser idle windows
 * so chapter transitions appear instantly with zero frame-drop or pop-in.
 */
export function startIdleAssetPreload(priorityIndex = 0): void {
  if (typeof window === 'undefined' || idlePreloadRunning) return;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return;

  idlePreloadRunning = true;
  const orderedIndices: number[] = [];
  for (let offset = 0; offset < CHAPTER_ASSET_MANIFESTS.length; offset += 1) {
    orderedIndices.push((priorityIndex + offset) % CHAPTER_ASSET_MANIFESTS.length);
  }

  const queue: Array<() => Promise<void>> = [];
  for (const idx of orderedIndices) {
    const manifest = CHAPTER_ASSET_MANIFESTS[idx];
    if (!manifest) continue;
    for (const img of manifest.images) {
      queue.push(() => preloadImageAsset(img));
    }
    for (const glb of manifest.glbs) {
      queue.push(() => preloadGLBAsset(glb));
    }
  }

  const runNext = () => {
    const task = queue.shift();
    if (!task) {
      idlePreloadRunning = false;
      return;
    }
    void task().finally(() => {
      scheduleIdleStep(runNext, 90);
    });
  };

  scheduleIdleStep(runNext, 180);
}

/* ------------------------------------------------------------------ */
/* 1. SCENE 1: LAPTOP 3D OPENING & DIVE INTO TERMINAL SCREEN           */
/* Asset: /assets/chapters/laptop_pbr.glb                             */
/* ------------------------------------------------------------------ */

function createTerminalTexture(): CanvasTexture {
  const termCanvas = document.createElement('canvas');
  termCanvas.width = 1024;
  termCanvas.height = 768;
  const ctx = termCanvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#050c18';
    ctx.fillRect(0, 0, 1024, 768);

    // Window chrome titlebar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1024, 70);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(40, 35, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(80, 35, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(120, 35, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('cluster-telemetry // 29 linux nodes operational', 170, 44);

    // High-contrast cyber ops telemetry
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('> PRODUCTION INFRASTRUCTURE', 80, 175);
    ctx.fillStyle = '#2dd4bf';
    ctx.font = '28px monospace';
    ctx.fillText('• 29 Linux HA VMs · Keepalived Failover < 2s', 80, 255);
    ctx.fillText('• Nginx WAF & Fail2ban Edge Defense Active', 80, 325);
    ctx.fillText('• Gemini AI RCA: 30m -> <10s (-95% MTTR)', 80, 395);
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('TELEMETRY: PROMETHEUS + ELK STACK -> 200 OK', 80, 485);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('STATUS: ALL NODES OPERATIONAL [99.9% SLA]', 80, 575);
  }

  const texture = new CanvasTexture(termCanvas);
  // Laptop screen mesh UV coordinate mapping adjustment
  texture.repeat.x = 1;
  texture.repeat.y = -1;
  texture.offset.y = 1;
  return texture;
}

export function createLaptopTransitionScene(_ctx: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();
  scene.background = new Color('#0B1322');

  const camera = new PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.set(0, 1.6, 3.8);

  const amb = new AmbientLight('#94A3B8', 1.8);
  scene.add(amb);

  const dir1 = new DirectionalLight('#38BDF8', 3.5);
  dir1.position.set(3, 5, 4);
  scene.add(dir1);

  const dir2 = new DirectionalLight('#2DD4BF', 2.4);
  dir2.position.set(-3, -2, 2);
  scene.add(dir2);

  const screenGlow = new PointLight('#38BDF8', 4.0, 8);
  screenGlow.position.set(0, 0.6, 0.6);
  scene.add(screenGlow);

  const laptopPivot = new Group();
  scene.add(laptopPivot);

  let isDisposed = false;
  let modelLoaded = false;

  loadGLBModel('/assets/chapters/laptop_pbr.glb')
    .then((model) => {
      if (isDisposed) return;
      const laptopRig = new Group();
      let baseMesh: Mesh | null = null;
      let screenMesh: Mesh | null = null;

      model.traverse((c) => {
        if (c.name === 'Cube001' && c instanceof Mesh) {
          baseMesh = c;
        }
        if (c.name === 'Cube001_1' && c instanceof Mesh) {
          screenMesh = c;
        }
      });

      const bMesh = baseMesh as Mesh | null;
      const sMesh = screenMesh as Mesh | null;

      if (bMesh && sMesh) {
        const termTexture = createTerminalTexture();
        bMesh.material = new MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.85,
          roughness: 0.25,
        });
        sMesh.material = new MeshStandardMaterial({
          map: termTexture,
          emissive: 0xffffff,
          emissiveMap: termTexture,
          emissiveIntensity: 0.95,
          roughness: 0.2,
          metalness: 0.1,
        });

        laptopRig.add(bMesh);
        laptopRig.add(sMesh);
        laptopRig.scale.setScalar(0.72);
        laptopRig.position.set(0.7, 0, 0);

        laptopPivot.add(laptopRig);
        modelLoaded = true;
      }
    })
    .catch((err) => {
      console.warn('Laptop model load fallback:', err);
    });

  const lookTarget = new Vector3(0, 0.25, 0);

  const update = ({ progress, elapsed }: PinnedStageFrame) => {
    const isPortrait = camera.aspect < 1;
    const p = Math.max(0, Math.min(1, progress));

    const rotProgress = easeInOutCubic(range01(p, 0.0, 0.52));
    const diveProgress = smootherstep(range01(p, 0.42, 0.98));

    if (modelLoaded) {
      // Starts in elegant angled showcase, then squares up squarely to camera as user scrolls into screen
      const targetRotY = Math.PI * 0.5 + 0.35 * (1 - rotProgress) + Math.sin(elapsed * 0.8) * 0.03;
      const targetRotX = 0.22 - rotProgress * 0.14 + Math.cos(elapsed * 0.6) * 0.02;
      laptopPivot.rotation.y = targetRotY;
      laptopPivot.rotation.x = targetRotX;
      laptopPivot.rotation.z = Math.sin(elapsed * 0.5) * 0.015;
    }

    // Camera zooms dynamically straight into screen center
    const startCamZ = isPortrait ? 4.8 : 3.8;
    const endCamZ = 0.42;
    const currentZ = startCamZ * (1 - diveProgress) + endCamZ * diveProgress;

    const startCamY = isPortrait ? 2.0 : 1.6;
    const endCamY = 0.38;
    const currentY = startCamY * (1 - diveProgress) + endCamY * diveProgress;

    const currentX = Math.sin(rotProgress * Math.PI) * 0.3 * (1 - diveProgress);

    camera.position.set(currentX, currentY, currentZ);
    lookTarget.set(0, 0.25 * (1 - diveProgress) + 0.38 * diveProgress, 0);
    camera.lookAt(lookTarget);

    screenGlow.intensity = 2.5 + diveProgress * 5.0;
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(laptopPivot);
  };

  return { scene, camera, update, dispose };
}

/* ------------------------------------------------------------------ */
/* 2. SCENE 2: HARRIER II JET SUPERSONIC FLY-BY CH2 -> CH3            */
/* Asset: /assets/chapters/harrier.glb                                */
/* ------------------------------------------------------------------ */

export function createHarrierTransitionScene(_ctx: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();
  scene.background = new Color('#060B18');

  const camera = new PerspectiveCamera(45, 1, 0.1, 150);
  camera.position.set(0, 1.2, 5.0);

  const amb = new AmbientLight('#E2E8F0', 1.0);
  scene.add(amb);

  const sun = new DirectionalLight('#38BDF8', 3.2);
  sun.position.set(5, 8, 4);
  scene.add(sun);

  const rim = new DirectionalLight('#2DD4BF', 2.0);
  rim.position.set(-5, -2, -3);
  scene.add(rim);

  const jetGroup = new Group();
  scene.add(jetGroup);

  let isDisposed = false;

  loadGLBModel('/assets/chapters/harrier.glb')
    .then((model) => {
      if (isDisposed) return;
      const bbox = new Box3().setFromObject(model);
      const size = bbox.getSize(new Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 3.6 / (maxDim || 1);
      model.scale.setScalar(scale);

      const center = bbox.getCenter(new Vector3()).multiplyScalar(scale);
      model.position.sub(center);

      model.traverse((child) => {
        if (child instanceof Mesh && child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => {
              if (m instanceof MeshStandardMaterial) {
                m.metalness = 0.8;
                m.roughness = 0.35;
              }
            });
          } else if (child.material instanceof MeshStandardMaterial) {
            child.material.metalness = 0.8;
            child.material.roughness = 0.35;
          }
        }
      });

      jetGroup.add(model);
    })
    .catch((err) => {
      console.warn('Harrier model load fallback:', err);
    });

  const lookTarget = new Vector3(0, 0, 0);

  const update = ({ progress, elapsed }: PinnedStageFrame) => {
    const p = Math.max(0, Math.min(1, progress));

    // Dynamic flight trajectory: sweeps majestically across screen with visible wings and contrail banking
    const t = smootherstep(p);

    // Jet trajectory coordinates centered in camera view during mid-scroll
    const posX = -5.0 + t * 10.0;
    const posY = 0.2 + Math.sin(t * Math.PI) * 0.8;
    const posZ = 1.0 - Math.sin(t * Math.PI) * 2.2;

    jetGroup.position.set(posX, posY, posZ);

    // Aerodynamic banking: wings spread visibly towards viewer
    jetGroup.rotation.y = -Math.PI * 0.45 + (1 - t) * 0.3;
    jetGroup.rotation.x = 0.22 - Math.sin(t * Math.PI) * 0.2;
    jetGroup.rotation.z = -0.2 + Math.sin(t * Math.PI * 2) * 0.25;

    // Camera smoothly frames jet
    camera.position.x = posX * 0.2;
    camera.position.y = 1.6 + Math.sin(elapsed * 1.5) * 0.04;
    camera.position.z = 5.2 - t * 0.5;

    lookTarget.set(posX * 0.35, posY * 0.3, posZ * 0.3);
    camera.lookAt(lookTarget);
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(jetGroup);
  };

  return { scene, camera, update, dispose };
}

/* ------------------------------------------------------------------ */
/* 3. SCENE 3: LUXURY CRUISE SHIP OCEAN HORIZON CH3 -> CH4            */
/* Asset: /assets/chapters/cruise_ship_clean.glb                      */
/* ------------------------------------------------------------------ */

export function createCruiseShipTransitionScene(_ctx: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();
  scene.background = new Color('#0B172E');

  const camera = new PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(4.2, 1.8, 5.2);

  const amb = new AmbientLight('#CBD5E1', 1.4);
  scene.add(amb);

  const sun = new DirectionalLight('#38BDF8', 3.5);
  sun.position.set(5, 7, 4);
  scene.add(sun);

  const warmHorizon = new DirectionalLight('#F59E0B', 2.0);
  warmHorizon.position.set(-4, 1.5, -3);
  scene.add(warmHorizon);

  const shipGroup = new Group();
  scene.add(shipGroup);

  let isDisposed = false;

  loadGLBModel('/assets/chapters/cruise_ship_hull.glb')
    .then((model) => {
      if (isDisposed) return;
      const bbox = new Box3().setFromObject(model);
      const size = bbox.getSize(new Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 5.2 / (maxDim || 1);
      model.scale.setScalar(scale);

      const center = bbox.getCenter(new Vector3()).multiplyScalar(scale);
      model.position.sub(center);

      model.traverse((child) => {
        if (child instanceof Mesh && child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => {
              if (m instanceof MeshStandardMaterial) {
                m.metalness = 0.4;
                m.roughness = 0.3;
              }
            });
          } else if (child.material instanceof MeshStandardMaterial) {
            child.material.metalness = 0.4;
            child.material.roughness = 0.3;
          }
        }
      });

      shipGroup.add(model);
    })
    .catch((err) => {
      console.warn('Cruise ship model load fallback:', err);
    });

  const lookTarget = new Vector3(0, 0.3, 0);

  const update = ({ progress, elapsed }: PinnedStageFrame) => {
    const p = Math.max(0, Math.min(1, progress));

    const voyage = easeInOutCubic(range01(p, 0.0, 0.75));
    const zoom = smootherstep(range01(p, 0.5, 0.98));

    // Dynamic majestic ocean cruise gliding across screen
    shipGroup.position.x = -2.8 + voyage * 4.6;
    shipGroup.position.y = -0.15 + Math.sin(elapsed * 1.2) * 0.04;
    shipGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.02;
    shipGroup.rotation.y = Math.PI * 0.08 - voyage * 0.18;

    const camX = 4.2 * (1 - voyage * 0.5);
    const camY = 1.8 * (1 - zoom * 0.3);
    const camZ = 5.2 * (1 - zoom * 0.45);

    camera.position.set(camX, camY, camZ);
    lookTarget.set(shipGroup.position.x * 0.4, 0.3, 0);
    camera.lookAt(lookTarget);
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(shipGroup);
  };

  return { scene, camera, update, dispose };
}

/* ------------------------------------------------------------------ */
/* 4. SCENE 4: 3D CHESS SET TOURNAMENT FINALE CH4 -> CH5               */
/* Asset: /assets/chapters/chess_set_opt.glb                          */
/* ------------------------------------------------------------------ */

export function createChessSetTransitionScene(_ctx: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();
  scene.background = new Color('#F6F8FA');

  const camera = new PerspectiveCamera(40, 1, 0.5, 100);
  camera.position.set(3.8, 3.2, 5.0);

  const amb = new AmbientLight('#FFFFFF', 1.4);
  scene.add(amb);

  const keyLight = new DirectionalLight('#0D9488', 2.8);
  keyLight.position.set(4, 7, 5);
  scene.add(keyLight);

  const warmSun = new DirectionalLight('#F59E0B', 1.6);
  warmSun.position.set(-4, 3, 2);
  scene.add(warmSun);

  const chessGroup = new Group();
  scene.add(chessGroup);

  let isDisposed = false;
  let knightMesh: Mesh | null = null;
  const initialKnightPos = new Vector3();

  loadGLBModel('/assets/chapters/chess_set_opt.glb')
    .then((model) => {
      if (isDisposed) return;
      const bbox = new Box3().setFromObject(model);
      const size = bbox.getSize(new Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      const scale = 3.6 / (maxDim || 1);
      model.scale.setScalar(scale);

      const center = bbox.getCenter(new Vector3()).multiplyScalar(scale);
      model.position.sub(center);

      // Enhance pieces with marble and obsidian shader reflections & prevent board square z-fighting
      model.traverse((child) => {
        if (child instanceof Mesh) {
          if (child.name === 'White_knight' && !knightMesh) {
            knightMesh = child;
            initialKnightPos.copy(child.position);
          }
          const isBoardPlane = child.name.toLowerCase().includes('plane');
          if (isBoardPlane) {
            child.position.y += 0.008;
          }
          const applyMat = (m: MeshStandardMaterial) => {
            m.metalness = 0.35;
            m.roughness = 0.22;
            if (isBoardPlane) {
              m.polygonOffset = true;
              m.polygonOffsetFactor = -1;
              m.polygonOffsetUnits = -1;
            }
          };
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                if (m instanceof MeshStandardMaterial) applyMat(m);
              });
            } else if (child.material instanceof MeshStandardMaterial) {
              applyMat(child.material);
            }
          }
        }
      });

      chessGroup.add(model);
    })
    .catch((err) => {
      console.warn('Chess set model load fallback:', err);
    });

  const lookTarget = new Vector3(0, 0.3, 0);

  const update = ({ progress, elapsed }: PinnedStageFrame) => {
    const p = Math.max(0, Math.min(1, progress));

    // Decisive Grandmaster endgame move: White Knight leaps to central square e4 (0.22 -> 0.65)
    const leapProgress = easeInOutCubic(range01(p, 0.22, 0.65));
    if (knightMesh && leapProgress > 0) {
      // Leap trajectory from initial square (x=-5.98, z=-9.78) to central e4 (x=-13.28, z=0.0)
      const targetX = -13.28;
      const targetZ = 0.0;
      const jumpArc = Math.sin(leapProgress * Math.PI) * 2.8;

      knightMesh.position.x = initialKnightPos.x + (targetX - initialKnightPos.x) * leapProgress;
      knightMesh.position.z = initialKnightPos.z + (targetZ - initialKnightPos.z) * leapProgress;
      knightMesh.position.y = initialKnightPos.y + jumpArc;
      knightMesh.rotation.y = leapProgress * Math.PI * 0.5;
    }

    // Camera orbits down to heroic angle focused on center board
    const camOrbit = easeInOutCubic(range01(p, 0.0, 0.72));
    const camZoom = smootherstep(range01(p, 0.55, 0.96));

    const cx = 3.8 * (1 - camOrbit * 0.85);
    const cy = 3.2 * (1 - camOrbit * 0.45) + 0.3 * camZoom;
    const cz = 5.0 * (1 - camZoom * 0.35);

    camera.position.set(cx, cy, cz);

    chessGroup.rotation.y = (1 - camOrbit) * 0.4 + Math.sin(elapsed * 0.5) * 0.02;

    lookTarget.set(0, 0.4 * camZoom + 0.2, 0);
    camera.lookAt(lookTarget);
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(chessGroup);
  };

  return { scene, camera, update, dispose };
}
