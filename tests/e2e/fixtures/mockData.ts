export interface MockGitHubProfile {
  login: string;
  name: string;
  bio: string;
  avatar_url: string;
  html_url: string;
  public_repos: number;
}

export interface MockGitHubRepo {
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

export const GITHUB_PROFILE_MOCK: MockGitHubProfile = {
  login: 'KhuongNguyen8190',
  name: 'Nguyen Duy Khuong',
  bio: 'Junior Full-Stack Developer & DevOps Engineer — Secure, High-Availability & Cost-Optimized Systems',
  avatar_url: 'https://avatars.githubusercontent.com/u/143570794?v=4',
  html_url: 'https://github.com/KhuongNguyen8190',
  public_repos: 7,
};

export const GITHUB_REPOS_7_MOCK: MockGitHubRepo[] = [
  {
    name: 'koi_coffee_backend',
    html_url: 'https://github.com/KhuongNguyen8190/koi_coffee_backend',
    homepage: null,
    description: 'Spring Boot 4 + STOMP WebSockets POS backend',
    language: 'Java',
    stargazers_count: 2,
    forks_count: 1,
    updated_at: '2026-11-10T20:54:34Z',
    created_at: '2026-06-03T15:23:22Z',
    topics: ['spring-boot', 'websocket', 'postgresql'],
  },
  {
    name: 'koi_coffee_frontend',
    html_url: 'https://github.com/KhuongNguyen8190/koi_coffee_frontend',
    homepage: 'https://koi-coffee-frontend.vercel.app',
    description: 'React 19 touch-first POS UI',
    language: 'JavaScript',
    stargazers_count: 2,
    forks_count: 0,
    updated_at: '2026-11-10T17:07:04Z',
    created_at: '2026-06-03T15:24:11Z',
    topics: ['react', 'tailwindcss', 'stomp'],
  },
  {
    name: 'realme_gt8_landingpage',
    html_url: 'https://github.com/KhuongNguyen8190/realme_gt8_landingpage',
    homepage: 'https://realme-gt8-landingpage.vercel.app',
    description: 'Next.js 16 MarTech showcase with Gemini AI & Docker CI/CD',
    language: 'TypeScript',
    stargazers_count: 1,
    forks_count: 0,
    updated_at: '2026-08-26T04:14:09Z',
    created_at: '2026-07-03T09:25:18Z',
    topics: ['nextjs', 'gemini-ai', 'vercel'],
  },
  {
    name: 'gom_frontend',
    html_url: 'https://github.com/KhuongNguyen8190/gom_frontend',
    homepage: 'https://gom-frontend-delta.vercel.app',
    description: 'GOM Badminton booking frontend with VietQR checkout',
    language: 'JavaScript',
    stargazers_count: 1,
    forks_count: 0,
    updated_at: '2026-08-19T05:18:37Z',
    created_at: '2026-07-12T17:37:14Z',
    topics: ['react', 'vietqr', 'sepay'],
  },
  {
    name: 'gom_backend',
    html_url: 'https://github.com/KhuongNguyen8190/gom_backend',
    homepage: null,
    description: 'Spring Boot 4.1 SePay webhook & slot locking API',
    language: 'Java',
    stargazers_count: 1,
    forks_count: 0,
    updated_at: '2026-07-15T17:43:54Z',
    created_at: '2026-07-12T17:32:51Z',
    topics: ['spring-boot', 'sepay', 'docker'],
  },
  {
    name: 'clothe_shop_backend',
    html_url: 'https://github.com/KhuongNguyen8190/clothe_shop_backend',
    homepage: null,
    description: 'Laravel 12 Sanctum REST API for TN Clothes',
    language: 'PHP',
    stargazers_count: 1,
    forks_count: 0,
    updated_at: '2026-03-15T17:16:27Z',
    created_at: '2026-03-15T17:15:32Z',
    topics: ['laravel', 'sanctum', 'mysql'],
  },
  {
    name: 'clothe_shop_frontend',
    html_url: 'https://github.com/KhuongNguyen8190/clothe_shop_frontend',
    homepage: null,
    description: 'Next.js 16 storefront and Recharts admin CMS',
    language: 'JavaScript',
    stargazers_count: 1,
    forks_count: 0,
    updated_at: '2026-03-15T17:15:12Z',
    created_at: '2026-03-15T17:02:20Z',
    topics: ['nextjs', 'recharts'],
  },
];

export const EXCLUDED_REPO_NAMES: readonly string[] = [
  '20_10_beiucuaanh',
  'alice_in_borderland_ai',
];

export const GITHUB_REPOS_WITH_EXCLUDED_MOCK: MockGitHubRepo[] = [
  ...GITHUB_REPOS_7_MOCK,
  {
    name: '20_10_beiucuaanh',
    html_url: 'https://github.com/KhuongNguyen8190/20_10_beiucuaanh',
    homepage: null,
    description: 'Personal removed repo that must be filtered client-side',
    language: 'HTML',
    stargazers_count: 0,
    forks_count: 0,
    updated_at: '2026-02-01T00:00:00Z',
    created_at: '2026-02-01T00:00:00Z',
    topics: [],
  },
  {
    name: 'alice_in_borderland_ai',
    html_url: 'https://github.com/KhuongNguyen8190/alice_in_borderland_ai',
    homepage: null,
    description: 'Archived repo that must be filtered client-side',
    language: 'Python',
    stargazers_count: 0,
    forks_count: 0,
    updated_at: '2026-02-01T00:00:00Z',
    created_at: '2026-02-01T00:00:00Z',
    topics: [],
  },
];

export const EXPECTED_REPO_NAMES: readonly string[] = GITHUB_REPOS_7_MOCK.map(
  (repo) => repo.name,
);

export const EXPECTED_CHAPTER_IDS = [
  'prologue',
  'battleground',
  'skills',
  'projects',
  'contact',
] as const;

export const R4_FORBIDDEN_REGEX =
  /SD-WAN|FortiGate|NDK \/\/ 8190|Junior Dev \/ DevOps|20_10_beiucuaanh|alice_in_borderland_ai|\(React 19, Next\.js 16, Spring Boot, Laravel\)/i;
