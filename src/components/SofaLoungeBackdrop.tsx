import { useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  FogExp2,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadGLBModel } from '../three/gltfTransitionScenes';
import {
  compileStageOnSharedRenderer,
  disposeObjectTree,
  easeInOutCubic,
  getSharedStageDpr,
  getSharedWebGLRenderer,
  isSlideHostActive,
  range01,
  renderSharedStageFrame,
  smootherstep,
  subscribeSharedContextRestore,
} from '../three/pinnedStage';

/* ------------------------------------------------------------------ */
/* Procedural Architectural Textures (Warm Oak Floor, Woven Rug, Wall) */
/* ------------------------------------------------------------------ */

function createOakFloorTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D9C2A3';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal warm Scandinavian oak planks
  const plankH = 64;
  for (let row = 0; row < 8; row += 1) {
    const y = row * plankH;
    const toneShift = ((row * 37) % 14) - 7;
    const r = 216 + toneShift;
    const g = 191 + toneShift;
    const b = 158 + toneShift;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, 512, plankH - 1.5);

    // Subtle wood grain fibers
    ctx.strokeStyle = 'rgba(138, 102, 66, 0.11)';
    ctx.lineWidth = 1;
    for (let s = 0; s < 10; s += 1) {
      ctx.beginPath();
      const sy = y + 4 + ((s * 19 + row * 7) % (plankH - 8));
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(170, sy + 2.5, 340, sy - 2.5, 512, sy);
      ctx.stroke();
    }

    // Plank seams
    ctx.fillStyle = 'rgba(110, 82, 54, 0.22)';
    ctx.fillRect(0, y + plankH - 1.5, 512, 1.5);
    const staggerX = ((row * 193) % 360) + 60;
    ctx.fillRect(staggerX, y, 1.5, plankH);
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.anisotropy = 4;
  return tex;
}

function createWovenRugTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm bouclé / oat beige rug base
  ctx.fillStyle = '#EAE2D6';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle minimalist geometric weave lines
  ctx.strokeStyle = 'rgba(148, 128, 106, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 512; i += 8) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120, 102, 82, 0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, 440, 440);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createFramedArtTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F7F3EB';
  ctx.fillRect(0, 0, 512, 384);

  // Warm Japandi minimalist geometric composition (terracotta arch + sage circle + charcoal lines)
  ctx.fillStyle = '#C98A63';
  ctx.beginPath();
  ctx.arc(210, 220, 96, Math.PI, 0);
  ctx.lineTo(306, 320);
  ctx.lineTo(114, 320);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2A6F68';
  ctx.beginPath();
  ctx.arc(330, 145, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 192, 130, -0.4, 1.8);
  ctx.stroke();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function createSunbeamTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, 'rgba(255, 244, 214, 0.34)');
  g.addColorStop(0.55, 'rgba(255, 244, 214, 0.12)');
  g.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Live Interactive 3D Sofa Lounge Architectural Backdrop              */
/* ------------------------------------------------------------------ */

export interface SofaLoungeAnchor {
  chessXPct: number;
  chessYPct: number;
  pullBackT: number;
}

export interface SofaLoungeBackdropProps {
  onAnchor?: (anchor: SofaLoungeAnchor) => void;
}

export function SofaLoungeBackdrop({ onAnchor }: SofaLoungeBackdropProps = {}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const onAnchorRef = useRef(onAnchor);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
    onAnchorRef.current = onAnchor;
  }, [onAnchor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    const ctx2d = canvas.getContext('2d', { alpha: false });
    const renderer = getSharedWebGLRenderer();
    if (!ctx2d || !renderer) return undefined;

    const isMobile = window.innerWidth < 768;
    const stageToneMapping = ACESFilmicToneMapping;
    const stageToneMappingExposure = 0.86;
    const stageShadowsEnabled = !isMobile;

    const scene = new Scene();
    scene.background = new Color('#E5DDD0');
    scene.fog = new FogExp2('#E5DDD0', 0.022);

    const pmrem = new PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.4;
    pmrem.dispose();

    const camera = new PerspectiveCamera(37, 1, 0.1, 60);
    camera.position.set(0.95, 2.05, 5.45);

    /* ---------- Balanced Architectural Daylight & Cozy Lounge Lighting ---------- */
    const hemi = new HemisphereLight('#FFF4E0', '#7E6750', 0.58);
    scene.add(hemi);

    // Warm golden afternoon sun pouring diagonally from left window
    const windowSun = new DirectionalLight('#FFE6BE', 1.42);
    windowSun.position.set(-7.5, 6.2, 4.8);
    if (!isMobile) {
      windowSun.castShadow = true;
      windowSun.shadow.mapSize.set(1024, 1024);
      windowSun.shadow.camera.near = 1;
      windowSun.shadow.camera.far = 22;
      windowSun.shadow.camera.left = -6;
      windowSun.shadow.camera.right = 6;
      windowSun.shadow.camera.top = 6;
      windowSun.shadow.camera.bottom = -6;
      windowSun.shadow.bias = -0.0005;
    }
    scene.add(windowSun);

    // Subtle cool daylight rim fill for crisp 3D cushion crease definition
    const skyFill = new DirectionalLight('#C7DDF5', 0.48);
    skyFill.position.set(6, 4.5, 5);
    scene.add(skyFill);

    // Warm brass floor lamp cozy amber glow
    const lampLight = new PointLight('#FFBE78', 2.1, 7.5);
    lampLight.position.set(2.55, 1.95, -1.25);
    scene.add(lampLight);

    /* ---------- Architectural Living Room Shell ---------- */
    const roomGroup = new Group();
    // Position room cleanly so the full 3-piece Sofa Set & coffee table shine in the open showcase zone
    roomGroup.position.set(0.25, 0.18, 0);
    scene.add(roomGroup);

    const oakTex = createOakFloorTexture();
    const floor = new Mesh(
      new PlaneGeometry(26, 20),
      new MeshStandardMaterial({
        map: oakTex,
        color: '#C9AE8B',
        roughness: 0.62,
        metalness: 0.04,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Rich warm stone-linen plaster back wall (gives crisp architectural contrast to the sofa!)
    const plasterMat = new MeshStandardMaterial({ color: '#DDD4C6', roughness: 0.94, metalness: 0.01 });
    const backWall = new Mesh(new PlaneGeometry(26, 10), plasterMat);
    backWall.position.set(0, 5, -3.2);
    backWall.receiveShadow = true;
    roomGroup.add(backWall);

    // Minimalist framed gallery painting canvas seated cleanly inside the Blender walnut museum frame
    const artTex = createFramedArtTexture();
    const frameCanvas = new Mesh(
      new PlaneGeometry(1.52, 1.12),
      new MeshStandardMaterial({ map: artTex, roughness: 0.85 }),
    );
    frameCanvas.position.set(1.55, 2.35, -3.148);
    roomGroup.add(frameCanvas);

    // Soft sunlit window shaft plane sweeping from upper left
    const sunbeamTex = createSunbeamTexture();
    const sunbeam = new Mesh(
      new PlaneGeometry(7.5, 5.5),
      new MeshBasicMaterial({
        map: sunbeamTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
      }),
    );
    sunbeam.position.set(-2.6, 2.5, -1.8);
    sunbeam.rotation.y = 0.25;
    roomGroup.add(sunbeam);

    /* ---------- Woven Area Rug under the Sofa Set ---------- */
    const rugTex = createWovenRugTexture();
    const rug = new Mesh(
      new BoxGeometry(5.6, 0.024, 3.8),
      new MeshStandardMaterial({
        map: rugTex,
        roughness: 0.96,
        metalness: 0,
      }),
    );
    rug.position.set(0, 0.012, 0.35);
    rug.receiveShadow = true;
    roomGroup.add(rug);

    /* ---------- Chess Set Anchor Resting on Blender Honed Travertine Coffee Table (y = 0.428) ---------- */
    const chessHolder = new Group();
    chessHolder.position.set(-0.04, 0.428, 0.76);
    chessHolder.rotation.y = 0.22;
    roomGroup.add(chessHolder);

    /* ---------- Real 3D Lounge Interior, Sofa Set & Coffee Table Chess Set ---------- */
    const sofaHolder = new Group();
    roomGroup.add(sofaHolder);

    let isDisposed = false;
    let centerPawnMesh: Mesh | null = null;
    let chessLocalSpan = 1;
    const initialPawnPos = new Vector3();

    // Load Blender 5.3 Sculpted Japandi Architectural Lounge Interior (coffee table, Arco brass lamp, Fiddle-Leaf Fig, slat wall, museum frame, floating shelf & sheer curtains)
    const interiorPromise = loadGLBModel('/assets/chapters/lounge_interior.glb')
      .then((interior) => {
        if (isDisposed) {
          disposeObjectTree(interior);
          return;
        }
        interior.traverse((child) => {
          if (child instanceof Mesh) {
            const isCurtain = child.name.includes('Curtain');
            child.castShadow = !isMobile && !isCurtain;
            child.receiveShadow = true;
            if (isCurtain && child.material instanceof MeshStandardMaterial) {
              child.material.side = DoubleSide;
              child.material.transparent = true;
              child.material.opacity = 0.82;
            }
          }
        });
        roomGroup.add(interior);
      })
      .catch((err) => {
        console.warn('Lounge interior GLB load fallback:', err);
      });

    // Load 3D Chess Set directly onto the coffee table
    const chessPromise = loadGLBModel('/assets/chapters/chess_set_opt.glb')
      .then((chessModel) => {
        if (isDisposed) return;
        const bbox = new Box3().setFromObject(chessModel);
        const size = bbox.getSize(new Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        chessLocalSpan = maxDim;
        const scale = 0.86 / maxDim;
        chessModel.scale.setScalar(scale);

        const scaledBox = new Box3().setFromObject(chessModel);
        const center = scaledBox.getCenter(new Vector3());
        chessModel.position.set(-center.x, -scaledBox.min.y, -center.z);

        chessModel.traverse((child) => {
          if (child instanceof Mesh) {
            if (child.name === 'E' && !centerPawnMesh) {
              centerPawnMesh = child;
              initialPawnPos.copy(child.position);
            }
            child.castShadow = !isMobile;
            child.receiveShadow = true;
            const isBoardPlane = child.name.toLowerCase().includes('plane');
            if (isBoardPlane) {
              child.position.y += 0.008;
            }
            const applyMat = (m: MeshStandardMaterial) => {
              m.metalness = 0.32;
              m.roughness = 0.24;
              if (isBoardPlane) {
                m.polygonOffset = true;
                m.polygonOffsetFactor = -1;
                m.polygonOffsetUnits = -1;
              }
            };
            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                if (m instanceof MeshStandardMaterial) applyMat(m);
              });
            } else if (child.material instanceof MeshStandardMaterial) {
              applyMat(child.material);
            }
          }
        });

        chessHolder.add(chessModel);
      })
      .catch((err) => {
        console.warn('Lounge chess GLB load fallback:', err);
      });

    const sofaPromise = loadGLBModel('/assets/chapters/sofa_set.glb')
      .then((model) => {
        if (isDisposed) return;

        const bbox = new Box3().setFromObject(model);
        const size = bbox.getSize(new Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 5.1 / maxDim;
        model.scale.setScalar(scale);

        const scaledBox = new Box3().setFromObject(model);
        const center = scaledBox.getCenter(new Vector3());
        // Rest sofa legs cleanly on top of the woven rug
        model.position.set(-center.x, -scaledBox.min.y + 0.025, -center.z + 0.22);

        // Enhance tactile designer upholstery & warm pillow contrast
        model.traverse((child) => {
          if (child instanceof Mesh) {
            child.castShadow = !isMobile;
            child.receiveShadow = true;

            const polishMat = (m: MeshStandardMaterial) => {
              const name = (m.name || '').toLowerCase();
              if (name.includes('pillow brown')) {
                m.color.set('#B45D39');
                m.roughness = 0.88;
                m.metalness = 0.02;
              } else if (name.includes('pillow white')) {
                m.color.set('#F5EFE4');
                m.roughness = 0.86;
                m.metalness = 0.02;
              } else if (name.includes('metal')) {
                m.color.set('#334155');
                m.metalness = 0.84;
                m.roughness = 0.26;
              } else {
                // Warm sand-taupe designer linen upholstery so every fold & shadow pops crisply!
                m.color.set('#C6B9A6');
                m.roughness = 0.92;
                m.metalness = 0.02;
              }
            };

            if (Array.isArray(child.material)) {
              child.material.forEach((m) => {
                if (m instanceof MeshStandardMaterial) polishMat(m);
              });
            } else if (child.material instanceof MeshStandardMaterial) {
              polishMat(child.material);
            }
          }
        });

        sofaHolder.add(model);
      })
      .catch((err) => {
        console.warn('Sofa set GLB load fallback:', err);
      });

    /* ---------- Resize, Pointer Parallax & Viewport-Gated Render Loop ---------- */
    let width = 1;
    let height = 1;
    let dpr = 1;
    let visible = false;
    let stageReady = false;

    const blitCurrentScene = () => {
      renderSharedStageFrame({
        ctx2d,
        targetCanvas: canvas,
        scene,
        camera,
        width,
        height,
        dpr,
        toneMapping: stageToneMapping,
        toneMappingExposure: stageToneMappingExposure,
        shadowsEnabled: stageShadowsEnabled,
      });
    };

    const resize = () => {
      width = Math.max(1, container.clientWidth || window.innerWidth);
      height = Math.max(1, container.clientHeight || window.innerHeight);
      dpr = getSharedStageDpr(isMobile);
      const pixelW = Math.max(1, Math.floor(width * dpr));
      const pixelH = Math.max(1, Math.floor(height * dpr));
      const bufferReset = canvas.width !== pixelW || canvas.height !== pixelH;
      if (bufferReset) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (stageReady && bufferReset && !visible) {
        blitCurrentScene();
      }
    };
    resize();

    compileStageOnSharedRenderer(
      scene,
      camera,
      stageToneMapping,
      stageToneMappingExposure,
      stageShadowsEnabled,
    );

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', resize, { passive: true });

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const slideHost = container.closest<HTMLElement>('[data-slide-progress]');
    let rafId = 0;
    let startTime = 0;
    let smoothP = 0;
    let needsSnap = true;
    const chessTarget = new Vector3(-0.04, 0.52, 0.76);
    const loungeTarget = new Vector3(0.25, 0.72, 0.1);
    const lookTarget = new Vector3();
    const anchorWorld = new Vector3();

    const updateAndBlit = (now: number) => {
      if (startTime === 0) startTime = now;
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

      const rawP = slideHost ? Number.parseFloat(slideHost.dataset.slideProgress ?? '0') || 0 : 1;
      if (needsSnap || prefersReducedMotion) {
        smoothP = rawP;
        needsSnap = false;
      } else {
        smoothP += (rawP - smoothP) * 0.14;
      }

      // 1. Center White Pawn opening move: leaps forward 2 squares toward the center (1. e4)
      if (centerPawnMesh) {
        const moveT = easeInOutCubic(range01(smoothP, 0.04, 0.34));
        const squareSize = chessLocalSpan / 10.2;
        const arcY = Math.sin(moveT * Math.PI) * squareSize * 0.75;
        centerPawnMesh.position.set(
          initialPawnPos.x,
          initialPawnPos.y + arcY,
          initialPawnPos.z + moveT * squareSize * 2.0,
        );
      }

      // 2. Camera starts close-up on the chess board -> pulls back smoothly to the full sofa lounge (0.28 -> 0.56)
      const pullBackT = smootherstep(range01(smoothP, 0.28, 0.56));

      // Keep 3D scene 100% crisp during chess move + slogan; fade soft left scrim in only as contact text enters (0.46 -> 0.60)
      if (veilRef.current) {
        const veilAlpha = prefersReducedMotion ? 1 : smootherstep(range01(smoothP, 0.46, 0.60));
        veilRef.current.style.opacity = veilAlpha.toFixed(3);
      }

      smoothX += (pointerX - smoothX) * 0.05;
      smoothY += (pointerY - smoothY) * 0.05;

      const driftX = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.28) * 0.26 * pullBackT;
      const driftY = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.22) * 0.06 * pullBackT;

      const closeX = 0.62;
      const closeY = 1.24;
      const closeZ = 1.92;

      const wideX = 0.95 + driftX + (prefersReducedMotion ? 0 : smoothX * 0.38);
      const wideY = 2.05 + driftY - (prefersReducedMotion ? 0 : smoothY * 0.12);
      const wideZ = 5.45 + (prefersReducedMotion ? 0 : Math.cos(elapsed * 0.2) * 0.14);

      camera.position.set(
        closeX + (wideX - closeX) * pullBackT,
        closeY + (wideY - closeY) * pullBackT,
        closeZ + (wideZ - closeZ) * pullBackT,
      );
      lookTarget.lerpVectors(chessTarget, loungeTarget, pullBackT);
      camera.lookAt(lookTarget);

      // Cozy gentle warmth shimmer on the floor lamp
      lampLight.intensity = prefersReducedMotion ? 2.0 : 2.0 + Math.sin(elapsed * 1.4) * 0.18;

      blitCurrentScene();

      const anchorCb = onAnchorRef.current;
      if (anchorCb) {
        camera.updateMatrixWorld();
        if (centerPawnMesh) {
          centerPawnMesh.getWorldPosition(anchorWorld);
        } else {
          chessHolder.getWorldPosition(anchorWorld);
        }
        anchorWorld.project(camera);
        const chessXPct = (anchorWorld.x * 0.5 + 0.5) * 100;
        const chessYPct = (-anchorWorld.y * 0.5 + 0.5) * 100;
        anchorCb({ chessXPct, chessYPct, pullBackT });
      }
    };

    stageReady = true;

    const renderFrame = (now: number) => {
      rafId = 0;
      if (!visible) return;
      updateAndBlit(now);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const start = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(renderFrame);
    };
    const stop = () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    let lastIntersecting = !slideHost;
    const syncVisibility = (isIn: boolean) => {
      const nowVisible = slideHost ? isSlideHostActive(slideHost) : isIn;
      if (nowVisible && !visible) {
        visible = true;
        needsSnap = true;
        updateAndBlit(performance.now());
        start();
      } else if (!nowVisible && visible) {
        visible = false;
        stop();
      }
    };

    const warmRafId = window.requestAnimationFrame(() => {
      if (!visible && !isDisposed) {
        needsSnap = true;
        updateAndBlit(performance.now());
      }
    });

    void Promise.allSettled([interiorPromise, chessPromise, sofaPromise]).then(() => {
      if (isDisposed) return;
      compileStageOnSharedRenderer(
        scene,
        camera,
        stageToneMapping,
        stageToneMappingExposure,
        stageShadowsEnabled,
      );
      if (!visible) {
        needsSnap = true;
        updateAndBlit(performance.now());
      }
    });

    const observer = new IntersectionObserver(
      (entries) => {
        lastIntersecting = Boolean(entries[entries.length - 1]?.isIntersecting);
        syncVisibility(lastIntersecting);
      },
      { rootMargin: '250px 0px' },
    );
    observer.observe(container);

    const slideObserver =
      slideHost && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            syncVisibility(lastIntersecting);
          })
        : null;
    if (slideHost && slideObserver) {
      slideObserver.observe(slideHost, { attributes: true, attributeFilter: ['data-slide-active'] });
      syncVisibility(true);
    }

    const unsubscribeRestore = subscribeSharedContextRestore(() => {
      if (isDisposed) return;
      compileStageOnSharedRenderer(
        scene,
        camera,
        stageToneMapping,
        stageToneMappingExposure,
        stageShadowsEnabled,
      );
      if (visible && !document.hidden) {
        needsSnap = true;
        updateAndBlit(performance.now());
        start();
      } else if (!visible) {
        needsSnap = true;
        updateAndBlit(performance.now());
      }
    });

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else if (visible) {
        start();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(warmRafId);
      stop();
      unsubscribeRestore();
      observer.disconnect();
      slideObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      disposeObjectTree(scene);
      oakTex.dispose();
      rugTex.dispose();
      artTex.dispose();
      sunbeamTex.dispose();
      envTex.dispose();
    };
  }, [prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      {/* Top subtle navbar transition feather */}
      <div
        className="absolute inset-x-0 top-0 h-16"
        style={{
          background: 'linear-gradient(180deg, rgba(247, 246, 242, 0.55) 0%, rgba(247, 246, 242, 0) 100%)',
        }}
      />
      {/* Localized left editorial scrim: hidden while chess move + slogan play, fades in smoothly for Contact text */}
      <div
        ref={veilRef}
        style={{
          opacity: prefersReducedMotion ? 1 : 0,
          background:
            'linear-gradient(104deg, rgba(247, 246, 242, 0.80) 0%, rgba(247, 246, 242, 0.58) 40%, rgba(247, 246, 242, 0.14) 68%, rgba(247, 246, 242, 0) 100%)',
        }}
        className="absolute inset-0 will-change-[opacity]"
      />
    </div>
  );
}
