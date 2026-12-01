import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  disposeObjectTree,
  easeInOutCubic,
  type PinnedStageContext,
  type PinnedStageFrame,
  type PinnedStageScene,
  range01,
  smootherstep,
} from './pinnedStage';

export const PRISM_FROM_BG = '#101528';
export const PRISM_TO_BG = '#F5EFE2';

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

const prismSkyVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const prismSkyFragment = /* glsl */ `
  uniform vec3 uNightTop;
  uniform vec3 uNightBot;
  uniform vec3 uDayTop;
  uniform vec3 uDayMid;
  uniform vec3 uDayBot;
  uniform float uBloom;
  uniform float uAspect;
  varying vec2 vUv;

  void main() {
    vec3 nightCol = mix(uNightBot, uNightTop, vUv.y);
    vec3 dayCol = vUv.y < 0.5
      ? mix(uDayBot, uDayMid, smoothstep(0.0, 0.5, vUv.y))
      : mix(uDayMid, uDayTop, smoothstep(0.5, 1.0, vUv.y));

    // Radial golden sunrise iris expanding outward from the blooming prism aperture
    vec2 d = (vUv - vec2(0.5, 0.5)) * vec2(uAspect, 1.0);
    float dist = length(d);
    float radius = mix(-0.18, 1.55, uBloom);
    float mask = smoothstep(radius + 0.34, radius - 0.16, dist);

    vec3 col = mix(nightCol, dayCol, mask);

    // Warm sunlit halo ring along the expanding iris frontier
    float rim = exp(-pow((dist - radius) * 6.5, 2.0)) * sin(uBloom * 3.14159);
    col += vec3(1.0, 0.78, 0.48) * rim * 0.42;

    // Soft central solar flare while aperture opens
    float flare = exp(-dist * 3.8) * sin(uBloom * 3.14159) * 0.55;
    col += vec3(1.0, 0.9, 0.72) * flare;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * 3D Blooming Prism Aperture & Holographic AI Core transition (Ch3 Observatory #101528 → Ch4 Courtyard #F5EFE2).
 * An 8-blade architectural prism iris & gyroscopic neural core unfolds outward as you scroll,
 * unleashing golden daylight and floating 3D glass build-cards as the camera flies straight through.
 */
export function createPrismApertureScene({
  renderer,
  isMobile,
}: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();

  const pmrem = new PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.78;
  pmrem.dispose();

  const camera = new PerspectiveCamera(46, 1, 0.1, 100);
  camera.position.set(0, 0, 10.5);

  /* ---------- Expanding Radial Sunrise Backdrop ---------- */
  const skyMat = new ShaderMaterial({
    uniforms: {
      uNightTop: { value: new Color('#101528') },
      uNightBot: { value: new Color('#181B3A') },
      uDayTop: { value: new Color('#DCEAF7') },
      uDayMid: { value: new Color('#F9E4C2') },
      uDayBot: { value: new Color('#F5EFE2') },
      uBloom: { value: 0 },
      uAspect: { value: 1 },
    },
    vertexShader: prismSkyVertex,
    fragmentShader: prismSkyFragment,
    depthWrite: false,
    depthTest: false,
  });
  const sky = new Mesh(new PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* ---------- Lighting ---------- */
  const hemi = new HemisphereLight('#7DD3FC', '#1E1B4B', 1.1);
  scene.add(hemi);
  const sunLight = new DirectionalLight('#FFE2B8', 1.8);
  sunLight.position.set(5, 7, 8);
  scene.add(sunLight);
  const coreLight = new PointLight('#2DD4BF', 4.5, 18, 1.6);
  coreLight.position.set(0, 0, 0.5);
  scene.add(coreLight);

  /* ---------- Sculptural Gyroscopic AI Core & 8-Blade Blooming Prism Iris ---------- */
  const apertureGroup = new Group();
  scene.add(apertureGroup);

  const obsidianMat = new MeshStandardMaterial({
    color: '#0F1B2E',
    metalness: 0.78,
    roughness: 0.24,
  });
  const goldTrimMat = new MeshStandardMaterial({
    color: '#E5A93C',
    metalness: 0.85,
    roughness: 0.22,
  });
  const cyanGlassMat = new MeshPhysicalMaterial({
    color: '#99F6E4',
    roughness: 0.12,
    metalness: 0.15,
    transmission: isMobile ? 0 : 0.72,
    thickness: 0.5,
    ior: 1.48,
    transparent: true,
    opacity: isMobile ? 0.65 : 0.94,
  });
  const coreGlowMat = new MeshBasicMaterial({
    color: '#5EEAD4',
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
  });

  // Central faceted crystal core (dissolves into golden solar orb as aperture opens)
  const innerCrystal = new Mesh(new OctahedronGeometry(0.72, 0), cyanGlassMat);
  apertureGroup.add(innerCrystal);
  const innerHeart = new Mesh(new OctahedronGeometry(0.38, 0), coreGlowMat);
  apertureGroup.add(innerHeart);

  // Golden sun orb sitting behind the iris
  const sunOrbMat = new MeshBasicMaterial({
    color: '#FFE7BA',
    transparent: true,
    opacity: 0.2,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sunOrb = new Mesh(new SphereGeometry(1.15, 28, 28), sunOrbMat);
  sunOrb.position.set(0, 0, -2.4);
  apertureGroup.add(sunOrb);

  // 3 Counter-rotating Gyroscopic Rings
  const gyroRings: Mesh[] = [];
  const gyroDefs: Array<[number, number, MeshStandardMaterial]> = [
    [1.65, 0.045, goldTrimMat],
    [2.12, 0.036, obsidianMat],
    [2.58, 0.028, goldTrimMat],
  ];
  gyroDefs.forEach(([radius, tube, mat]) => {
    const ring = new Mesh(new TorusGeometry(radius, tube, 14, 72), mat);
    apertureGroup.add(ring);
    gyroRings.push(ring);
  });

  // 8 Beveled Origami Prism Petals that bloom outward in 3D
  const petalShape = new Shape();
  petalShape.moveTo(0, 0);
  petalShape.lineTo(0.82, 0.52);
  petalShape.lineTo(1.26, 2.25);
  petalShape.lineTo(0, 2.85);
  petalShape.lineTo(-0.52, 1.55);
  petalShape.closePath();

  const petalGeo = new ExtrudeGeometry(petalShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
  petalGeo.translate(0, 0.15, -0.04);

  const petals: Array<{ pivot: Group; blade: Mesh; angle: number }> = [];
  const petalCount = 8;
  for (let i = 0; i < petalCount; i += 1) {
    const angle = (i / petalCount) * Math.PI * 2;
    const pivot = new Group();
    pivot.rotation.z = angle;

    const blade = new Mesh(petalGeo, i % 2 === 0 ? obsidianMat : cyanGlassMat);
    blade.position.y = 0.65;
    // Edge highlight bar on each petal
    const edgeBar = new Mesh(new BoxGeometry(0.04, 2.1, 0.12), goldTrimMat);
    edgeBar.position.set(0.32, 1.35, 0);
    edgeBar.rotation.z = -0.22;
    blade.add(edgeBar);

    pivot.add(blade);
    apertureGroup.add(pivot);
    petals.push({ pivot, blade, angle });
  }

  /* ---------- 4 Translucent 3D Floating Project Glass Slabs (teaser of Ch4) ---------- */
  const cardSlabs: Array<{ group: Group; x: number; y: number; z: number; tiltY: number }> = [];
  const slabGeo = new BoxGeometry(1.55, 0.96, 0.05);
  const slabFrameGeo = new BoxGeometry(1.62, 1.02, 0.02);
  const slabConfigs: Array<[number, number, number, number]> = [
    [-2.55, 0.85, -4.4, 0.42],
    [2.55, -0.55, -6.2, -0.42],
    [-2.35, -0.8, -8.4, 0.36],
    [2.35, 0.9, -10.2, -0.36],
  ];
  const slabGlassMat = new MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
    side: DoubleSide,
  });
  slabConfigs.forEach(([x, y, z, tiltY], i) => {
    const g = new Group();
    g.position.set(x, y, z);
    g.rotation.y = tiltY;
    const pane = new Mesh(slabGeo, slabGlassMat);
    const border = new Mesh(slabFrameGeo, i % 2 === 0 ? goldTrimMat : obsidianMat);
    border.position.z = -0.02;
    const accentDot = new Mesh(new BoxGeometry(0.55, 0.06, 0.07), coreGlowMat);
    accentDot.position.set(-0.35, 0.28, 0.01);
    g.add(pane, border, accentDot);
    scene.add(g);
    cardSlabs.push({ group: g, x, y, z, tiltY });
  });

  /* ---------- Streaming Light Motes ---------- */
  const moteCount = isMobile ? 220 : 460;
  const motePos = new Float32Array(moteCount * 3);
  const rand = mulberry32(314);
  for (let i = 0; i < moteCount; i += 1) {
    const r = 1.2 + rand() * 7.5;
    const a = rand() * Math.PI * 2;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = Math.sin(a) * r;
    motePos[i * 3 + 2] = 9 - rand() * 24;
  }
  const moteGeo = new BufferGeometry();
  moteGeo.setAttribute('position', new BufferAttribute(motePos, 3));
  const moteMat = new PointsMaterial({
    color: '#FDE68A',
    size: 0.075,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  });
  const motes = new Points(moteGeo, moteMat);
  scene.add(motes);

  const fromHemiSky = new Color('#7DD3FC');
  const toHemiSky = new Color('#FFF7ED');
  const fromHemiGround = new Color('#1E1B4B');
  const toHemiGround = new Color('#E6D5B8');
  const fromCore = new Color('#5EEAD4');
  const toCore = new Color('#FBBF24');
  const lookTarget = new Vector3();

  const update = ({ progress, elapsed, width, height }: PinnedStageFrame) => {
    skyMat.uniforms.uAspect.value = width / height;

    const open = easeInOutCubic(range01(progress, 0.1, 0.72));
    const fly = easeInOutCubic(range01(progress, 0.16, 0.94));
    const bloom = smootherstep(range01(progress, 0.22, 0.9));

    skyMat.uniforms.uBloom.value = bloom;

    // Camera glides straight through the blooming 3D iris & past the floating project slabs
    const camZ = MathUtils.lerp(10.5, -11.5, fly);
    const orbitAmp = Math.sin(fly * Math.PI) * 0.55;
    camera.position.set(
      Math.sin(fly * Math.PI * 1.2) * orbitAmp,
      Math.cos(fly * Math.PI) * 0.25,
      camZ,
    );
    lookTarget.set(0, 0, camZ - 7);
    camera.lookAt(lookTarget);
    camera.rotateZ(Math.sin(fly * Math.PI) * -0.14);

    const fov = 45 + Math.sin(fly * Math.PI) * 12;
    if (Math.abs(camera.fov - fov) > 0.005) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Core spins & scales up into golden solar light as petals bloom open
    innerCrystal.rotation.set(elapsed * 0.65 + open * 3.2, elapsed * 0.9 + open * 4.1, 0);
    innerHeart.rotation.set(-elapsed * 1.1, elapsed * 0.8, 0);
    const coreShrink = 1 - smootherstep(range01(progress, 0.42, 0.68));
    innerCrystal.scale.setScalar(Math.max(0.01, coreShrink));
    innerHeart.scale.setScalar(Math.max(0.01, coreShrink));

    coreGlowMat.color.copy(fromCore).lerp(toCore, bloom);
    coreLight.color.copy(fromCore).lerp(toCore, bloom);
    coreLight.intensity = 4.2 + Math.sin(open * Math.PI) * 5.5;

    sunOrb.scale.setScalar(0.8 + open * 2.8);
    sunOrbMat.opacity = 0.15 + Math.sin(bloom * Math.PI) * 0.65;

    // Gyro rings tilt flat and expand radially as the camera approaches
    gyroRings[0].rotation.set(elapsed * 0.5 + open * 1.6, elapsed * 0.7, 0);
    gyroRings[1].rotation.set(-elapsed * 0.4, elapsed * 0.65 + open * 2.1, open * 0.8);
    gyroRings[2].rotation.set(open * 1.2, -elapsed * 0.5, elapsed * 0.35);
    const ringSpread = 1 + open * 0.68;
    gyroRings.forEach((r) => r.scale.setScalar(ringSpread));

    // 8 prism petals bloom outward like an origami iris
    apertureGroup.rotation.z = elapsed * 0.08 + open * 0.95;
    petals.forEach((p, idx) => {
      p.blade.position.y = 0.62 + open * 2.15;
      p.blade.rotation.x = -open * 1.18;
      p.blade.rotation.y = open * 0.42 * (idx % 2 === 0 ? 1 : -1);
    });

    // Floating 3D project cards bob gracefully in the corridor beyond the iris
    cardSlabs.forEach((c, i) => {
      c.group.position.y = c.y + Math.sin(elapsed * 0.9 + i * 1.5) * 0.14;
      c.group.rotation.y = c.tiltY + Math.sin(elapsed * 0.5 + i) * 0.06;
    });

    motes.rotation.z = elapsed * 0.06 + fly * 0.8;
    moteMat.opacity = 0.78 * (1 - range01(progress, 0.86, 1));

    // Crossfade scene lighting night → golden daylight
    hemi.color.copy(fromHemiSky).lerp(toHemiSky, bloom);
    hemi.groundColor.copy(fromHemiGround).lerp(toHemiGround, bloom);
    sunLight.intensity = 1.6 + bloom * 1.2;
  };

  const dispose = () => {
    disposeObjectTree(scene);
    envTexture.dispose();
  };

  return { scene, camera, update, dispose };
}
