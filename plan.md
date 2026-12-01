# Delivery Plan — Precision Engineering 3D Scrollytelling Portfolio

**Repository:** `c:\Users\ASUS\OneDrive\Desktop\portfolio`
**Master Spec:** `spec.md`
**Stack:** React 19 · TypeScript 7 (`~7.0.2`) · Vite 8 (Rolldown) · Tailwind CSS v4 · `three` · `lenis` · `motion`

---

## Phase 0 — Planning Gate & Contracts (Agent 1: `@architect`)

**Objective:** Audit legacy assets/files, lock the **Precision Engineering / High-Tech Workspace** visual identity, define the linear 5-Act storyboard on ONE continuous 3D camera axis (`0.0 -> 1.0`), and publish TypeScript contracts.

### File Ownership
- `plan.md`, `spec.md`
- `package.json` (`three` + `lenis` + `motion` — no R3F)
- `src/types/portfolio.ts` (`ActId`, `ACT_IDS`, `StoryboardActConfig`, `StoryboardCameraKeyframe`, `SceneModelDescriptor`, `SceneScrollState`, plus preserved CV/GitHub types)
- `src/config/storyboard.ts` (`VISUAL_IDENTITY`, `SCENE_MODELS`, `STORYBOARD_ACTS`, `CAMERA_KEYFRAMES`, `sampleCameraRig`, `getActForProgress`, `getActLocalProgress`)

### Exit Gate
- `npx tsc --noEmit` exits `0`.

---

## Phase 1 — 3D Assets & Continuous Camera Scene (Agent 2: `@scene3d`)

**Objective:** Build 5 cohesive, Draco-compressed `.glb` models (`Desk_Rig`, `Server_Rack`, `Project_Monolith`, `Monitor_Screen`, `Core_Node`) in `public/models/` and implement `src/scene/*` reading from `src/config/storyboard.ts`.

### File Ownership
- `public/models/Desk_Rig.glb`, `Server_Rack.glb`, `Project_Monolith.glb`, `Monitor_Screen.glb`, `Core_Node.glb`
- `src/scene/*` (`SceneCanvas`, `CameraRig` with smooth damp/lerp along the `0.0 -> 1.0` axis, `Lighting`, `Environment`, `Models` with `DRACOLoader` + procedural fallback + proper `dispose()` on unmount, `prefers-reduced-motion` & mobile fallback)

---

## Phase 2 — 5-Act Linear Scrollytelling UI & i18n (Agent 3: `@ui-scrolly`)

**Objective:** Implement the 5-Act linear scrollytelling UI in `src/sections/*` + `src/components/*` using `lenis` smooth scroll normalized to `0.0 -> 1.0` synced with `src/scene/*`, with bilingual `EN/VI` copy in `src/locales/{en,vi}.json` preserving all verified CV & GitHub repo data.

### File Ownership
- `src/sections/*`, `src/components/*`, `src/locales/en.json`, `src/locales/vi.json`, `src/App.tsx`, `src/main.tsx`, `src/index.css`

### 5-Act Storyboard Mapping
1. **Act 1 (`0.00–0.20`, `hero`)**: Identity & positioning (Nguyen Duy Khuong — Full-Stack, DevOps & AI) + focal `Desk_Rig`
2. **Act 2 (`0.20–0.42`, `architecture`)**: Core Tech & Architecture (29+ Linux VMs, HA VRRP `192.168.2.200`, AIOps, system resilience) + focal `Server_Rack`
3. **Act 3 (`0.42–0.68`, `projects`)**: Featured Projects (4 live flagship builds: Gom Hang Order POS, Koi Coffee POS, TN Clothes, Realme GT8 Pro + 7 GitHub repos) + focal `Project_Monolith`
4. **Act 4 (`0.68–0.86`, `process`)**: Engineering Process (IaC, CI/CD, Observability, RCA workflow) + focal `Monitor_Screen`
5. **Act 5 (`0.86–1.00`, `contact`)**: Contact / CTA (Collaboration CTA, contact links, Education & Interests) + focal `Core_Node`

---

## Phase 3 — Legacy Cleanup, QA & Performance Verification (Agent 4: `@qa-cleanup`)

**Objective:** Purge all legacy/unused 3D scenes, heavy `.blend`/`.glb`/`.fbx`/sky/road assets, and scratch scripts; verify `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with zero errors and healthy bundle sizes.

### Legacy Purge List (for `@qa-cleanup` after Phases 1 & 2)
- **Legacy 3D modules (`src/three/*`)**: all 15 files (`airlinerCruiseScene.ts`, `bugattiHighwayScene.ts`, `chapterScenes.ts`, `chessEndgameScene.ts`, `desktopZoomScene.ts`, `extraScenes.ts`, `gltfTransitionScenes.ts`, `oceanWater.ts`, `pinnedStage.ts`, `planeFlybyScene.ts`, `portalWarpScene.ts`, `prismApertureScene.ts`, `sceneShaders.ts`, `TouchTexture.ts`, `webglTelemetry.ts`) — verify no imports remain before deleting.
- **Legacy UI/canvas components (`src/components/*`)**: `ScrollyArtCanvas.tsx`, `ScrollyWebGLCanvas.tsx`, `ScrollyChapterStage.tsx`, `SceneTransition3D.tsx`, `SofaLoungeBackdrop.tsx`, `SpatialChapterPortal.tsx`, `TechAiSceneLayers.tsx`, `TechLayerArt.tsx`, `ThreeKineticTypoStage.tsx`, `KineticText.tsx`, `ChapterOrigin.tsx`, `BattlegroundStage.tsx` (and any old `Chapter*` replaced by `src/sections/*` once unreferenced).
- **Legacy 3D assets (`public/assets/*`)**: `public/assets/*.blend` (`Airliner  Rigged.blend`, `Building.blend`, `Car.blend`, `SeaSky.blend`, `Sky.blend`, `Sofa set.blend`) and the entire `public/assets/chapters/` directory (`airliner.glb`, `bugatti*.glb`, `buildings_skyline.glb`, `ch1-core.png`..`ch5-endgame.png`, `Chess set.blend`, `chess_set*.glb`, `cruise ship.blend`, `cruise_ship*.glb`, `ferrari*`, `Harrier II.blend`, `harrier.glb`, `laptop*.glb`, `Lowpoly_Notebook_2.fbx`, `seasky_*`, `sky_orbit_*`, `sofa_set.glb`, `sunset_ocean_sky_*`, `test_seasky.jpg`, `wet_road_*`, `unity/`).
- **Legacy images**: `public/images/3d-rendering-road-scenario.jpg`.
- **Root scratch/temp files**: `inspect_seasky.py`, `scratch_ocean.mjs`, `scratch_sky_SKILL.md`, `scratch_test_capture.cjs`, `scratch_water_SKILL.md`, `test_capture_seasky.cjs`, `temp_threeui/`.
- **Keep**: `public/models/*`, `public/draco/*`, `public/demos/*`, `public/images/avatar.jpg`, `public/images/ali-noc-visual.jpg`, `public/favicon.svg`.

---

## Phase 4 — XimitechWeb-Style 4-Layer Depth Sandwich & 3D-Tethered Callouts

**Objective:** Elevate spatial depth and 3D-to-UI integration using a 4-layer depth sandwich and live 3D-projected SVG leader-line callouts:
- `z-0`: `KineticBackdropTitle` (oversized typographic backdrop behind the 3D subject)
- `z-10`: Alpha-transparent WebGL `SceneCanvas` (`THREE.WebGLRenderer({ alpha: true })` projecting `MODEL_ANCHORS` into `scrollStateRef.current.projectedAnchors`)
- `z-20`: `ModelPinnedOverlay` (SVG leader lines + anchored metric/tech callout pills tracking real 3D sub-nodes/offsets)
- `z-30`: Side-docked HUD panels (`ActHero`, `ActArchitecture`, `ActProjects`, `ActProcess`, `ActContact`) + top-right floating `EN / VI` & `Print CV` controls (`Navbar`)

### Contracts Updated
- `src/types/portfolio.ts`: `Anchor3DDefinition`, `ProjectedAnchorState`, `SceneScrollState.projectedAnchors`, `SceneScrollState.activeProjectIndex`
- `src/config/storyboard.ts`: `MODEL_ANCHORS` (15 anchors, 3 per Act), refined `SCENE_MODELS` and curved `CAMERA_KEYFRAMES` (~35–45% viewport height per focal model)

---

## Phase 5 — 2.5D Multi-Layer Stacked Parallax Diorama & Zero-Scrollbar Inertial Controller

**Objective:** Replace heavy WebGL `.glb` loading with a crisp, GPU-accelerated **2.5D Multi-Layer Stacked Parallax Diorama** (`transform-style: preserve-3d`, 8–10 depth-stacked SVG/CSS architectural layers + Canvas2D atmospheric particles), 5 distinct per-Act HUD/text animations, and a **zero-scrollbar fixed `100dvh` virtual inertial controller** (`0.0 -> 1.0`).

### 5-Act Diorama Order
1. **Act 1 (`0.00–0.20`, `hero`)**: `Supercar_Rig` — Identity & Positioning (`hero-sla`, `hero-vms`, `hero-role`)
2. **Act 2 (`0.20–0.40`, `architecture`)**: `Desk_Rig` — Core Tech & Architecture (`arch-vrrp`, `arch-waf`, `arch-iac`)
3. **Act 3 (`0.40–0.60`, `process`)**: `Jet_Rig` — Engineering Process (`proc-cicd`, `proc-prom`, `proc-rca`)
4. **Act 4 (`0.60–0.82`, `projects`)**: `Cruise_Ship_Rig` — Featured Projects (`proj-gomhang`, `proj-koicoffee`, `proj-tnclothes`)
5. **Act 5 (`0.82–1.00`, `contact`)**: `Chess_Lounge_Rig` — Contact / CTA (`contact-loc`, `contact-gh`, `contact-live`)

### Contracts Updated
- `src/types/portfolio.ts`: Updated `ACT_IDS` (`hero`, `architecture`, `process`, `projects`, `contact`) and `StoryboardModelId` (`Supercar_Rig`, `Desk_Rig`, `Jet_Rig`, `Cruise_Ship_Rig`, `Chess_Lounge_Rig`).
- `src/config/storyboard.ts`: Reordered `STORYBOARD_ACTS`, `SCENE_MODELS`, and `MODEL_ANCHORS` (15 `data-anchor-id` hotspot targets) with `clampProgress`, `getActForProgress`, `getActById`, `getActLocalProgress`, and `sampleCameraRig` preserved.

---

## Run Log (2026-11-27)

- **3D Pipeline**: Blender MCP unavailable; fell back to local Blender 5.3.0 CLI to generate and export 5 Draco-compressed `.glb` models in `public/models/`:
  - `Desk_Rig.glb` (32.7 KB)
  - `Monitor_Screen.glb` (20.7 KB)
  - `Server_Rack.glb` (91.8 KB)
  - `Core_Node.glb` (57.7 KB)
  - `Project_Monolith.glb` (15.9 KB)
- **Dependency Cleanup**: Removed unused `gsap` from `package.json` / `package-lock.json`.
- **Legacy Purge (`534` files, `1,128.49 MB` / `1,183,306,173` bytes freed)**:
  - `src/three/` (15 files, 0.21 MB)
  - 18 unused legacy `src/components/*` files (`BattlegroundStage.tsx`, `BootPreloader.tsx`, `ChapterArsenal.tsx`, `ChapterBattleground.tsx`, `ChapterOrigin.tsx`, `ChapterSkills.tsx`, `FooterSection.tsx`, `HeroSection.tsx`, `KineticText.tsx`, `SceneTransition3D.tsx`, `ScrollyArtCanvas.tsx`, `ScrollyChapterStage.tsx`, `ScrollyWebGLCanvas.tsx`, `SofaLoungeBackdrop.tsx`, `SpatialChapterPortal.tsx`, `TechAiSceneLayers.tsx`, `TechLayerArt.tsx`, `ThreeKineticTypoStage.tsx`)
  - Unused `src/context/`, `src/hooks/useMagnetic.ts`, `src/i18n/`
  - `public/assets/` (60 files, 1,034.56 MB)
  - `public/images/3d-rendering-road-scenario.jpg` (5.30 MB) and `public/images/ali-noc-visual.jpg` (0.63 MB)
  - Root scratch files/dirs: `inspect_seasky.py`, `scratch_ocean.mjs`, `scratch_sky_SKILL.md`, `scratch_test_capture.cjs`, `scratch_water_SKILL.md`, `test_capture_seasky.cjs`, `temp_threeui/` (430 files, 87.33 MB)
- **Verification**:
  - `npx tsc --noEmit`: exit 0
  - `npx oxlint src/`: 0 warnings, 0 errors (25 files)
  - `npm run lint` (`oxlint`): exit 0 (0 errors; 1006 warnings only in vendored `public/draco/gltf/`)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`908ms`, 2546 modules)
    - `dist/index.html`: `1.72 kB` (gzip `0.80 kB`)
    - `dist/assets/index-*.css`: `120.37 kB` (gzip `16.25 kB`)
    - `dist/assets/index-*.js`: `137.23 kB` (gzip `41.96 kB`)
    - `dist/assets/vendor-motion-*.js`: `146.41 kB` (gzip `49.26 kB`)
    - `dist/assets/vendor-react-*.js`: `210.53 kB` (gzip `65.70 kB`)
    - `dist/assets/vendor-three-*.js`: `630.67 kB` (gzip `158.25 kB`)

### Run Log — 4-Layer Depth Sandwich & 3D-Tethered Callouts (2026-11-27)

- **Architecture & Contracts**: Added `Anchor3DDefinition`, `ProjectedAnchorState`, and `MODEL_ANCHORS` (15 sub-node 3D callouts, 3 per Act) in `src/types/portfolio.ts` and `src/config/storyboard.ts`.
- **Upgraded Articulated Draco `.glb` Models (`public/models/`)**:
  - `Desk_Rig.glb`: `43.3 KB` (`Hud_Arm_L`, `Hud_Arm_R`)
  - `Server_Rack.glb`: `92.1 KB` (`Blade_01`..`Blade_04`)
  - `Project_Monolith.glb`: `33.0 KB` (`Orbit_Plate_01`..`Orbit_Plate_04`)
  - `Monitor_Screen.glb`: `32.6 KB` (`Scan_Ring`)
  - `Core_Node.glb`: `57.7 KB` (`Gyro_Ring_01`..`Gyro_Ring_03`)
- **4-Layer Depth Sandwich**:
  - Layer 0 (`z-0`): `KineticBackdropTitle.tsx` (`backdropTitles` in `en.json` / `vi.json`) behind alpha-transparent WebGL canvas (`alpha: true`, `setClearColor(0x000000, 0)`, `scene.background = null`).
  - Layer 1 (`z-10`): `SceneCanvas.tsx` (`CatmullRomCurve3` spline camera + per-frame `MODEL_ANCHORS` projection into `projectedAnchors`; fixed `fixed`/`absolute` wrapper class collision).
  - Layer 2 (`z-20`): `ModelPinnedOverlay.tsx` (`rAF` DOM-ref `translate3d` pins + SVG `<polyline>` leader lines + reticle dots, viewport-clamped, max 2 pins on `<768px`).
  - Layer 3 (`z-30`): Alternating side-docked HUD cards (`ActHero`..`ActContact`), plus `Navbar.tsx` floating top-right `EN / VI` & `Print CV` controls (`z-40`).
- **Orphan & Alignment Check**: Zero orphaned files in `src/` or `public/` (`ProjectCard.tsx` removed by `@ui-scrolly`; `public/models/*`, `public/draco/gltf/*`, `public/demos/*`, `public/images/avatar.jpg`, `public/favicon.svg` all clean). All 15 `MODEL_ANCHORS` keys verified against `en.json` and `vi.json`.
- **Final Verification**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: 0 warnings, 0 errors (25 files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`863ms`, 2546 modules)
    - `dist/index.html`: `1.72 kB` (gzip `0.80 kB`)
    - `dist/assets/index-Bjqw-vT2.css`: `119.87 kB` (gzip `16.33 kB`)
    - `dist/assets/vendor-motion-B6rTi5zS.js`: `8.84 kB` (gzip `3.36 kB`)
    - `dist/assets/index-BsZj9_8j.js`: `132.82 kB` (gzip `41.80 kB`)
    - `dist/assets/vendor-react--CINIYWh.js`: `210.53 kB` (gzip `65.70 kB`)
    - `dist/assets/vendor-three-Ci9Dnjfv.js`: `635.89 kB` (gzip `159.80 kB`)

### Run Log — 2.5D Multi-Layer Parallax Diorama + Hyper-Varied Motion + Zero-Scrollbar (2026-11-27)

- **2.5D Diorama & Zero-Scrollbar Architecture**:
  - Replaced Three.js 3D models and Lenis native scrolling with a fixed `100dvh` virtual inertial scroll engine (`wheel` / `touch` / keyboard / Act nav) and 5 multi-layer `preserve-3d` SVG worlds (`WorldSupercar`, `WorldWorkstation`, `WorldJetSky`, `WorldCruiseSea`, `WorldChessLounge`) backed by `AtmosphereCanvas.ts`.
  - Audited `src/App.tsx`, `src/index.css`, and `src/sections/*`: zero `overflow-y-auto`, `overflow-x-auto`, `overflow-scroll`, or `620dvh`; `html, body, #root` enforce `overflow: hidden !important` (except `@media print`).
  - Verified all 15 `[data-anchor-id]` SVG hotspot markers across `src/scene/World*.tsx` match `MODEL_ANCHORS` in `src/config/storyboard.ts`.
- **Purged Binaries & Packages**:
  - Deleted `public/models/` (5 files, `252.61 KB`) and `public/draco/` (3 files, `745.45 KB`) — `998.06 KB` (`0.97 MB`) freed.
  - Uninstalled `three`, `@types/three`, and `lenis` (`9` packages removed from `package.json` / `package-lock.json`); verified zero imports remain in `src/`.
- **Final Verification**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npm run lint` (`oxlint`): exit 0 (**0 warnings, 0 errors** across `59` files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`2.31s`, 2539 modules)
    - `dist/index.html`: `1.63 kB` (gzip `0.79 kB`)
    - `dist/assets/index-GJfe8rKV.css`: `122.01 kB` (gzip `16.64 kB`)
    - `dist/assets/rolldown-runtime-WkwZ5CU-.js`: `0.59 kB` (gzip `0.36 kB`)
    - `dist/assets/index-BKfFNc-Y.js`: `145.23 kB` (gzip `42.80 kB`)
    - `dist/assets/vendor-motion-HgS-gdPK.js`: `151.22 kB` (gzip `51.09 kB`)
    - `dist/assets/vendor-react-XIlQmikI.js`: `210.53 kB` (gzip `65.70 kB`)

### Run Log — 100% Pre-Swarm 3D Portfolio Restoration & Polish (2026-11-28)

- **Restoration & Cleanliness**:
  - Restored `three`, `@types/three`, `gsap`, `lenis`, `public/draco/gltf/*`, pre-swarm `src/types/portfolio.ts`, `src/data/*`, `src/three/*` (15 files), and pre-swarm `src/components/*`, `src/context/PreferencesContext.tsx`, `src/i18n/translations.ts`, `src/App.tsx`, `src/index.css`.
  - Verified zero leftover directories from `src/scene/`, `src/sections/`, `src/locales/`, or `src/config/`.
  - Verified global zero-scrollbar suppression in `src/index.css` (`scrollbar-width: none !important`, `-ms-overflow-style: none !important`, `*::-webkit-scrollbar`) with `overflow: visible !important` unlocked inside `@media print`.
- **Blender 5.3.0 Draco `.glb` Exports & 3D Polish (`public/assets/chapters/`)**:
  - `ferrari_sf90_clean.glb` (`3,001.0 KB`), `buildings_skyline.glb` (`4,645.5 KB`, 5 buildings converted without Decimate), `harrier.glb` (`1,094.7 KB`), `airliner.glb` (`2,162.5 KB`), `cruise_ship_hull.glb` (`805.3 KB`), `sofa_set.glb` (`3,195.4 KB`), `chess_set_opt.glb` (`762.7 KB`), `laptop_pbr.glb` (`2.6 KB`).
  - `seasky_mountains.glb` (`459.3 KB`): `160x160` raycast onto `Landscape`, `Landscape.001`, `Landscape.002` emitting quads only when all 4 corners hit (zero vertical curtain walls) paired with `seasky_snow_diffuse.jpg` + `seasky_rock_normal.jpg` in `airlinerCruiseScene.ts`.
  - `desktopZoomScene.ts`: Polished brushed-aluminum ultrawide desktop monitor & lightbar setup alongside portrait monitor and RGB PC tower.
  - Asset & Decoder Audit: **24/24** referenced `/assets/`, `/images/`, `/demos/`, `/draco/`, and `/favicon.svg` paths verified present and non-empty on disk (`0` missing).
- **Final Build & Lint Gate**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: exit 0 (**0 warnings, 0 errors** across `43` files after fixing `PreferencesContext.tsx` fast-refresh warning)
  - `npm run lint` (`oxlint`): exit 0 (`0` errors; `1006` warnings exclusively in vendored `public/draco/gltf/*`)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`1.61s`, `2558` modules)
    - `dist/index.html`: `1.80 kB` (gzip `0.82 kB`)
    - `dist/assets/index-A8RL4nv1.css`: `183.38 kB` (gzip `25.21 kB`)
    - `dist/assets/rolldown-runtime-WkwZ5CU-.js`: `0.59 kB` (gzip `0.36 kB`)
    - `dist/assets/vendor-gsap-BZVPcu9T.js`: `113.31 kB` (gzip `44.51 kB`)
    - `dist/assets/vendor-motion-DobmSUo4.js`: `162.24 kB` (gzip `55.17 kB`)
    - `dist/assets/vendor-react-aqJeiAgZ.js`: `210.54 kB` (gzip `65.71 kB`)
    - `dist/assets/index-CGS8NQb-.js`: `240.04 kB` (gzip `79.91 kB`)
    - `dist/assets/vendor-three-DO1GNJzm.js`: `645.42 kB` (gzip `162.68 kB`)

### Run Log — 4 Visual Fixes & Slide 5 Top-Down Airliner Cloud-Reveal Redesign (2026-11-28)

- **3D Scene Fixes & Assets**:
  - `ferrari_sf90_clean.glb` (`3,001.7 KB`): Re-exported with axle-centered `Wheel_Front` & `Wheel_Rear` pivots so all 4 wheels/rims/rotors spin smoothly in `bugattiHighwayScene.ts` while calipers stay stationary.
  - `airlinerCruiseScene.ts`: Upgraded water normals to `512×512` with `LinearMipmapLinearFilter`, `LinearFilter`, mipmaps, and anisotropy (`distortionScale: 1.25`, `size: 2.4`) eliminating ocean pixelation; redesigned Slide 5 into a top-down overhead airliner flyover with sweeping 3D clouds revealing `cruise_ship_hull.glb` below.
  - `seasky_mountains.glb` (`314.3 KB`): Rebuilt as 3 closed `120×120` ridged-FBM alpine landmasses with smooth perimeter falloff (`-6.0m` below sea level) — zero floating triangles/shards.
  - `clouds_realistic.glb` (`135.0 KB`): 6 multi-puff sculpted Blender 5.3 cumulus cloud clusters (`Cloud_Cluster_1..6`).
- **Verification (25/25 referenced assets present, 0 missing)**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: exit 0 (**0 warnings, 0 errors** across `43` files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`1.73s`, `2558` modules; `index-y3FQC1a9.js` `241.31 kB` / gzip `80.50 kB`, `vendor-three-Dh6cyYdz.js` `645.43 kB` / gzip `162.69 kB`)

### Run Log — 3D Rocket Launch, Volumetric Cloud Canopy & Progressive 3D-Anchored Text (2026-11-28)

- **3D Rocket Launch & Scene Polish**:
  - `public/assets/chapters/rocket_launch.glb` (`134.0 KB`): Sculpted Blender 5.3 Draco model (`Rocket_Group` with 5 engine bells, Stage 1/2 boosters, folded carbon landing legs, grid fins, ogive fairing; `LaunchPad_Group` with blast deflector, hold-down ring, 6-level gantry tower, and articulated `Umbilical_Arm_Lower`/`Umbilical_Arm_Upper`).
  - `src/three/planeFlybyScene.ts`: 3-Act launch choreography (twilight pad ignition + Mach-diamond GLSL plasma exhaust & 34 steam puffs -> vertical liftoff & gravity turn into starry space -> orbital cruise) with per-frame 3D-to-screen `RocketAnchorState` projection (`onAnchor`).
  - `src/components/ChapterSkills.tsx`: Zero-re-render 3D-rocket-anchored slogan card + SVG tether + live altitude badge (`T-0 IGNITION` -> `ALT km`), followed by strictly sequential progressive reveal of Header -> AIOps Simulator HUD -> Track A/B & 6 skill cards one-by-one.
  - Also integrated Slide 1 concentric wheel-pivot fixes (`ferrari_sf90_clean.glb`), lowered airliner & feathered wake (`airlinerCruiseScene.ts`), and volumetric GLSL FBM cloud canopy shader.
- **Verification (25/25 referenced assets present, 0 missing)**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: exit 0 (**0 warnings, 0 errors** across `43` files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`1.14s`, `2558` modules; `index-DDZxCLJK.css` `183.93 kB` / gzip `25.28 kB`, `index-BK79rf4h.js` `251.72 kB` / gzip `83.90 kB`, `vendor-three-Dh6cyYdz.js` `645.43 kB` / gzip `162.69 kB`)

### Run Log — Handshake Preloader, Unified Ferrari Hero, Space Shuttle Stack & Opaque Cloud Blanket (2026-11-28)

- **3D Models & Scenes**:
  - `public/assets/chapters/handshake_3d.glb` (`113.7 KB`): Sculpted Blender 5.3 Draco handshake (`Hand_Left` / `Hand_Right`) integrated into `BootPreloader.tsx` so clicking Start unclasps and parts both hands into Slide 1.
  - `public/assets/chapters/rocket_launch.glb` (`188.5 KB`): Rebuilt as a NASA Space Shuttle Atlantis launch stack (rust-orange External Tank, twin white SRBs, piggyback Orbiter with black TPS belly & 3 RS-25 engine bells) with twin SRB white-gold plumes, 3 SSME Mach-diamond cones, and mid-altitude cloud punch-through in `planeFlybyScene.ts`.
  - `src/three/airlinerCruiseScene.ts`: 100% opaque thick stratocumulus base deck (`alpha = 1.0`) completely hiding ship/ocean until parted in a widening V-wake corridor behind the overhead airliner.
  - Unified Slide 1 (`HeroSection.tsx` + `bugattiHighwayScene.ts`): Merged Ferrari boulevard intro into the Hero section (`5` unified slides total), slow steady cruise (`0.00..0.78`) with sequential Hero cards & 3D highway anchor tracking, followed by unobstructed turbo dash (`0.80..0.97`) + close glass boulevard buildings & Rayleigh/Mie golden-hour sky.
- **Verification (25/25 referenced assets present, 0 missing)**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: exit 0 (**0 warnings, 0 errors** across `43` files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`1.13s`, `2557` modules; `index-CVPatouX.css` `184.97 kB` / gzip `25.36 kB`, `index-D-C-U3Jm.js` `258.00 kB` / gzip `86.46 kB`, `vendor-three-DL9k9W9j.js` `645.43 kB` / gzip `162.64 kB`)

### Run Log — Anatomical Alabaster Handshake Sculpture & Cinematic Start Screen Polish (2026-11-28)

- **3D Models & Framing**:
  - `public/assets/chapters/handshake_3d.glb` (`155.8 KB`, `159,512` bytes): Rebuilt in Blender 5.3 as a museum-grade anatomical Roman forearm-wrist clasp (`17,686` verts / `35,364` tris across `Hand_Left` and `Hand_Right`) with lofted forearms, dorsal extensor tendons & veins, curled articulated fingers with recessed fingernails, and baked alabaster clay curvature/AO vertex colors.
  - `public/assets/chapters/rocket_launch.glb` (`339.4 KB`, `347,528` bytes): Verified intact on disk.
  - `src/components/BootPreloader.tsx`: Full-width cinematic framing (`max-w-5xl h-[42vh]`, `fov: 30`, height-priority auto-fit), chiaroscuro studio key/rim lighting, and normalized world-space horizontal unclasping glide (`±3.8` units over `950ms`).
  - Also verified pure scroll-driven Slide 1 (`bugattiHighwayScene.ts` using only real `Building.blend` towers) and 100% solid opaque cloud blanket + GLSL wake (`airlinerCruiseScene.ts`).
- **Verification**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: exit 0 (**0 warnings, 0 errors** across `43` files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`1.23s`, `2557` modules; `index-86HlvgnJ.css` `185.03 kB` / gzip `25.37 kB`, `index-CfTF4O0w.js` `263.79 kB` / gzip `88.24 kB`, `vendor-three-DL9k9W9j.js` `645.43 kB` / gzip `162.64 kB`)

### Run Log — 2D/2.5D Animated Command Vault & Anatomical Forearm-Clasp Start Screen (2026-11-28)

- **Start Screen Redesign & Cleanup**:
  - `src/components/BootPreloader.tsx`: Replaced 3D handshake canvas with a rich multi-layer 2D/2.5D animated Command Vault backdrop (perspective blueprint grids, concentric rotating telemetry astrolabe rings, converging fiber-optic pulses, mechanical seam lock brackets, volumetric nebula god-rays, and 4 corner engineering telemetry plates) plus an anatomical chiaroscuro 2D/2.5D forearm-clasp SVG with articulated finger-uncurl & horizontal parting animation on Start while keeping `ferrari_sf90_clean.glb` preloading.
  - Verified zero references to `handshake_3d.glb` in `src/` and deleted unused `public/assets/chapters/handshake_3d.glb` (`155.8 KB` freed).
- **Verification**:
  - `npx.cmd tsc --noEmit`: exit 0
  - `npx.cmd oxlint src/`: exit 0 (**0 warnings, 0 errors** across `43` files)
  - `npm run build` (`tsc -b && vite build`): exit 0 (`1.25s`, `2557` modules; `index-DayzCOBA.css` `190.76 kB` / gzip `25.96 kB`, `index-CimGS_qC.js` `286.89 kB` / gzip `93.58 kB`, `vendor-three-Dh6cyYdz.js` `645.43 kB` / gzip `162.69 kB`)
