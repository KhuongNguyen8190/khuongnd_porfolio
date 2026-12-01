import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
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

export const CHESS_FROM_BG = '#F5EFE2';
export const CHESS_TO_BG = '#F8FAFC';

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

const chessSkyVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const chessSkyFragment = /* glsl */ `
  uniform vec3 uFromTop;
  uniform vec3 uFromBot;
  uniform vec3 uToTop;
  uniform vec3 uToBot;
  uniform float uMix;
  uniform float uImpact;
  varying vec2 vUv;

  void main() {
    vec3 a = mix(uFromBot, uFromTop, vUv.y);
    vec3 b = mix(uToBot, uToTop, vUv.y);
    vec3 col = mix(a, b, uMix);

    vec2 c = vUv - vec2(0.5, 0.45);
    float r = length(c);
    col += vec3(0.98, 0.84, 0.56) * exp(-r * 3.6) * (0.08 + uImpact * 0.16);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Builds a sculpted luxury 3D Chess Knight (Quân Mã) on a turned pedestal base. */
function buildHeroKnight(bodyMat: MeshStandardMaterial, goldMat: MeshStandardMaterial): Group {
  const knight = new Group();

  // Turned classical weighted chess base
  const baseProfile: Vector2[] = [
    new Vector2(0.0, 0.0),
    new Vector2(0.32, 0.0),
    new Vector2(0.33, 0.055),
    new Vector2(0.28, 0.095),
    new Vector2(0.26, 0.15),
    new Vector2(0.19, 0.22),
    new Vector2(0.22, 0.27),
    new Vector2(0.17, 0.31),
    new Vector2(0.0, 0.31),
  ];
  const baseGeo = new LatheGeometry(baseProfile, 32);
  const base = new Mesh(baseGeo, bodyMat);
  base.castShadow = true;
  base.receiveShadow = true;
  knight.add(base);

  // Champagne-gold metallic collar ring
  const collar = new Mesh(new TorusGeometry(0.195, 0.022, 12, 32), goldMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.27;
  knight.add(collar);

  // Sculpted 3D Knight head & arched mane silhouette
  const headShape = new Shape();
  headShape.moveTo(-0.14, 0.0);
  headShape.lineTo(0.15, 0.0);
  // Muscular chest curve rising up to jaw
  headShape.bezierCurveTo(0.18, 0.16, 0.11, 0.32, 0.15, 0.44);
  // Lower jaw & proud snout
  headShape.lineTo(0.27, 0.42);
  headShape.bezierCurveTo(0.31, 0.45, 0.31, 0.52, 0.26, 0.56);
  // Bridge of nose up to brow
  headShape.lineTo(0.11, 0.68);
  // Pointed alert ears
  headShape.lineTo(0.12, 0.84);
  headShape.lineTo(0.03, 0.74);
  headShape.lineTo(-0.04, 0.82);
  // Flowing notched mane down the back of the neck
  headShape.bezierCurveTo(-0.2, 0.68, -0.25, 0.44, -0.2, 0.22);
  headShape.bezierCurveTo(-0.18, 0.12, -0.15, 0.05, -0.14, 0.0);
  headShape.closePath();

  const headGeo = new ExtrudeGeometry(headShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.038,
    bevelSegments: 3,
  });
  headGeo.translate(0, 0.29, -0.08);
  const head = new Mesh(headGeo, bodyMat);
  head.castShadow = true;
  head.receiveShadow = true;
  knight.add(head);

  // Subtle gold crest accent along the upper mane
  const crest = new Mesh(new SphereGeometry(0.028, 12, 12), goldMat);
  crest.position.set(0.09, 0.84, 0);
  knight.add(crest);

  return knight;
}

/** Builds a clean minimalist pawn or rook silhouette for perimeter storytelling. */
function buildPerimeterPiece(
  kind: 'pawn' | 'rook',
  mat: MeshStandardMaterial,
  goldMat: MeshStandardMaterial,
): Group {
  const g = new Group();
  if (kind === 'pawn') {
    const profile: Vector2[] = [
      new Vector2(0.0, 0.0),
      new Vector2(0.22, 0.0),
      new Vector2(0.22, 0.05),
      new Vector2(0.16, 0.12),
      new Vector2(0.1, 0.44),
      new Vector2(0.14, 0.48),
      new Vector2(0.08, 0.52),
      new Vector2(0.0, 0.52),
    ];
    const body = new Mesh(new LatheGeometry(profile, 24), mat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const orb = new Mesh(new SphereGeometry(0.115, 18, 18), mat);
    orb.position.y = 0.61;
    orb.castShadow = true;
    g.add(orb);
  } else {
    const base = new Mesh(new CylinderGeometry(0.16, 0.24, 0.68, 24), mat);
    base.position.y = 0.34;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
    const crown = new Mesh(new CylinderGeometry(0.21, 0.18, 0.16, 24), mat);
    crown.position.y = 0.74;
    crown.castShadow = true;
    g.add(crown);
    const band = new Mesh(new TorusGeometry(0.185, 0.016, 10, 24), goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.67;
    g.add(band);
  }
  return g;
}

/**
 * 3D Luxury Chessboard Endgame Transition (Ch4 Projects #F5EFE2 → Ch5 Contact #F8FAFC).
 * A sculpted 3D Knight leaps in a parabolic arc onto the center of the chessboard,
 * triggering a 3D radial ripple across the 64 tiles + glowing shockwave rings,
 * after which the finale headline reveals cleanly above the triumphant piece.
 */
export function createChessEndgameScene({
  renderer,
  isMobile,
}: PinnedStageContext): PinnedStageScene {
  const scene = new Scene();

  const pmrem = new PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  const camera = new PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(4.8, 4.4, 6.8);

  /* ---------- Seamless Sandstone → Alabaster Sky Backdrop ---------- */
  const skyMat = new ShaderMaterial({
    uniforms: {
      uFromTop: { value: new Color('#F5EFE2') },
      uFromBot: { value: new Color('#EFE5D1') },
      uToTop: { value: new Color('#F1F5F9') },
      uToBot: { value: new Color('#F8FAFC') },
      uMix: { value: 0 },
      uImpact: { value: 0 },
    },
    vertexShader: chessSkyVertex,
    fragmentShader: chessSkyFragment,
    depthWrite: false,
    depthTest: false,
  });
  const sky = new Mesh(new PlaneGeometry(2, 2), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* ---------- Lighting ---------- */
  scene.add(new HemisphereLight('#FFFFFF', '#D9CCB8', 1.25));
  const keyLight = new DirectionalLight('#FFF6E8', 1.9);
  keyLight.position.set(5.5, 9.5, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new DirectionalLight('#38BDF8', 0.85);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  const impactLight = new PointLight('#F59E0B', 0, 8, 1.8);
  impactLight.position.set(0, 0.75, 0);
  scene.add(impactLight);

  /* ---------- Materials ---------- */
  const ivoryTileMat = new MeshStandardMaterial({ color: '#FCFBF7', roughness: 0.28, metalness: 0.06 });
  const darkTileMat = new MeshStandardMaterial({ color: '#133C42', roughness: 0.34, metalness: 0.22 });
  const boardFrameMat = new MeshStandardMaterial({ color: '#0F172A', roughness: 0.32, metalness: 0.65 });
  const goldMat = new MeshStandardMaterial({ color: '#D99B26', roughness: 0.22, metalness: 0.86 });
  const knightBodyMat = new MeshStandardMaterial({ color: '#0B222A', roughness: 0.2, metalness: 0.78 });
  const allyIvoryMat = new MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.25,
    metalness: 0.12,
    transparent: true,
    opacity: 0.9,
  });

  /* ---------- 3D Luxury Chessboard (64 individual ripple-capable tiles) ---------- */
  const boardGroup = new Group();
  scene.add(boardGroup);

  const tileSize = 0.76;
  const tileStep = 0.78;
  const boardSpan = tileStep * 8;

  // Elevated plinth & beveled obsidian border
  const frameOuter = new Mesh(new BoxGeometry(boardSpan + 0.56, 0.28, boardSpan + 0.56), boardFrameMat);
  frameOuter.position.y = -0.18;
  frameOuter.receiveShadow = true;
  frameOuter.castShadow = true;
  boardGroup.add(frameOuter);

  // Gold metallic inlay rim around the 64 tiles
  const goldRim = new Mesh(new BoxGeometry(boardSpan + 0.14, 0.06, boardSpan + 0.14), goldMat);
  goldRim.position.y = -0.025;
  boardGroup.add(goldRim);

  interface TileInfo {
    mesh: Mesh;
    dist: number;
  }
  const tiles: TileInfo[] = [];
  const tileGeo = new BoxGeometry(tileSize, 0.08, tileSize);
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const isLight = (row + col) % 2 === 0;
      const x = (col - 3.5) * tileStep;
      const z = (row - 3.5) * tileStep;
      const tile = new Mesh(tileGeo, isLight ? ivoryTileMat : darkTileMat);
      tile.position.set(x, 0, z);
      tile.receiveShadow = true;
      boardGroup.add(tile);
      tiles.push({ mesh: tile, dist: Math.hypot(x, z) });
    }
  }

  // Luminous target ring pulsing on the center of the chessboard before landing
  const targetRingMat = new MeshBasicMaterial({
    color: '#D99B26',
    transparent: true,
    opacity: 0.75,
    side: DoubleSide,
    depthWrite: false,
  });
  const targetRing = new Mesh(new RingGeometry(0.32, 0.42, 48), targetRingMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.048;
  boardGroup.add(targetRing);

  const centerTileGlowMat = new MeshBasicMaterial({
    color: '#2DD4BF',
    transparent: true,
    opacity: 0,
    side: DoubleSide,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const centerTileGlow = new Mesh(new PlaneGeometry(1.5, 1.5), centerTileGlowMat);
  centerTileGlow.rotation.x = -Math.PI / 2;
  centerTileGlow.position.y = 0.046;
  boardGroup.add(centerTileGlow);

  // Perimeter endgame chess pieces (framing the open center)
  const perimeterDefs: Array<['pawn' | 'rook', number, number, boolean]> = [
    ['rook', -3.5 * tileStep, -3.5 * tileStep, false],
    ['pawn', -2.5 * tileStep, -2.5 * tileStep, true],
    ['pawn', 2.5 * tileStep, -2.5 * tileStep, true],
    ['rook', 3.5 * tileStep, -2.5 * tileStep, false],
    ['pawn', -2.5 * tileStep, 2.5 * tileStep, true],
    ['pawn', 2.5 * tileStep, 1.5 * tileStep, false],
  ];
  perimeterDefs.forEach(([kind, x, z, isLightPiece]) => {
    const piece = buildPerimeterPiece(kind, isLightPiece ? allyIvoryMat : darkTileMat, goldMat);
    piece.position.set(x, 0.04, z);
    boardGroup.add(piece);
  });

  /* ---------- Hero 3D Knight & Jump Trajectory Ribbon ---------- */
  const heroKnight = buildHeroKnight(knightBodyMat, goldMat);
  const startPos = new Vector3(-2.5 * tileStep, 0.04, 2.5 * tileStep);
  const endPos = new Vector3(0, 0.04, 0);
  heroKnight.position.copy(startPos);
  boardGroup.add(heroKnight);

  // Sculpted golden jump arc trajectory preview / trail
  const arcSamples: Vector3[] = [];
  for (let i = 0; i <= 32; i += 1) {
    const t = i / 32;
    const x = MathUtils.lerp(startPos.x, endPos.x, t) + Math.sin(t * Math.PI) * 0.42;
    const z = MathUtils.lerp(startPos.z, endPos.z, t) - Math.sin(t * Math.PI) * 0.22;
    const y = 0.08 + Math.sin(t * Math.PI) * 2.65;
    arcSamples.push(new Vector3(x, y, z));
  }
  const jumpCurve = new CatmullRomCurve3(arcSamples);
  const arcGeo = new TubeGeometry(jumpCurve, 48, 0.024, 8, false);
  const arcMat = new MeshBasicMaterial({
    color: '#E5A93C',
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const jumpArcMesh = new Mesh(arcGeo, arcMat);
  boardGroup.add(jumpArcMesh);

  /* ---------- Expanding Impact Shockwave Rings ---------- */
  const shockGoldMat = new MeshBasicMaterial({
    color: '#D99B26',
    transparent: true,
    opacity: 0,
    side: DoubleSide,
    depthWrite: false,
  });
  const shockGold = new Mesh(new RingGeometry(0.45, 0.56, 64), shockGoldMat);
  shockGold.rotation.x = -Math.PI / 2;
  shockGold.position.y = 0.055;
  boardGroup.add(shockGold);

  const shockTealMat = new MeshBasicMaterial({
    color: '#0D9488',
    transparent: true,
    opacity: 0,
    side: DoubleSide,
    depthWrite: false,
  });
  const shockTeal = new Mesh(new RingGeometry(0.32, 0.4, 64), shockTealMat);
  shockTeal.rotation.x = -Math.PI / 2;
  shockTeal.position.y = 0.052;
  boardGroup.add(shockTeal);

  /* ---------- Golden Impact Sparks ---------- */
  const sparkCount = isMobile ? 60 : 120;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkDirs: Array<{ angle: number; speed: number; lift: number }> = [];
  const rand = mulberry32(64);
  for (let i = 0; i < sparkCount; i += 1) {
    sparkDirs.push({
      angle: rand() * Math.PI * 2,
      speed: 0.8 + rand() * 2.4,
      lift: 0.6 + rand() * 1.9,
    });
  }
  const sparkGeo = new BufferGeometry();
  sparkGeo.setAttribute('position', new BufferAttribute(sparkPositions, 3));
  const sparkMat = new PointsMaterial({
    color: '#D99B26',
    size: 0.085,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: AdditiveBlending,
    sizeAttenuation: true,
  });
  const sparks = new Points(sparkGeo, sparkMat);
  boardGroup.add(sparks);

  const lookTarget = new Vector3();
  const knightPos = new Vector3();

  const update = ({ progress, elapsed, width, height }: PinnedStageFrame) => {
    const aspect = width / height;
    const isPortrait = aspect < 1;

    // 1. Background warm sandstone → bright alabaster
    const bgMix = smootherstep(range01(progress, 0.35, 0.88));
    skyMat.uniforms.uMix.value = bgMix;

    // 2. Knight Jump Choreography (0.14 → 0.56)
    const jumpRaw = range01(progress, 0.14, 0.56);
    const jumpT = easeInOutCubic(jumpRaw);
    const impactPhase = range01(progress, 0.56, 0.94);

    if (jumpRaw <= 0) {
      knightPos.copy(startPos);
      // Poised anticipatory breathing before jump
      heroKnight.position.copy(startPos);
      heroKnight.rotation.set(0, -Math.PI * 0.25, 0);
      heroKnight.scale.set(1, 1 + Math.sin(elapsed * 2.6) * 0.018, 1);
    } else if (jumpRaw < 1) {
      jumpCurve.getPointAt(jumpT, knightPos);
      knightPos.y = Math.max(0.04, knightPos.y);
      heroKnight.position.copy(knightPos);
      // Dynamic mid-air pitch (rear back on takeoff, lean forward descending) + heroic spin to face viewer
      const pitch = Math.sin(jumpT * Math.PI * 2) * 0.22;
      const roll = Math.sin(jumpT * Math.PI) * -0.14;
      const yaw = MathUtils.lerp(-Math.PI * 0.25, Math.PI * 1.65, jumpT);
      heroKnight.rotation.set(pitch, yaw, roll);
      const stretch = 1 + Math.sin(jumpT * Math.PI) * 0.1;
      heroKnight.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    } else {
      heroKnight.position.copy(endPos);
      // Crisp elastic landing settle compression
      const settle = range01(progress, 0.56, 0.68);
      const squash = Math.sin(settle * Math.PI) * Math.exp(-settle * 3.5) * 0.16;
      heroKnight.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
      heroKnight.rotation.set(0, Math.PI * 1.65 + Math.sin(elapsed * 0.6) * 0.06, 0);
    }

    // 3. Jump trajectory ribbon visible while Knight is leaping
    const arcAlpha = Math.sin(jumpRaw * Math.PI) * 0.72;
    arcMat.opacity = arcAlpha;
    const drawCount = Math.floor(arcGeo.index!.count * jumpT);
    arcGeo.setDrawRange(0, jumpRaw > 0 && jumpRaw < 1 ? drawCount : 0);

    // 4. Center target beacon fades into warm landing glow
    const beaconPulse = 0.85 + Math.sin(elapsed * 3.2) * 0.15;
    targetRing.scale.setScalar(jumpRaw < 1 ? beaconPulse : 1.05);
    targetRingMat.opacity = jumpRaw < 1 ? 0.65 * (1 - jumpRaw * 0.35) : Math.max(0, 0.55 - impactPhase * 0.55);

    const impactFlash = Math.sin(Math.min(1, impactPhase * 2.2) * Math.PI);
    skyMat.uniforms.uImpact.value = impactFlash;
    impactLight.intensity = impactFlash * 5.2;
    centerTileGlowMat.opacity = impactPhase > 0 ? Math.max(0, 0.42 * (1 - impactPhase * 0.75)) : 0;

    // 5. Expanding 3D Shockwave Rings on Center Touchdown
    if (impactPhase > 0) {
      const wave1 = easeInOutCubic(range01(progress, 0.56, 0.86));
      shockGold.scale.setScalar(1 + wave1 * 7.8);
      shockGoldMat.opacity = Math.max(0, (1 - wave1) * 0.82);

      const wave2 = easeInOutCubic(range01(progress, 0.59, 0.9));
      shockTeal.scale.setScalar(1 + wave2 * 6.4);
      shockTealMat.opacity = Math.max(0, (1 - wave2) * 0.68);
    } else {
      shockGoldMat.opacity = 0;
      shockTealMat.opacity = 0;
    }

    // 6. Tactile 3D Radial Ripple across all 64 Chessboard Tiles
    const waveRadius = impactPhase * 5.8;
    for (let i = 0; i < tiles.length; i += 1) {
      const t = tiles[i];
      if (impactPhase > 0 && impactPhase < 0.95) {
        const deltaR = t.dist - waveRadius;
        const envelope = Math.exp(-deltaR * deltaR * 1.4) * (1 - impactPhase);
        t.mesh.position.y = Math.cos(deltaR * 3.8) * envelope * 0.15;
      } else {
        t.mesh.position.y = 0;
      }
    }

    // 7. Golden Impact Sparks Burst
    const sparkLife = range01(progress, 0.56, 0.88);
    if (sparkLife > 0 && sparkLife < 1) {
      const posAttr = sparkGeo.attributes.position as BufferAttribute;
      for (let i = 0; i < sparkCount; i += 1) {
        const d = sparkDirs[i];
        const r = sparkLife * d.speed * 1.65;
        const y = 0.12 + Math.sin(sparkLife * Math.PI) * d.lift;
        posAttr.setXYZ(i, Math.cos(d.angle) * r, y, Math.sin(d.angle) * r);
      }
      posAttr.needsUpdate = true;
      sparkMat.opacity = Math.sin(sparkLife * Math.PI) * 0.9;
    } else {
      sparkMat.opacity = 0;
    }

    // 8. Cinematic Camera Tracking: wide board → track leap → low-angle heroic frame opening space for reveal text
    const camPull = isPortrait ? 1.38 : 1;
    const camOrbit = easeInOutCubic(range01(progress, 0.0, 0.65));
    const camReveal = smootherstep(range01(progress, 0.58, 0.92));

    const startCamX = 4.6 * camPull;
    const startCamY = 4.2 * camPull;
    const startCamZ = 6.2 * camPull;

    const midCamX = 2.6 * camPull;
    const midCamY = 3.1 * camPull;
    const midCamZ = 5.4 * camPull;

    const endCamX = 0.0;
    const endCamY = 1.85 * camPull;
    const endCamZ = 5.65 * camPull;

    let cx = MathUtils.lerp(startCamX, midCamX, camOrbit);
    let cy = MathUtils.lerp(startCamY, midCamY, camOrbit);
    let cz = MathUtils.lerp(startCamZ, midCamZ, camOrbit);

    cx = MathUtils.lerp(cx, endCamX, camReveal);
    cy = MathUtils.lerp(cy, endCamY, camReveal);
    cz = MathUtils.lerp(cz, endCamZ, camReveal);

    // Subtle tactile impact tremor right at landing (0.56 → 0.62)
    const shake = Math.sin(range01(progress, 0.56, 0.62) * Math.PI) * 0.05;
    camera.position.set(
      cx + Math.sin(elapsed * 42) * shake,
      cy + Math.cos(elapsed * 37) * shake,
      cz,
    );

    // Shift lookAt slightly upward during the final reveal so Knight sits cleanly in lower-center below text
    const focusX = MathUtils.lerp(knightPos.x * 0.35, 0, camReveal);
    const focusY = MathUtils.lerp(0.35 + knightPos.y * 0.35, 0.92, camReveal);
    const focusZ = MathUtils.lerp(knightPos.z * 0.35, 0, camReveal);
    lookTarget.set(focusX, focusY, focusZ);
    camera.lookAt(lookTarget);

    // Subtle board float breathing
    boardGroup.position.y = Math.sin(elapsed * 0.7) * 0.03 - camReveal * 0.35;
  };

  const dispose = () => {
    disposeObjectTree(scene);
    envTexture.dispose();
  };

  return { scene, camera, update, dispose };
}
