import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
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

export const PORTAL_FROM_BG = '#F5EFE2';
export const PORTAL_TO_BG = '#F8FAFC';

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

const backdropVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const backdropFragment = /* glsl */ `
  uniform vec3 uFromTop;
  uniform vec3 uFromBot;
  uniform vec3 uToTop;
  uniform vec3 uToBot;
  uniform float uMix;
  uniform float uGlow;
  varying vec2 vUv;

  void main() {
    vec3 a = mix(uFromBot, uFromTop, vUv.y);
    vec3 b = mix(uToBot, uToTop, vUv.y);
    vec3 col = mix(a, b, uMix);

    vec2 centered = vUv - vec2(0.5, 0.5);
    float r = length(centered);
    vec3 halo = mix(vec3(0.06, 0.46, 0.43), vec3(0.22, 0.74, 0.97), uMix);
    col += halo * exp(-r * 4.2) * 0.14 * uGlow;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/**
 * Architectural 3D Glass Ring & Orbital Portal transition (Ch4 Courtyard → Ch5 Contact Endgame).
 * Camera flies forward through a gallery of counter-rotating glass & brushed-teal rings
 * while warm sandstone daylight shifts into crisp alabaster gallery light.
 */
export function createPortalWarpScene({ renderer, isMobile }: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();
  const fogColor = new Color(PORTAL_FROM_BG);
  const targetFogColor = new Color(PORTAL_TO_BG);
  scene.fog = new Fog(fogColor.getHex(), 6, 30);

  const pmrem = new PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  const camera = new PerspectiveCamera(46, 1, 0.1, 80);
  camera.position.set(0, 0, 12);

  /* ---------- Fullscreen Gradient Backdrop ---------- */
  const bgMat = new ShaderMaterial({
    uniforms: {
      uFromTop: { value: new Color('#F5EFE2') },
      uFromBot: { value: new Color('#EADCC4') },
      uToTop: { value: new Color('#EEF4FB') },
      uToBot: { value: new Color('#F8FAFC') },
      uMix: { value: 0 },
      uGlow: { value: 0.6 },
    },
    vertexShader: backdropVertex,
    fragmentShader: backdropFragment,
    depthWrite: false,
    depthTest: false,
  });
  const backdrop = new Mesh(new PlaneGeometry(2, 2), bgMat);
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  scene.add(backdrop);

  /* ---------- Lights ---------- */
  scene.add(new HemisphereLight('#FFFFFF', '#D6C7B2', 1.25));
  const keyLight = new DirectionalLight('#FFF4E0', 2.0);
  keyLight.position.set(6, 9, 10);
  scene.add(keyLight);
  const rimLight = new DirectionalLight('#38BDF8', 1.15);
  rimLight.position.set(-7, -3, -12);
  scene.add(rimLight);

  /* ---------- Architectural Portal Rings ---------- */
  const tunnel = new Group();
  scene.add(tunnel);

  const ringCount = isMobile ? 9 : 13;
  const ringSpacing = 2.6;
  const glassMat = new MeshPhysicalMaterial({
    color: '#E0F2FE',
    roughness: 0.12,
    metalness: 0.1,
    transmission: isMobile ? 0 : 0.68,
    thickness: 0.45,
    ior: 1.45,
    transparent: true,
    opacity: isMobile ? 0.55 : 0.92,
  });
  const tealMetalMat = new MeshStandardMaterial({
    color: '#0F766E',
    metalness: 0.82,
    roughness: 0.22,
  });
  const goldMetalMat = new MeshStandardMaterial({
    color: '#D97706',
    metalness: 0.78,
    roughness: 0.28,
  });
  const accentGlowMat = new MeshBasicMaterial({
    color: '#0EA5E9',
    transparent: true,
    opacity: 0.75,
  });

  const rings: Array<{ group: Group; baseZ: number; dir: number; speed: number }> = [];
  const mainTorusGeo = new TorusGeometry(3.25, 0.085, 18, 72);
  const innerTorusGeo = new TorusGeometry(2.75, 0.028, 12, 64);
  const accentArcGeo = new TorusGeometry(3.55, 0.022, 10, 48, Math.PI * 0.65);
  const nodeGeo = new OctahedronGeometry(0.11, 0);

  for (let i = 0; i < ringCount; i += 1) {
    const g = new Group();
    const z = 5 - i * ringSpacing;
    g.position.z = z;

    const outer = new Mesh(mainTorusGeo, i % 3 === 0 ? tealMetalMat : glassMat);
    g.add(outer);

    const inner = new Mesh(innerTorusGeo, i % 2 === 0 ? goldMetalMat : tealMetalMat);
    g.add(inner);

    const arcA = new Mesh(accentArcGeo, accentGlowMat);
    arcA.rotation.z = i * 0.9;
    g.add(arcA);

    const arcB = new Mesh(accentArcGeo, tealMetalMat);
    arcB.rotation.z = i * 0.9 + Math.PI;
    g.add(arcB);

    // 4 cardinal orbital nodes on each ring
    for (let n = 0; n < 4; n += 1) {
      const angle = (n / 4) * Math.PI * 2 + i * 0.35;
      const node = new Mesh(nodeGeo, n % 2 === 0 ? goldMetalMat : tealMetalMat);
      node.position.set(Math.cos(angle) * 3.25, Math.sin(angle) * 3.25, 0);
      g.add(node);
    }

    tunnel.add(g);
    rings.push({
      group: g,
      baseZ: z,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 0.22 + (i % 4) * 0.06,
    });
  }

  /* ---------- Orbiting Crystal Shards ---------- */
  const shardCount = isMobile ? 48 : 96;
  const shardMat = new MeshStandardMaterial({
    color: '#FFFFFF',
    metalness: 0.65,
    roughness: 0.2,
  });
  const shards = new InstancedMesh(new IcosahedronGeometry(0.14, 0), shardMat, shardCount);
  const rand = mulberry32(2026);
  const shardMeta: Array<{ radius: number; angle: number; z: number; spin: number; scale: number }> = [];
  const paletteHex = ['#0F766E', '#0284C7', '#D97706', '#64748B', '#0D9488'];
  const tmpColor = new Color();
  for (let i = 0; i < shardCount; i += 1) {
    const radius = 3.8 + rand() * 3.4;
    const angle = rand() * Math.PI * 2;
    const z = 8 - rand() * (ringCount * ringSpacing + 6);
    const spin = (rand() - 0.5) * 1.4;
    const scale = 0.45 + rand() * 1.15;
    shardMeta.push({ radius, angle, z, spin, scale });
    tmpColor.set(paletteHex[i % paletteHex.length]);
    shards.setColorAt(i, tmpColor);
  }
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  scene.add(shards);

  /* ---------- Fine Light Dust ---------- */
  const dustCount = isMobile ? 160 : 340;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    const r = 1.4 + rand() * 6.5;
    const a = rand() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = Math.sin(a) * r;
    dustPos[i * 3 + 2] = 10 - rand() * (ringCount * ringSpacing + 8);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new BufferAttribute(dustPos, 3));
  const dust = new Points(
    dustGeo,
    new PointsMaterial({
      color: '#0D9488',
      size: 0.075,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: AdditiveBlending,
      sizeAttenuation: true,
    }),
  );
  scene.add(dust);

  const dummy = new Object3D();
  const lookPos = new Vector3();

  const update = ({ progress, elapsed }: PinnedStageFrame) => {
    const travel = easeInOutCubic(range01(progress, 0.04, 0.94));
    const colorMix = smootherstep(range01(progress, 0.18, 0.88));

    // Camera flies smoothly down the ring corridor with subtle spiral banking
    const zStart = 11.5;
    const zEnd = 5 - (ringCount - 2.2) * ringSpacing;
    const camZ = MathUtils.lerp(zStart, zEnd, travel);
    const helixAmp = Math.sin(travel * Math.PI) * 0.65;
    camera.position.set(
      Math.cos(travel * Math.PI * 1.4) * helixAmp,
      Math.sin(travel * Math.PI * 1.4) * helixAmp * 0.65,
      camZ,
    );
    lookPos.set(0, 0, camZ - 8);
    camera.lookAt(lookPos);
    camera.rotateZ(Math.sin(travel * Math.PI) * 0.14);

    // Subtle FOV breathing for sense of warp speed at mid-scroll
    const speedPulse = Math.sin(travel * Math.PI);
    const nextFov = 44 + speedPulse * 11;
    if (Math.abs(camera.fov - nextFov) > 0.005) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    // Rings rotate harmoniously with both scroll and time
    for (let i = 0; i < rings.length; i += 1) {
      const r = rings[i];
      r.group.rotation.z = (elapsed * r.speed + travel * 2.2) * r.dir + i * 0.4;
      const dist = Math.abs(r.baseZ - camZ);
      const scaleBoost = 1 + Math.max(0, 1 - dist / 6) * 0.08;
      r.group.scale.setScalar(scaleBoost);
    }

    // Orbiting geometric shards
    for (let i = 0; i < shardCount; i += 1) {
      const m = shardMeta[i];
      const a = m.angle + elapsed * 0.18 + travel * 1.35 * (i % 2 === 0 ? 1 : -1);
      dummy.position.set(Math.cos(a) * m.radius, Math.sin(a) * m.radius, m.z);
      dummy.rotation.set(elapsed * m.spin, elapsed * m.spin * 0.7 + travel * 2, 0);
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;

    dust.rotation.z = elapsed * 0.05 + travel * 0.6;

    // Crossfade sandstone → alabaster atmosphere
    bgMat.uniforms.uMix.value = colorMix;
    bgMat.uniforms.uGlow.value = 0.55 + speedPulse * 0.85;
    if (scene.fog instanceof Fog) {
      scene.fog.color.copy(fogColor).lerp(targetFogColor, colorMix);
    }
  };

  const dispose = () => {
    disposeObjectTree(scene);
    envTexture.dispose();
  };

  return { scene, camera, update, dispose };
}
