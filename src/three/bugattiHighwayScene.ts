import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
} from 'three';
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

export const HIGHWAY_END_BG = '#EEF5FC';

export interface HighwayAnchorState {
  carXPct: number;
  carYPct: number;
  carNoseXPct?: number;
  carNoseYPct?: number;
  bldgXPct: number;
  bldgYPct: number;
  bldgAnchors: Array<{ xPct: number; yPct: number }>;
}

export type HighwayAnchorCallback = (anchor: HighwayAnchorState) => void;

function createGoldenHourSkyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uSkyTex: { value: null },
      uHasTex: { value: 0 },
      uSunDir: { value: new Vector3(-0.55, 0.22, -0.80).normalize() },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalDir;
      void main() {
        vUv = uv;
        vLocalDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSkyTex;
      uniform float uHasTex;
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vLocalDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.05 + vec2(7.3, 4.1);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float h = clamp(dir.y, -0.2, 1.0);

        // Rayleigh/Mie golden-hour atmospheric sky gradient
        vec3 zenith = vec3(0.18, 0.36, 0.64);
        vec3 midSky = vec3(0.56, 0.69, 0.84);
        vec3 horizon = vec3(0.98, 0.78, 0.60);
        vec3 groundFog = vec3(0.76, 0.67, 0.62);

        vec3 procSky = mix(groundFog, horizon, smoothstep(-0.08, 0.04, h));
        procSky = mix(procSky, midSky, smoothstep(0.02, 0.28, h));
        procSky = mix(procSky, zenith, smoothstep(0.22, 0.78, h));

        // Mie forward scattering solar halo + crisp warm sun disc
        float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
        vec3 mieHalo = vec3(1.0, 0.72, 0.42) * pow(sunDot, 7.0) * 0.55;
        vec3 sunDisc = vec3(1.0, 0.94, 0.82) * smoothstep(0.9965, 0.9994, sunDot) * 1.4;
        procSky += mieHalo + sunDisc;

        // Soft drifting high-altitude golden cirrus/cumulus clouds
        if (h > 0.03) {
          vec2 cloudUv = dir.xz / (h + 0.22) * 1.15 + vec2(uTime * 0.008, 0.0);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.48, 0.78, c) * smoothstep(0.03, 0.16, h) * smoothstep(0.85, 0.35, h);
          vec3 cloudCol = mix(vec3(0.95, 0.86, 0.80), vec3(1.0, 0.93, 0.84), pow(sunDot, 2.0));
          procSky = mix(procSky, cloudCol, cloudMask * 0.58);
        }

        vec3 finalCol = procSky;
        if (uHasTex > 0.5) {
          // Flip U for inward-scaled sky sphere & blend Blender HDRI smoothly with atmospheric Mie glow
          vec3 texCol = texture2D(uSkyTex, vec2(1.0 - vUv.x, vUv.y)).rgb;
          finalCol = mix(procSky, texCol * 0.96 + mieHalo * 0.55 + sunDisc * 0.75, 0.56);
        }

        gl_FragColor = vec4(finalCol, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
  });
}

/* ------------------------------------------------------------------ */
/* Deterministic PRNG                                                  */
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

/* ------------------------------------------------------------------ */
/* Procedural Textures                                                 */
/* ------------------------------------------------------------------ */

function createRoadMarkingsTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 512);

  // Outer left yellow shoulder line (y=24)
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, 22, 1024, 8);

  // Outer right white shoulder line (y=486)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 482, 1024, 8);

  // Dashed white lane dividers (2 lanes)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillRect(x, 172, 64, 6);
    ctx.fillRect(x, 334, 64, 6);
  }

  // Reflective highway cat-eyes / road studs along lane dividers
  ctx.fillStyle = '#FDE047';
  for (let x = 60; x < 1024; x += 128) {
    ctx.fillRect(x, 170, 8, 10);
    ctx.fillRect(x, 332, 8, 10);
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.repeat.set(16, 1);
  return tex;
}

function createSoftBlobTexture(innerColor: string, outerColor: string): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 128);
  const grad = ctx.createRadialGradient(128, 64, 10, 128, 64, 115);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.55, outerColor);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Scene Factory: Realistic Ferrari SF90 Spider Metropolitan Highway  */
/* ------------------------------------------------------------------ */

export function createBugattiHighwayScene(
  { renderer, isMobile }: PinnedStageContext,
  onAnchor?: HighwayAnchorCallback,
): PinnedStageScene {
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new Scene();
  scene.background = new Color('#C9B9AF');
  // Warm golden-afternoon coastal atmospheric haze (does not affect skyDome since skyMat.fog = false)
  scene.fog = new FogExp2('#D8C4B4', 0.00095);

  const pmrem = new PMREMGenerator(renderer);

  const camera = new PerspectiveCamera(42, 1, 0.2, 600);
  camera.position.set(-5.4, 4.35, 4.4);

  const texLoader = new TextureLoader();

  /* ---------- 1. Rich Multi-Layer Golden-Hour Atmospheric Sky Dome ---------- */
  const skyDomeGeo = new SphereGeometry(440, isMobile ? 32 : 48, isMobile ? 20 : 32);
  skyDomeGeo.scale(-1, 1, 1);

  const skyMat = createGoldenHourSkyMaterial();
  const skyDome = new Mesh(skyDomeGeo, skyMat);
  skyDome.renderOrder = -20;
  skyDome.rotation.set(0, 0.35, 0);
  scene.add(skyDome);

  let skyTexture: Texture | null = null;
  texLoader.load(
    '/assets/chapters/ferrari_realistic_sky.jpg',
    (tex) => {
      skyTexture = tex;
      tex.colorSpace = SRGBColorSpace;
      tex.mapping = EquirectangularReflectionMapping;
      skyMat.uniforms.uSkyTex.value = tex;
      skyMat.uniforms.uHasTex.value = 1;

      try {
        const envTexture = pmrem.fromEquirectangular(tex).texture;
        scene.environment = envTexture;
        scene.environmentIntensity = 1.08;
      } catch (err) {
        console.warn('Ferrari sky PMREM generation fallback:', err);
      }
    },
    undefined,
    (err) => {
      console.warn('Ferrari sky texture load fallback:', err);
    },
  );

  // Layered drifting 3D cumulus cloud wisps in the upper afternoon sky
  const cloudTex = createSoftBlobTexture('rgba(255, 226, 196, 0.76)', 'rgba(242, 196, 166, 0.20)');
  const cloudMat = new MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    fog: false,
  });
  const cloudGroup = new Group();
  scene.add(cloudGroup);
  const cr = mulberry32(404);
  for (let i = 0; i < 16; i += 1) {
    const cCluster = new Group();
    const baseX = -240 + i * 32 + (cr() - 0.5) * 14;
    const baseY = 64 + cr() * 44;
    const baseZ = -185 - cr() * 115;
    cCluster.position.set(baseX, baseY, baseZ);
    for (let p = 0; p < 3; p += 1) {
      const puff = new Mesh(new PlaneGeometry(62 + cr() * 48, 22 + cr() * 16), cloudMat);
      puff.position.set((p - 1) * 18 + (cr() - 0.5) * 10, (cr() - 0.5) * 6, p * 0.5);
      cCluster.add(puff);
    }
    cloudGroup.add(cCluster);
  }

  /* ---------- 2. Warm Golden-Afternoon Coastal Sunlight & Fill Lighting ---------- */
  const hemi = new HemisphereLight('#A5C8EE', '#263448', 0.96);
  scene.add(hemi);

  const sunLight = new DirectionalLight('#FFC78C', 3.45);
  sunLight.position.set(-48, 19, -56);
  scene.add(sunLight);

  const rimFill = new DirectionalLight('#7CC4FA', 1.15);
  rimFill.position.set(38, 26, 44);
  scene.add(rimFill);

  /* ---------- 3. Metropolitan City Ground, Boulevard & Green Parkway (y = 0) ---------- */
  const cityAsphaltMat = new MeshStandardMaterial({
    color: '#2B313B',
    roughness: 0.86,
    metalness: 0.08,
  });
  const cityGround = new Mesh(new PlaneGeometry(850, 700), cityAsphaltMat);
  cityGround.rotation.x = -Math.PI / 2;
  cityGround.position.set(0, 0, -140);
  scene.add(cityGround);

  // Green urban parkway strip & concrete curb running parallel to the expressway
  const parkGrassMat = new MeshStandardMaterial({
    color: '#2F573D',
    roughness: 0.92,
    metalness: 0.02,
  });
  const parkStrip = new Mesh(new BoxGeometry(850, 0.35, 26), parkGrassMat);
  parkStrip.position.set(0, 0.175, -24);
  scene.add(parkStrip);

  const citySidewalkMat = new MeshStandardMaterial({
    color: '#88929E',
    roughness: 0.78,
    metalness: 0.06,
  });
  const boulevardWalk = new Mesh(new BoxGeometry(850, 0.42, 12), citySidewalkMat);
  boulevardWalk.position.set(0, 0.21, -43);
  scene.add(boulevardWalk);

  // Blender 5.3 Sculpted Highway Architectural Props (Coastal Avenue Trees, Cantilever LED Streetlights & Flared Viaduct Piers)
  const scrollSpan = 260;
  const treeCount = 22;
  const pierCount = 14;
  const lampCount = 18;
  const treeClones: Object3D[] = [];
  const pierClones: Object3D[] = [];
  const lampClones: Object3D[] = [];
  const highwayPropsGroup = new Group();
  scene.add(highwayPropsGroup);

  /* ---------- 4. Grand Coastal Highway Bridge Deck (y = 3.2) ---------- */
  const roadY = 3.2;
  const roadLength = 460;
  const roadWidth = 10.5;

  // Wet asphalt PBR maps (from Car.blend packed textures)
  const roadAlbedo = texLoader.load('/assets/chapters/wet_road_albedo.jpg');
  roadAlbedo.wrapS = RepeatWrapping;
  roadAlbedo.wrapT = RepeatWrapping;
  roadAlbedo.repeat.set(28, 2);
  roadAlbedo.colorSpace = SRGBColorSpace;

  const roadNormal = texLoader.load('/assets/chapters/wet_road_normal.jpg');
  roadNormal.wrapS = RepeatWrapping;
  roadNormal.wrapT = RepeatWrapping;
  roadNormal.repeat.set(28, 2);

  const roadRoughness = texLoader.load('/assets/chapters/wet_road_roughness.jpg');
  roadRoughness.wrapS = RepeatWrapping;
  roadRoughness.wrapT = RepeatWrapping;
  roadRoughness.repeat.set(28, 2);

  const asphaltMat = new MeshStandardMaterial({
    map: roadAlbedo,
    normalMap: roadNormal,
    roughnessMap: roadRoughness,
    roughness: 0.26,
    metalness: 0.22,
  });

  const mainDeck = new Mesh(new BoxGeometry(roadLength, 0.72, roadWidth), asphaltMat);
  mainDeck.position.set(0, roadY - 0.36, 0);
  scene.add(mainDeck);

  // Painted highway lane markings
  const markingsTex = createRoadMarkingsTexture();
  const markingsMat = new MeshBasicMaterial({
    map: markingsTex,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    toneMapped: false,
  });
  const markingsMesh = new Mesh(new PlaneGeometry(roadLength, roadWidth - 0.2), markingsMat);
  markingsMesh.rotation.x = -Math.PI / 2;
  markingsMesh.position.set(0, roadY + 0.005, 0);
  scene.add(markingsMesh);

  // Modern highway guardrails & barriers (matching Car.blend Cube & Cylinder specs)
  const concreteBarrierMat = new MeshStandardMaterial({
    color: '#8CA0B3',
    roughness: 0.58,
    metalness: 0.12,
  });
  const steelRailMat = new MeshStandardMaterial({
    color: '#D8E2EC',
    roughness: 0.18,
    metalness: 0.92,
  });

  [-roadWidth / 2 - 0.32, roadWidth / 2 + 0.32].forEach((z) => {
    // Concrete base curb
    const curb = new Mesh(new BoxGeometry(roadLength, 0.52, 0.42), concreteBarrierMat);
    curb.position.set(0, roadY + 0.26, z);
    scene.add(curb);

    // Dual stainless steel tubular safety rails
    [roadY + 0.54, roadY + 0.82].forEach((ry) => {
      const rail = new Mesh(new CylinderGeometry(0.065, 0.065, roadLength, 12), steelRailMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, ry, z);
      scene.add(rail);
    });
  });

  /* ---------- 5. Real 3D Metropolitan City Skyline (from Building.blend ONLY) & Highway Props ---------- */
  let isDisposed = false;

  loadGLBModel('/assets/chapters/highway_props.glb')
    .then((propsPack) => {
      if (isDisposed) {
        disposeObjectTree(propsPack);
        return;
      }
      const treeSrc = propsPack.getObjectByName('Highway_Tree');
      const lampSrc = propsPack.getObjectByName('Highway_Streetlight');
      const pierSrc = propsPack.getObjectByName('Highway_BridgePier');

      if (treeSrc) {
        for (let i = 0; i < treeCount; i += 1) {
          const t = treeSrc.clone(true);
          const s = 0.88 + ((i * 37) % 10) * 0.032;
          t.scale.setScalar(s);
          t.rotation.y = (i * 1.9) % (Math.PI * 2);
          highwayPropsGroup.add(t);
          treeClones.push(t);
        }
      }
      if (lampSrc) {
        for (let i = 0; i < lampCount; i += 1) {
          const l = lampSrc.clone(true);
          highwayPropsGroup.add(l);
          lampClones.push(l);
        }
      }
      if (pierSrc) {
        for (let i = 0; i < pierCount * 2; i += 1) {
          const pr = pierSrc.clone(true);
          highwayPropsGroup.add(pr);
          pierClones.push(pr);
        }
      }
    })
    .catch((err) => {
      console.warn('Highway props GLB load fallback:', err);
    });

  const skylineTileSpan = 260;
  const skylineGroup = new Group();
  skylineGroup.position.set(0, 0, -58);
  scene.add(skylineGroup);

  // Concrete city block foundation & plaza under the real Building.blend towers
  const plazaMat = new MeshStandardMaterial({
    color: '#6E7886',
    roughness: 0.84,
    metalness: 0.06,
  });
  const cityPlaza = new Mesh(new BoxGeometry(860, 0.8, 120), plazaMat);
  cityPlaza.position.set(0, 0.4, -22);
  skylineGroup.add(cityPlaza);

  const skylineLayout = [
    { key: 'Bldg_Tower', x: -102, z: -2, s: 0.86, ry: 0.0 },
    { key: 'Bldg_Modern', x: -52, z: -12, s: 0.76, ry: Math.PI * 0.5 },
    { key: 'Bldg_Glass', x: -4, z: -6, s: 0.72, ry: 0.12 },
    { key: 'Bldg_Apartment', x: 46, z: -16, s: 0.48, ry: -0.2 },
    { key: 'Bldg_Highrise', x: 96, z: -8, s: 0.74, ry: Math.PI },
  ];
  // 4 real Building.blend towers on tile 0 tracked for 3D-anchored Hero cards
  const trackedBuildings: Object3D[] = [];

  loadGLBModel('/assets/chapters/buildings_skyline.glb')
    .then((pack) => {
      if (isDisposed) return;

      const templates: Record<string, Object3D> = {};
      pack.traverse((child) => {
        if (child.name.startsWith('Bldg_')) {
          templates[child.name] = child;
        }
        if (child instanceof Mesh && child.material) {
          const refineBldgMat = (m: MeshStandardMaterial) => {
            const n = (m.name || '').toLowerCase();
            if (n.includes('glass') || n.includes('window')) {
              m.metalness = Math.max(m.metalness, 0.75);
              m.roughness = Math.min(m.roughness, 0.22);
              m.envMapIntensity = 1.35;
            } else {
              m.roughness = Math.max(m.roughness, 0.55);
              m.envMapIntensity = 0.78;
            }
          };
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => {
              if (m instanceof MeshStandardMaterial) refineBldgMat(m);
            });
          } else if (child.material instanceof MeshStandardMaterial) {
            refineBldgMat(child.material);
          }
        }
      });

      // Duplicate across 3 seamless tiles so the real Building.blend skyline scrolls cleanly without gaps
      [-skylineTileSpan, 0, skylineTileSpan].forEach((tileX) => {
        skylineLayout.forEach((slot, idx) => {
          const src = templates[slot.key];
          if (!src) return;
          const bldg = src.clone(true);
          bldg.position.set(tileX + slot.x, 0.8, slot.z);
          bldg.scale.setScalar(slot.s);
          bldg.rotation.y = slot.ry;
          skylineGroup.add(bldg);
          if (tileX === 0 && idx < 4) {
            trackedBuildings.push(bldg);
          }
        });
      });
    })
    .catch((err) => {
      console.warn('Building.blend skyline GLB load fallback:', err);
    });

  /* ---------- 6. Hero 3D Ferrari SF90 Spider (Rosso Corsa PBR) ---------- */
  const carRoot = new Group();
  carRoot.position.set(-1.0, roadY + 0.02, 1.8);
  scene.add(carRoot);

  // Soft grounded contact shadow underneath the Ferrari
  const shadowTex = createSoftBlobTexture('rgba(8, 16, 28, 0.88)', 'rgba(8, 16, 28, 0.24)');
  const carShadow = new Mesh(
    new PlaneGeometry(5.4, 2.6),
    new MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  carShadow.rotation.x = -Math.PI / 2;
  carShadow.position.set(0, 0.03, 0);
  carRoot.add(carShadow);

  // Exhaust turbo boost glow behind rear diffuser during acceleration
  const exhaustTex = createSoftBlobTexture('rgba(251, 146, 60, 1)', 'rgba(239, 68, 68, 0.45)');
  const exhaustGlowMat = new MeshBasicMaterial({
    map: exhaustTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  const exhaustGlowL = new Mesh(new PlaneGeometry(1.2, 0.65), exhaustGlowMat);
  exhaustGlowL.position.set(-2.4, 0.38, -0.32);
  const exhaustGlowR = new Mesh(new PlaneGeometry(1.2, 0.65), exhaustGlowMat);
  exhaustGlowR.position.set(-2.4, 0.38, 0.32);
  carRoot.add(exhaustGlowL, exhaustGlowR);

  // Rotate car +90° around Y so its front (+Z in glTF) points along the highway (+X)
  const carHolder = new Group();
  carHolder.rotation.y = Math.PI / 2;
  carRoot.add(carHolder);

  const spinningWheels: Object3D[] = [];

  loadGLBModel('/assets/chapters/ferrari_sf90_clean.glb')
    .then((model) => {
      if (isDisposed) return;

      // Remove stray Blender default Cube node(s) before computing car bounds
      const strayNodes: Object3D[] = [];
      model.traverse((child) => {
        if (child.name === 'Cube') {
          strayNodes.push(child);
        }
      });
      for (const node of strayNodes) {
        node.parent?.remove(node);
      }
      model.updateMatrixWorld(true);

      const bbox = new Box3().setFromObject(model);
      const size = bbox.getSize(new Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      // Scale Ferrari to ~4.7 units length matching 10.5-unit 2-lane highway
      const scale = 4.7 / maxDim;
      model.scale.setScalar(scale);
      model.updateMatrixWorld(true);

      const scaledBox = new Box3().setFromObject(model);
      const center = scaledBox.getCenter(new Vector3());
      model.position.set(-center.x, -scaledBox.min.y, -center.z);

      model.traverse((child) => {
        if (child.name.includes('Wheel_Front') || child.name.includes('Wheel_Rear')) {
          spinningWheels.push(child);
        }

        if (child instanceof Mesh && child.material) {
          const polishMat = (m: MeshStandardMaterial) => {
            const name = (m.name || '').toLowerCase();
            if (name.includes('window') || name.includes('glass')) {
              // Deep smoked mirror automotive glass
              m.map = null;
              m.color.set('#030508');
              m.emissive.set('#000000');
              m.emissiveIntensity = 0;
              m.metalness = 0.96;
              m.roughness = 0.04;
              m.envMapIntensity = 1.6;
              m.needsUpdate = true;
            } else if (name.includes('tire') || name.includes('tyre')) {
              // Performance matte rubber tread
              m.color.set('#111318');
              m.emissive.set('#000000');
              m.emissiveIntensity = 0;
              m.metalness = 0.04;
              m.roughness = 0.88;
            } else if (name.includes('material.007') || name.includes('rim')) {
              // Brushed metallic silver 5-spoke alloy rims ("Mâm màu bạc")
              m.map = null;
              m.color.set('#BCC6D4');
              m.emissive.set('#000000');
              m.emissiveIntensity = 0;
              m.metalness = 0.88;
              m.roughness = 0.22;
              m.envMapIntensity = 1.05;
              m.needsUpdate = true;
            } else if (name.includes('stainless') || name.includes('steel')) {
              // Realistic brushed gunmetal-steel brake rotor (not blown-out white)
              m.map = null;
              m.color.set('#4B5563');
              m.emissive.set('#000000');
              m.emissiveIntensity = 0;
              m.metalness = 0.82;
              m.roughness = 0.44;
              m.envMapIntensity = 0.6;
              m.needsUpdate = true;
            } else if (name.includes('material.015') || name.includes('headlight')) {
              // Subtle ice-cyan LED daytime running lights
              m.color.set('#E0F7FF');
              m.emissive.set('#7DD3FC');
              m.emissiveIntensity = 1.8;
              m.roughness = 0.08;
            } else {
              // Full glossy obsidian black ("full xe màu đen bóng") across body, roof, rims & trim
              m.map = null;
              m.color.set('#05070B');
              m.emissive.set('#000000');
              m.emissiveIntensity = 0;
              m.metalness = 0.92;
              m.roughness = 0.06;
              m.envMapIntensity = 1.65;
              m.needsUpdate = true;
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

      carHolder.add(model);

      // Add dark matte inner wheel-well backing discs inside each of the 4 wheel arches
      // (Wheel_Front / Wheel_Rear each span both left & right sides, so use wheelSize.y for diameter)
      carHolder.updateMatrixWorld(true);
      const wheelWellMat = new MeshStandardMaterial({
        color: '#0A0C10',
        roughness: 0.92,
        metalness: 0.1,
      });
      const rootInv = carRoot.matrixWorld.clone().invert();
      const wheelBox = new Box3();
      const wheelCenter = new Vector3();
      const wheelSize = new Vector3();
      for (const w of spinningWheels) {
        wheelBox.setFromObject(w);
        wheelBox.getCenter(wheelCenter).applyMatrix4(rootInv);
        wheelBox.getSize(wheelSize);
        const radius = wheelSize.y * 0.43;
        const inboardZ = Math.max(0.25, wheelSize.z * 0.5 - 0.24);
        for (const sideSign of [-1, 1]) {
          const backing = new Mesh(new CylinderGeometry(radius, radius, 0.06, 24), wheelWellMat);
          backing.rotation.x = Math.PI / 2;
          backing.position.set(wheelCenter.x, wheelCenter.y, sideSign * inboardZ);
          carRoot.add(backing);
        }
      }

      // Pre-compile shaders & upload car GPU buffers immediately while behind the Start screen
      try {
        renderer.compile(scene, camera);
        renderer.render(scene, camera);
      } catch {
        // Ignore if context is not yet sized
      }

      // Blit freshly loaded Ferrari SF90 onto Hero's 2D canvas behind Start screen before unlocking
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('portfolio:stage-refresh'));
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            if (isDisposed) return;
            (window as Window & { __HERO_CAR_READY__?: boolean }).__HERO_CAR_READY__ = true;
            window.dispatchEvent(new CustomEvent('portfolio:hero-car-ready'));
          });
        });
      }
    })
    .catch((err) => {
      console.warn('Ferrari GLB load warning:', err);
      // Wait 2 frames so pinnedStage blits the fully loaded Ferrari onto Hero's 2D canvas before unlocking Start
      if (typeof window !== 'undefined') {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            if (isDisposed) return;
            (window as Window & { __HERO_CAR_READY__?: boolean }).__HERO_CAR_READY__ = true;
            window.dispatchEvent(new CustomEvent('portfolio:hero-car-ready'));
          });
        });
      }
    });

  /* ---------- 7. Aerodynamic High-Speed Streaks ---------- */
  const streakCount = isMobile ? 12 : 24;
  const streakMat = new MeshBasicMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  const speedStreaks = new InstancedMesh(
    new CylinderGeometry(0.015, 0.015, 2.8, 6),
    streakMat,
    streakCount,
  );
  speedStreaks.rotation.z = Math.PI / 2;
  scene.add(speedStreaks);

  const sr = mulberry32(77);
  const streakSeeds = Array.from({ length: streakCount }, () => ({
    xOffset: (sr() - 0.5) * 32,
    y: roadY + 0.4 + sr() * 2.8,
    z: 0.4 + sr() * 2.6,
    speedMul: 0.9 + sr() * 0.7,
    len: 0.8 + sr() * 1.5,
  }));

  /* ---------- Animation Loop & 100% Scroll-Driven Choreography ---------- */
  const dummy = new Object3D();
  const lookTarget = new Vector3(0, roadY + 0.75, 1.8);
  const anchorVec = new Vector3();
  const noseAnchorVec = new Vector3();
  const bldgAnchorVec = new Vector3();
  let wheelPhase = 0;
  let prevRoadDist = 0;

  const update = ({ progress, delta, elapsed, width, height }: PinnedStageFrame) => {
    const p = MathUtils.clamp(progress, 0, 1);
    const isPortrait = width / Math.max(1, height) < 0.85;

    // 100% scroll-driven phases (when user stops scrolling, car, wheels, road & buildings stay 100% STILL):
    // 0.00 -> 0.76: Smooth horizontal travel along real Building.blend towers while Hero cards are revealed & settled in Dwell
    // 0.79 -> 0.95: High-speed turbo dash ONLY AFTER all Hero text finishes its Dwell ("vút đi")!
    // 0.90 -> 1.00: Smooth upward sky dissolve into Slide 2
    const diveT = easeInOutCubic(range01(p, 0.02, 0.76));
    const dashT = range01(p, 0.79, 0.95);
    const dashEase = dashT * dashT * (3 - 2 * dashT) * 0.35 + dashT * dashT * dashT * 0.65;
    const exitSkyT = smootherstep(range01(p, 0.9, 1.0));

    // Purely scroll-driven travel distance (ZERO autonomous elapsed movement!)
    const roadDist = p * 140 + dashEase * 135;
    const dRoad = roadDist - prevRoadDist;
    prevRoadDist = roadDist;
    const dt = Math.min(Math.max(delta, 0.001), 0.05);
    const scrollVelocity = Math.abs(dRoad) / dt;
    const motionFactor = MathUtils.clamp(scrollVelocity / 18 + dashT, 0, 1);

    // PBR Asphalt & markings scroll strictly with scroll progress
    roadAlbedo.offset.x = (roadDist * 0.082) % 1;
    roadNormal.offset.x = (roadDist * 0.082) % 1;
    roadRoughness.offset.x = (roadDist * 0.082) % 1;
    markingsTex.offset.x = (roadDist * 0.082) % 1;

    // Sky Dome tracks camera (clouds driven strictly by scroll progress so idle = 100% still)
    skyDome.position.copy(camera.position);
    skyMat.uniforms.uTime.value = p * 6.0;

    // Real Building.blend skyline & sky clouds move strictly with scroll progress
    skylineGroup.position.x = -((roadDist * 0.38) % skylineTileSpan);
    cloudGroup.position.x = -((roadDist * 0.05) % 160);

    // Scroll sculpted Blender bridge piers
    if (pierClones.length === pierCount * 2) {
      const pierSpacing = scrollSpan / pierCount;
      for (let i = 0; i < pierCount; i += 1) {
        let x = i * pierSpacing - (roadDist % scrollSpan);
        if (x < -scrollSpan / 2) x += scrollSpan;
        if (x > scrollSpan / 2) x -= scrollSpan;

        pierClones[i * 2].position.set(x, 0.0, -roadWidth / 2 + 1.8);
        pierClones[i * 2 + 1].position.set(x, 0.0, roadWidth / 2 - 1.8);
      }
    }

    // Scroll sculpted Blender cantilevered LED streetlights along the outer concrete barrier curb
    if (lampClones.length === lampCount) {
      const lampSpacing = scrollSpan / lampCount;
      for (let i = 0; i < lampCount; i += 1) {
        let x = i * lampSpacing - (roadDist % scrollSpan);
        if (x < -scrollSpan / 2) x += scrollSpan;
        if (x > scrollSpan / 2) x -= scrollSpan;

        lampClones[i].position.set(x, roadY + 0.5, -roadWidth / 2 - 0.32);
      }
    }

    // Scroll sculpted Blender coastal avenue trees beside the green parkway
    if (treeClones.length === treeCount) {
      const treeSpacing = scrollSpan / treeCount;
      for (let i = 0; i < treeCount; i += 1) {
        let x = i * treeSpacing - ((roadDist * 0.65) % scrollSpan);
        if (x < -scrollSpan / 2) x += scrollSpan;
        if (x > scrollSpan / 2) x -= scrollSpan;
        const tz = -18 - (i % 2) * 10;

        treeClones[i].position.set(x, 0.32, tz);
      }
    }

    /* ---------- Car Position, Suspension Vibration & Wheel Rotation ---------- */
    const cruiseX = MathUtils.lerp(-1.2, 0.8, diveT);
    // Final horizontal fly-past across the locked camera frame (-X -> +X)
    const launchX = dashEase * 44.0;
    const carX = cruiseX + launchX;
    const carZ = 1.8;

    const roadVib = Math.sin(roadDist * 2.4) * 0.004 * motionFactor;
    const squatPitch = Math.sin(range01(p, 0.79, 0.96) * Math.PI) * 0.028;

    carRoot.position.set(carX, roadY + 0.02 + roadVib, carZ);
    carRoot.rotation.z = squatPitch;

    // Rotate front & rear wheels strictly from scroll-driven dRoad (ZERO motion when user is not scrolling!)
    // Clamped per-frame below 5-spoke Nyquist limit (0.42 rad) so rolling stays silky-smooth when scrolling fast
    if (Math.abs(dRoad) > 1e-6) {
      const frameSpin = MathUtils.clamp(dRoad * 0.72, -0.42, 0.42);
      wheelPhase = (wheelPhase + frameSpin) % (Math.PI * 200);
    }
    for (const w of spinningWheels) {
      const diameterRatio = w.name.includes('Rear') ? 653 / 695 : 1.0;
      w.rotation.x = wheelPhase * diameterRatio;
    }

    // Exhaust turbo flare fires ONLY during the post-0.80 high-speed dash
    const flarePulse = 0.85 + Math.sin(elapsed * 42) * 0.15;
    const flareAlpha = Math.sin(range01(p, 0.79, 0.97) * Math.PI) * 0.95 * flarePulse;
    exhaustGlowMat.opacity = flareAlpha;
    const flareLen = 0.9 + dashT * 2.3;
    exhaustGlowL.scale.set(flareLen, 0.85, 1);
    exhaustGlowR.scale.set(flareLen, 0.85, 1);
    exhaustGlowL.quaternion.copy(camera.quaternion);
    exhaustGlowR.quaternion.copy(camera.quaternion);

    // Speed streaks during final post-0.80 high-speed dash
    const streakAlpha = Math.sin(range01(p, 0.78, 0.98) * Math.PI) * 0.6;
    streakMat.opacity = streakAlpha;
    speedStreaks.visible = streakAlpha > 0.01;
    if (speedStreaks.visible) {
      for (let i = 0; i < streakCount; i += 1) {
        const st = streakSeeds[i];
        let sx = st.xOffset - ((roadDist * 1.8 * st.speedMul) % 34);
        if (sx < -17) sx += 34;
        dummy.position.set(cruiseX + sx, st.y, st.z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(st.len * (1 + dashT * 2.2), 1, 1);
        dummy.updateMatrix();
        speedStreaks.setMatrixAt(i, dummy.matrix);
      }
      speedStreaks.instanceMatrix.needsUpdate = true;
    }

    /* ---------- Cinematic Camera Choreography ---------- */
    // Initial hero framing: tight low 3/4 dynamic chase shot highlighting the glossy black supercar
    const startX = cruiseX - (isPortrait ? 5.6 : 4.4);
    const startY = roadY + (isPortrait ? 1.45 : 1.15);
    const startZ = carZ + (isPortrait ? 3.5 : 2.6);

    // Trackside side-on vantage point so the car rockets horizontally past the lens at the end
    const trackX = cruiseX + (isPortrait ? 3.2 : 5.2);
    const trackY = roadY + (isPortrait ? 2.4 : 1.75);
    const trackZ = carZ + (isPortrait ? 9.8 : 7.8);

    const passShake = Math.sin(range01(p, 0.82, 0.96) * Math.PI) * 0.058;
    const shakeX = Math.sin(elapsed * 38) * passShake;
    const shakeY = Math.cos(elapsed * 44) * passShake * 0.65;

    const camX = MathUtils.lerp(startX, trackX, diveT) + shakeX;
    const camY = MathUtils.lerp(startY, trackY, diveT) + exitSkyT * 10.0 + shakeY;
    const camZ = MathUtils.lerp(startZ, trackZ, diveT);

    camera.position.set(camX, camY, camZ);

    const targetFov = MathUtils.lerp(42, 46, diveT) + Math.sin(dashT * Math.PI) * 5.0;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    // Look target locks onto the highway stage during the final pass so the car streaks cleanly across
    const targetLookX = MathUtils.lerp(cruiseX + 1.2, cruiseX + 5.8, diveT);
    const targetLookY = roadY + MathUtils.lerp(0.72, 1.05, diveT) + exitSkyT * 14.0;
    const targetLookZ = carZ * 0.9;
    lookTarget.set(targetLookX, targetLookY, targetLookZ);
    camera.lookAt(lookTarget);

    camera.rotateZ(-Math.sin(dashT * Math.PI) * 0.02);

    /* ---------- 3D-to-Screen Anchor Projection for Unified HeroSection ---------- */
    if (onAnchor) {
      camera.updateMatrixWorld();
      skylineGroup.updateMatrixWorld(true);

      anchorVec.set(carX, roadY + 0.96, carZ).project(camera);
      const carXPct = MathUtils.clamp((anchorVec.x * 0.5 + 0.5) * 100, 8, 92);
      const carYPct = MathUtils.clamp((-anchorVec.y * 0.5 + 0.5) * 100, 14, 88);

      // Ferrari SF90 front nose projection (+X along highway travel axis)
      noseAnchorVec.set(carX + 2.15, roadY + 0.62, carZ).project(camera);
      const carNoseXPct = MathUtils.clamp((noseAnchorVec.x * 0.5 + 0.5) * 100, 6, 94);
      const carNoseYPct = MathUtils.clamp((-noseAnchorVec.y * 0.5 + 0.5) * 100, 14, 88);

      const bldgAnchors: Array<{ xPct: number; yPct: number }> = [];
      for (let i = 0; i < 4; i += 1) {
        const b = trackedBuildings[i];
        if (b) {
          b.getWorldPosition(bldgAnchorVec);
          bldgAnchorVec.y += 18;
        } else {
          const slot = skylineLayout[i];
          bldgAnchorVec.set(
            skylineGroup.position.x + slot.x,
            18,
            skylineGroup.position.z + slot.z,
          );
        }
        bldgAnchorVec.project(camera);
        bldgAnchors.push({
          xPct: MathUtils.clamp((bldgAnchorVec.x * 0.5 + 0.5) * 100, -15, 115),
          yPct: MathUtils.clamp((-bldgAnchorVec.y * 0.5 + 0.5) * 100, 10, 75),
        });
      }

      const primaryBldg = bldgAnchors[2] ?? bldgAnchors[0] ?? { xPct: 50, yPct: 35 };
      onAnchor({
        carXPct,
        carYPct,
        carNoseXPct,
        carNoseYPct,
        bldgXPct: MathUtils.clamp(primaryBldg.xPct, 10, 90),
        bldgYPct: MathUtils.clamp(primaryBldg.yPct, 12, 68),
        bldgAnchors,
      });
    }
  };

  const dispose = () => {
    isDisposed = true;
    disposeObjectTree(scene);
    markingsTex.dispose();
    shadowTex.dispose();
    exhaustTex.dispose();
    roadAlbedo.dispose();
    roadNormal.dispose();
    roadRoughness.dispose();
    cloudTex.dispose();
    if (skyTexture) skyTexture.dispose();
    pmrem.dispose();
  };

  return { scene, camera, update, dispose };
}
