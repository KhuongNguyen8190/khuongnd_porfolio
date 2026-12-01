# Nguyen Duy Khuong — 3D Interactive Engineering Portfolio

An interactive, scroll-scrubbed 3D portfolio for **Nguyen Duy Khuong (`@KhuongNguyen8190`)**, Full-Stack & DevOps Engineer. Built around a six-act continuous video-like architectural timeline combining a single shared Three.js / WebGL renderer, editorial typography, live TikTok creator integration (`@khng.ndk`), full Vietnamese / English (`VI` / `EN`) internationalization, and production-grade Core Web Vitals engineering.

> **Identity:** Nguyen Duy Khuong · Full-Stack & DevOps Engineer (Thu Duc City, HCMC)  
> **GitHub:** [github.com/KhuongNguyen8190](https://github.com/KhuongNguyen8190) · **TikTok:** [@khng.ndk](https://www.tiktok.com/@khng.ndk) · **Email:** `ngkhg8190@gmail.com`

---

## Key Highlights

- **Unbroken 6-Act Continuous 3D Film Timeline (Single Shared WebGL Context)**
  - Six seamlessly overlapping acts (`#prologue`, `#battleground`, `#skills`, `#projects`, `#demos`, `#contact`) driven by one continuous `0% → 100%` damped scroll timeline (`src/App.tsx`) with zero discrete slide locks, zero white flashes, and a single shared `WebGLRenderer` (`src/three/pinnedStage.ts`).
  - Full upfront 3D asset preloader (`BootPreloader.tsx` + `preloadAll3DAssets`) with real-time progress indicator before unlocking entry so every chapter appears instantaneously on scroll.
  - Custom Three.js scenes featuring Draco-compressed `.glb` assets (`office_hq.glb`, `noc_workstation.glb`, `rocket_launch.glb`, `airliner.glb`, `ferrari_sf90_clean.glb`, `chess_set_opt.glb`, `lounge_interior.glb`, `sofa_set.glb`) paired with procedural shaders, ACES Filmic tone mapping, and pointer parallax.
- **AI Coding & Agentic Engineering + Live TikTok `@khng.ndk` Channel Feed**
  - Highlights practical AI-assisted engineering workflows (Claude, Cursor, Gemini Multi-Agent codebase architecture, automated E2E QA, and `-95%` MTTR incident RCA).
  - Dedicated Act 05 (`src/components/ChapterDemos.tsx`) lazily hydrating TikTok's official Creator Embed (`@khng.ndk`) to display real latest videos directly from [tiktok.com/@khng.ndk](https://www.tiktok.com/@khng.ndk), plus optional pinned video support in `src/data/tiktokVideos.ts`.
- **Bespoke Editorial UI & Zero-Re-Render Motion Choreography**
  - Gallery-grade architectural aesthetic with high-contrast display typography, crisp 1px hairlines, and GPU-composited (`transform` / `opacity` / `clip-path`) transitions.
  - Zero-React-re-render DOM choreography (`src/three/textChoreography.ts`) synchronized directly to scroll progress, with full `prefers-reduced-motion` support via `MotionConfig`.
- **Bilingual `VI` / `EN` Internationalization & Live GitHub Sync**
  - Complete Vietnamese and English localization across all chapters, metrics, experience pillars, project stories, and modal details (`src/context/PreferencesContext.tsx`, `src/i18n/translations.ts`).
  - Dynamic GitHub repository hydration (`src/hooks/useGitHubRepos.ts`) backed by verified static fallback data (`src/data/githubProjects.ts`) for instant, resilient rendering.
- **WebGL Lifecycle & Core Web Vitals Optimization**
  - Strict WebGL context budgeting, `IntersectionObserver`-gated render loops, deterministic geometry/material disposal, and a shared Draco-compressed GLB caching pipeline.
  - Vite 8 Rolldown vendor code-splitting and a 4-tier Playwright E2E test suite covering WebGL rendering, boundaries, responsive viewports, and full user journeys.

---

## Featured Projects Showcased

| Project | Stack | Live Demo |
| --- | --- | --- |
| **KOI Coffee & Beer POS** | React 19, Vite 8, Spring Boot 4, STOMP WebSockets, Aiven PostgreSQL, Docker | [koicoffeepos.vercel.app](https://koicoffeepos.vercel.app) |
| **GOM Badminton Booking** | React 19, React Router 7, Spring Boot 4.1, SePay Webhook, VietQR API | [gom-badminton.vercel.app](https://gom-badminton.vercel.app) |
| **Realme GT8 Pro MarTech** | Next.js 16, TypeScript, Google Gemini AI (`3.1 Flash-Lite`), Zustand, Zod | [realme-gt8-landingpage.vercel.app](https://realme-gt8-landingpage.vercel.app) |
| **TN Clothes E-Commerce & CMS** | Next.js 16, Laravel 12, Sanctum, Recharts, MySQL, VietQR | Source on GitHub |

---

## Tech Stack

| Category | Technology | Version | Purpose |
| --- | --- | --- | --- |
| **UI Framework** | React & React DOM | `^19.3.1` | Component architecture & concurrent rendering |
| **Language** | TypeScript | `~7.0.2` | Strict static typing across UI, data, and Three.js scenes |
| **Build Tool** | Vite (`@vitejs/plugin-react`) | `^8.3.6` | Instant HMR & Rolldown production bundling |
| **3D / WebGL** | Three.js | `^0.187.0` | PBR GLB scenes, shaders, Draco decoding & orthographic canvas |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` | Utility-first architectural design system |
| **Animation** | Motion & GSAP | `^14.14.0` / `^3.15.1` | Micro-interactions, reduced-motion guard & timeline choreography |
| **Smooth Scroll** | Lenis | `^1.3.29` | Inertia-smoothed scroll input |
| **Icons** | Lucide React | `^1.73.0` | Crisp geometric UI iconography |
| **Linting** | Oxlint | `^1.90.0` | High-speed static analysis |
| **E2E Testing** | Playwright | `^1.65.1` | Desktop & mobile Chromium WebGL/UI verification |

---

## Project Structure

```text
portfolio/
├── index.html                        # Entry HTML, fonts, SEO & OpenGraph metadata
├── vite.config.ts                    # Vite 8 + Tailwind v4 + Rolldown vendor chunking
├── playwright.config.ts              # Desktop & mobile Chromium WebGL E2E config
├── public/
│   ├── assets/chapters/              # Draco-compressed .glb 3D models, HDR/sky maps & chapter art
│   ├── demos/                        # Live project preview screenshots
│   ├── draco/gltf/                   # Self-hosted Draco WASM/JS geometry decoders
│   └── images/                       # Profile avatar & NOC visual assets
├── src/
│   ├── App.tsx                       # 6-act continuous film timeline & 120fps rAF scrubber
│   ├── index.css                     # Editorial design tokens, typography & surface rules
│   ├── components/                   # Chapter views, Navbar, BootPreloader, Modals, WebGL stages
│   ├── context/PreferencesContext.tsx # Bilingual VI/EN state & theme/lens preferences
│   ├── data/
│   │   ├── cvData.ts                 # Profile, metrics, ALI Tech experience, skills, education
│   │   ├── githubProjects.ts         # Featured full-stack projects, repos & SD-WAN capstone
│   │   └── tiktokVideos.ts           # Official @khng.ndk TikTok channel & pinned video config
│   ├── hooks/useGitHubRepos.ts       # Live GitHub API sync with fallback resilience
│   ├── i18n/translations.ts          # Structured VI / EN copy dictionary
│   ├── three/
│   │   ├── pinnedStage.ts            # Sticky WebGL stage runner & IntersectionObserver lifecycle
│   │   ├── gltfTransitionScenes.ts   # Shared GLTF/Draco loader, model cache & transition scenes
│   │   ├── chapterScenes.ts          # Chapter visual controller & procedural shaders
│   │   ├── textChoreography.ts       # Zero-re-render rAF DOM reveal helpers
│   │   ├── webglTelemetry.ts         # Runtime telemetry bridge (window.__PORTFOLIO_3D__)
│   │   └── *Scene.ts                 # Modular 3D scenes (airliner, highway, chess, warp, prism)
│   └── types/portfolio.ts            # Shared TypeScript interfaces & chapter definitions
└── tests/e2e/                        # 4-tier Playwright suite (core 3D, UI, boundaries, journeys)
```

---

## Quick Start

### Prerequisites

- **Node.js** 20+ and **npm** 10+

### Commands

```bash
# 1. Install dependencies
npm install

# 2. Start local development server with HMR
npm run dev

# 3. Type-check and build production bundle
npm run build

# 4. Preview the production build locally
npm run preview

# 5. Run static linter (Oxlint)
npm run lint
```

### Running End-to-End Tests

Playwright tests run against the production preview server (`http://127.0.0.1:4173`) with ANGLE/SwiftShader WebGL flags for headless Chromium:

```bash
npm run build
npx playwright test
```

---

## Architecture & Performance Notes

### 1. Draco + WebP 3D Asset Pipeline
- **Self-Hosted Draco Decoder:** `getSharedGLTFLoader()` in `src/three/gltfTransitionScenes.ts` attaches a singleton `DRACOLoader` pointed at `/draco/gltf/` (`draco_decoder.wasm` + wrapper), avoiding third-party CDN latency and keeping compressed `.glb` geometry payloads small.
- **In-Flight Deduplication & Skeleton Cloning:** `loadGLBModel()` caches parsed `Group` trees in memory, deduplicates concurrent requests via an `inFlightLoads` map, and clones instances with `SkeletonUtils.clone` so repeated chapter visits incur zero network or decode overhead.
- **Optimized Media:** 3D textures, environment maps, and UI previews are sized and compressed (WebP/JPEG/PNG) to balance visual fidelity with fast transfer and GPU upload times.

### 2. WebGL Context Budgeting & Lifecycle
- **Bounded Active Contexts:** Browsers enforce strict limits on concurrent WebGL contexts. Offscreen chapters suspend rendering via `IntersectionObserver` in `src/three/pinnedStage.ts` and release GPU buffers, geometries, textures, and materials deterministically through each scene's `dispose()` hook.
- **Resilience & Telemetry:** `ScrollyWebGLCanvas.tsx` handles renderer initialization errors and `webglcontextlost` events gracefully, while `src/three/webglTelemetry.ts` exposes live frame count, draw calls, camera pose, and texture readiness on `window.__PORTFOLIO_3D__` for automated Playwright assertions.

### 3. Core Web Vitals & Bundling
- **Vendor Code-Splitting:** `vite.config.ts` uses Vite 8 Rolldown `codeSplitting.groups` (`es2022` target, `cssCodeSplit: true`) to isolate `vendor-three`, `vendor-three-extras`, `vendor-gsap`, `vendor-motion`, `vendor-icons`, and `vendor-react` into cacheable chunks, with Three.js and chapter scenes lazy-loaded on demand.
- **Zero-Re-Render Scrubbing:** Scroll progress updates DOM `data-slide-progress` attributes and GPU-only CSS transforms directly inside a demand-driven `requestAnimationFrame` loop—preventing React tree re-renders during 60–120fps scrubbing and keeping Cumulative Layout Shift (`CLS`) at `0`.

### 4. Verified Lighthouse & Bundle Benchmarks

Audited against the production build (`npm run build` in `1.30s`, `0` Oxlint errors/warnings, `0` console/page/network errors across Desktop `1440×900` and Mobile `390×844`):

| Profile | Performance | Accessibility | Best Practices | SEO | Core Web Vitals |
| --- | :---: | :---: | :---: | :---: | --- |
| **Desktop** | **100** | **100** | **100** | **100** | FCP `0.3s` · LCP `0.3s` · TBT `0ms` · CLS `0` · SI `0.4s` |
| **Mobile** | **99** | **100** | **100** | **100** | FCP `1.3s` · LCP `2.1s` · TBT `0ms` · CLS `0` · SI `1.3s` |

- **Production Bundle:** `index.js` `64.44 kB` (`23.32 kB` gzip) · `index.css` `114.27 kB` (`19.11 kB` gzip) · `vendor-three-extras` `805.14 kB` (`205.91 kB` gzip, dynamically loaded on demand).

---

## License

All rights reserved © Nguyen Duy Khuong.
