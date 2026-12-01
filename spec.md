# Technical Specification — Precision Engineering 3D Scrollytelling Portfolio

**Owner:** Nguyen Duy Khuong (`Junior Developer / DevOps`)
**Repository:** `c:\Users\ASUS\OneDrive\Desktop\portfolio`
**Stack:** React 19 · TypeScript 7 (`~7.0.2`) · Vite 8 (Rolldown) · Tailwind CSS v4 · `three` · `lenis` · `motion` (no R3F)

---

## 1. Visual Identity — Precision Engineering / High-Tech Workspace

The application operates in a unified **Light-Studio Precision Engineering** aesthetic across both the WebGL 3D workspace and the foreground typography/glass UI:

- **Color Palette (`VISUAL_IDENTITY.palette` in `src/config/storyboard.ts`):**
  - Canvas: `#F6F7FB`
  - Surface / Elevated / Muted: `#FFFFFF` / `#EEF2F7` / `#E2E8F0`
  - Ink Primary / Secondary / Muted: `#0F172A` / `#334155` / `#475569`
  - Accent Primary (Precision Teal): `#0F766E`
  - Accent Secondary (Telemetry Cobalt): `#2563EB`
  - Accent Signal (Amber Alert): `#B45309`
  - Hairline Borders: `rgba(15, 23, 42, 0.11)` / `rgba(15, 23, 42, 0.22)`
- **PBR Lighting (`VISUAL_IDENTITY.lighting`):**
  - `THREE.FogExp2(0xF6F7FB, 0.026)` blending seamlessly into `--color-canvas`
  - `HemisphereLight(0xF8FAFC, 0xCBD5E1, 1.4)` + Key `DirectionalLight(0xFFFFFF, 2.1)` + Rim `DirectionalLight(0xE0F2FE, 1.15)` + Teal Fill `0x0F766E`
  - ACES Filmic tone mapping (`exposure: 1.08`), clean anodized aluminum / brushed slate / translucent glass PBR materials
- **Typography (`VISUAL_IDENTITY.typography`):**
  - Sans: `"Be Vietnam Pro"` (full EN/VI diacritic support)
  - Mono: `"JetBrains Mono"` (metrics, terminal telemetry, act indices)

---

## 2. Linear 5-Act Storyboard & 2.5D Multi-Layer Diorama (`0.0 -> 1.0`)

Scroll progress is driven by a **zero-scrollbar fixed `100dvh` virtual inertial controller** (normalizing wheel, touch, and keyboard input to `0.0 -> 1.0` with exponential damping and zero native scrollbars), orchestrating 5 distinct 2.5D `preserve-3d` diorama worlds (8–10 depth-stacked SVG/CSS layers + Canvas2D atmospheric particles) and 5 distinct per-Act HUD/text animations:

| Act | Range | ID | Diorama Rig | Camera Pos → Target | Content Focus |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `0.00–0.20` | `hero` | `Supercar_Rig` | `[0.15, 1.05, 10.1]` → `[0.45, 0.15, 6.2]` | Identity & positioning (Nguyen Duy Khuong — Full-Stack, DevOps & AI), Role Lens, KPI counters |
| **2** | `0.20–0.40` | `architecture` | `Desk_Rig` | `[-0.25, 1.0, 2.5]` → `[-0.55, 0.18, -1.5]` | Core Tech & Architecture: 29+ Linux VMs, HA VRRP (`192.168.2.200`), AIOps, system resilience |
| **3** | `0.40–0.60` | `process` | `Jet_Rig` | `[0.25, 0.95, -5.7]` → `[0.5, 0.18, -9.8]` | Engineering Process: IaC (Ansible), CI/CD (GitLab), Observability (Prometheus/Grafana/ELK), Gemini AIOps RCA (`30m → <10s`) |
| **4** | `0.60–0.82` | `projects` | `Cruise_Ship_Rig` | `[-0.2, 0.9, -13.2]` → `[-0.45, 0.2, -17.2]` | Featured Projects: 4 live flagship builds (Gom Hang Order POS, Koi Coffee POS, TN Clothes, Realme GT8 Pro) + 7 GitHub repos |
| **5** | `0.82–1.00` | `contact` | `Chess_Lounge_Rig` | `[0.0, 0.85, -20.5]` → `[0.0, 0.22, -24.5]` | Contact / CTA: Collaboration CTA, contact links, Education & Interests |

---

## 3. 4-Layer Depth Sandwich & 2.5D Hotspot Projection Architecture

To achieve spatial depth where typography, 2.5D layered hardware/worlds, and telemetry callouts coexist without occluding one another:

1. **Layer `z-0` — `KineticBackdropTitle`**: Oversized, low-contrast precision typography anchored behind the 2.5D diorama, reacting smoothly to `actProgress` (`transform`, `opacity`).
2. **Layer `z-10` — 2.5D Multi-Layer Parallax Diorama (`SceneCanvas`)**: `transform-style: preserve-3d` stage rendering 8–10 depth-stacked vector/CSS layers per Act plus a lightweight Canvas2D atmospheric layer (rain/sparks/wind/water/dust). Each frame, `SceneCanvas` reads `getBoundingClientRect()` of `[data-anchor-id]` SVG hotspot elements inside the active 2.5D world and writes `ProjectedAnchorState` (`x`, `y`, `visible`, `opacity`) into `scrollStateRef.current.projectedAnchors` with zero React re-renders.
3. **Layer `z-20` — `ModelPinnedOverlay`**: Fixed `pointer-events-none` SVG + DOM overlay reading `projectedAnchors` in `requestAnimationFrame` to draw crisp hairline SVG leader lines (`cardOffsetPx`) from the 2.5D hotspot to compact metric/tech callout pills (15 `MODEL_ANCHORS`, 3 per Act).
4. **Layer `z-30` — Side-Docked HUD Panels & Top-Right Controls**: Compact, high-contrast glass HUD panels with 5 distinct per-Act entrance/motion styles, docked away from the central diorama, plus the floating top-right `EN / VI` & `Print CV` controls (`z-40`).

---

## 4. Data Contracts & Ownership

- **`src/types/portfolio.ts`**:
  - 5-Act contracts: `ActId`, `ACT_IDS`, `Vec3Tuple`, `StoryboardModelId`, `ActRange`, `StoryboardCameraKeyframe`, `StoryboardActConfig`, `SceneModelDescriptor`, `Anchor3DDefinition`, `ProjectedAnchorState`, `SceneScrollState`
  - Telemetry & legacy-compatible types: `ChapterId`, `SECTION_IDS`, `Portfolio3DTelemetry`, `ProfileData`, `PortfolioProject`, `BattleBeat`, `SkillGroup`, `HeroMetric`, `EducationItem`, `CertificateItem`, `HobbyItem`, `GitHubRepoRef`, `AliCorpMeta`
- **`src/config/storyboard.ts`**:
  - `VISUAL_IDENTITY`, `DRACO_DECODER_PATH`, `SCENE_MODELS`, `MODEL_ANCHORS` (15 tethered callouts across all 5 Acts), `STORYBOARD_ACTS`, `CAMERA_KEYFRAMES`
  - Pure functions: `clampProgress`, `getActForProgress`, `getActById`, `getActLocalProgress`, `sampleCameraRig`
- **Performance & Accessibility**:
  - Draco-compressed `.glb` models in `public/models/` decoded via `/draco/gltf/`, with procedural fallback geometry if any `.glb` fails to load.
  - Proper WebGL resource `dispose()` on unmount, DPR capped (`<= 2` desktop / `<= 1.5` mobile), GPU-only CSS animations (`transform`, `opacity`), and `prefers-reduced-motion` support.
  - Bilingual `EN | VI` copy in `src/locales/en.json` and `src/locales/vi.json`, preserving scroll position on language switch and preserving all verified CV & GitHub data (`05/2026 – 11/2026` ALI CORP, `admin | 12345`, 7 repos, zero `SD-WAN`, zero fabricated metrics).
