export type Language = 'en' | 'vi';

export type RoleLens = 'all' | 'devops' | 'fullstack' | 'ops';

export type ChapterId =
  | 'prologue'
  | 'battleground'
  | 'skills'
  | 'projects'
  | 'demos'
  | 'contact';

export type SectionId = ChapterId;

export const SECTION_IDS: readonly ChapterId[] = [
  'prologue',      // Ch1: Hero & Product Architecture Overview
  'battleground',  // Ch2: ALI Technology JSC Production Experience
  'skills',        // Ch3: Engineering Stack, DevOps & AI Integration
  'projects',      // Ch4: Featured Full-Stack Projects & SD-WAN Capstone
  'demos',         // Ch5: Product Video Demos & TikTok (@khng.ndk)
  'contact',       // Ch6: Education, Credentials & Contact
];

export type ExtraSceneId =
  | 'boot-warp'
  | 'skill-constellation'
  | 'contact-beacon'
  | 'none';

export interface ScrollySceneState {
  activeChapter: ChapterId;
  scrollProgress: number;       // 0..1 across full document
  heroZoomProgress: number;     // 0..1 dolly-zoom inside Ch1
  timelineProgress: number;     // 0..1 beat progress inside Ch3
  activeBeatIndex: number;      // 0..2 ALI Corp pillar index
  aiopsSimPhase: 'idle' | 'triaging' | 'resolved';
  hoveredProjectIndex: number | null;
  preloaderDone: boolean;
}

export interface Portfolio3DTelemetry {
  initialized: boolean;
  contextLost: boolean;
  webglVersion: string;
  activeChapter: ChapterId;
  activeExtraScene: ExtraSceneId;
  scrollProgress: number;
  cameraPosition: [number, number, number];
  cameraRotation: [number, number, number];
  pointerNormalized: [number, number];
  pointerApplied: number;
  texturesLoaded: Record<string, 'pending' | 'loaded' | 'fallback'>;
  frameCount: number;
  drawCalls: number;
  preloaderDone: boolean;
}

declare global {
  interface Window {
    __PORTFOLIO_3D__?: Portfolio3DTelemetry;
  }
}

export interface LocalizedText {
  en: string;
  vi: string;
}

export interface LocalizedList {
  en: string[];
  vi: string[];
}

export interface HeroMetric {
  id: string;
  value: string;
  label: LocalizedText;
  detail: LocalizedText;
  lenses: RoleLens[];
}

export interface EducationItem {
  id: string;
  institution: LocalizedText;
  degree: LocalizedText;
  period: string;
  periodLocalized?: LocalizedText;
  note: LocalizedText;
  badge?: string;
  badgeLocalized?: LocalizedText;
}

export interface CertificateItem {
  id: string;
  title: LocalizedText;
  issuer: LocalizedText;
  detail: LocalizedText;
}

export interface HobbyItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  icon: 'chess' | 'soccer' | 'gamepad';
}

export interface AliPillar {
  id: string;
  index: string;
  title: LocalizedText;
  metric: string;
  summary: LocalizedText;
  tags: string[];
}

export interface CapstoneProject {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  period: string;
  summary: LocalizedText;
  techStack: string[];
  reportUrl: string;
}

export interface BattleBeat {
  id: string;
  stepNumber: string;
  tag: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  bullets: LocalizedList;
  metrics: { label: LocalizedText; value: string }[];
  nodes: { label: string; sub: string; status: 'healthy' | 'mitigated' | 'automated' }[];
  terminalSnippet: string;
}

export type ExperienceBeat = BattleBeat;

export type ProjectCategory = 'fullstack' | 'ai' | 'marketing' | 'infra';

export interface GitHubRepoRef {
  name: string;
  label: LocalizedText;
  url: string;
  language: string;
  updatedAt: string;
  stars: number;
  forks: number;
  homepage?: string | null;
  highlights: string[];
}

export type GitHubRepoSummary = GitHubRepoRef;

export interface PortfolioProject {
  id: string;
  category: ProjectCategory;
  featured: boolean;
  period: string;
  title: LocalizedText;
  role: LocalizedText;
  tagline: LocalizedText;
  story: LocalizedText;
  impactBullets: LocalizedList;
  techStack: string[];
  previewImage: string;
  previewAlt: LocalizedText;
  liveDemoUrl?: string;
  liveDemoAltUrl?: string;
  demoCredentials?: string;
  repos: GitHubRepoRef[];
  isCapstone?: boolean;
}

export interface SkillGroup {
  id: string;
  track: 'engineering' | 'operations';
  title: LocalizedText;
  summary: LocalizedText;
  items: string[];
}

export type SkillCategory = SkillGroup;

export interface LiveGitHubRepo {
  name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  created_at: string;
  topics: string[];
}

export interface LiveGitHubProfile {
  login: string;
  name: string | null;
  bio: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
}

export interface ProfileData {
  name: LocalizedText;
  handle: string;
  phone: string;
  email: string;
  githubUrl: string;
  tiktokUrl: string;
  tiktokHandle: string;
  address: LocalizedText;
  availabilityBadge: LocalizedText;
  roleTitles: Record<RoleLens, LocalizedText>;
  summaries: Record<RoleLens, LocalizedText>;
}

export interface AliCorpMeta {
  company: LocalizedText;
  role: LocalizedText;
  period: string;
  scope: LocalizedText;
  platforms: string[];
}
