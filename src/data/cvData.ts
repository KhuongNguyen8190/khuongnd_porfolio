import type {
  AliCorpMeta,
  AliPillar,
  BattleBeat,
  CertificateItem,
  EducationItem,
  HeroMetric,
  HobbyItem,
  ProfileData,
  SkillGroup,
} from '../types/portfolio';

export const PROFILE: ProfileData = {
  name: {
    en: 'Nguyen Duy Khuong',
    vi: 'Nguyễn Duy Khương',
  },
  handle: 'KhuongNguyen8190',
  phone: '0587792049',
  email: 'ngkhg8190@gmail.com',
  githubUrl: 'https://github.com/KhuongNguyen8190',
  tiktokUrl: 'https://www.tiktok.com/@khng.ndk',
  tiktokHandle: '@khng.ndk',
  address: {
    en: 'St. 1, Hiep Binh Wd., Thu Duc City, HCMC',
    vi: 'Đường số 1, P. Hiệp Bình, TP. Thủ Đức, TP.HCM',
  },
  availabilityBadge: {
    en: 'Open to Collaborate · Full-Stack, DevOps & Freelance',
    vi: 'Sẵn sàng hợp tác · Full-Stack, DevOps & Freelance',
  },
  roleTitles: {
    all: {
      en: 'Full-Stack & DevOps Engineer',
      vi: 'Kỹ Sư Full-Stack & DevOps',
    },
    devops: {
      en: 'DevOps, Linux HA & Cloud Infrastructure',
      vi: 'DevOps, Hạ Tầng Linux HA & Cloud',
    },
    fullstack: {
      en: 'Full-Stack Web & POS · React 19, Next.js 16, Spring Boot 4 & Laravel 12',
      vi: 'Full-Stack Web & POS · React 19, Next.js 16, Spring Boot 4 & Laravel 12',
    },
    ops: {
      en: 'Observability, Security & AI Engineering',
      vi: 'Giám Sát, Bảo Mật & Kỹ Nghệ AI',
    },
  },
  summaries: {
    all: {
      en: 'Full-Stack & DevOps Engineer building production web apps, real-time POS platforms, and automated VietQR checkout flows with React 19, Next.js 16, Spring Boot 4, and Laravel 12 — accelerated by AI-assisted coding workflows, high-availability Linux infrastructure, CI/CD, and Google Gemini AI automated incident RCA.',
      vi: 'Kỹ sư Full-Stack & DevOps xây dựng ứng dụng web, hệ thống POS thời gian thực và thanh toán VietQR tự động với React 19, Next.js 16, Spring Boot 4 và Laravel 12 — kết hợp quy trình AI Coding tăng tốc phát triển, hạ tầng Linux HA, CI/CD và tự động truy vết sự cố bằng Google Gemini AI.',
    },
    devops: {
      en: 'Production Linux high-availability architecture using Nginx HA, Keepalived, Ansible automation, GitLab CI/CD, Prometheus, Grafana, ELK Stack, Fail2ban, and Nginx WAF.',
      vi: 'Kiến trúc hạ tầng Linux HA với Nginx HA, Keepalived, tự động hóa Ansible, GitLab CI/CD, Prometheus, Grafana, ELK Stack, Fail2ban và Nginx WAF.',
    },
    fullstack: {
      en: 'End-to-end product engineering from PostgreSQL/MySQL schemas and Spring Boot / Laravel APIs to React 19 & Next.js 16 interfaces with STOMP WebSockets and SePay VietQR automation.',
      vi: 'Phát triển sản phẩm trọn vẹn từ CSDL PostgreSQL/MySQL, API Spring Boot / Laravel đến giao diện React 19 / Next.js 16 với WebSocket STOMP và thanh toán SePay VietQR.',
    },
    ops: {
      en: 'Unified observability across Prometheus, Grafana, and ELK Stack paired with Google Gemini AI & agentic engineering tooling reducing incident root-cause triage from 30 minutes to under 10 seconds.',
      vi: 'Giám sát tập trung với Prometheus, Grafana và ELK Stack kết hợp Google Gemini AI & quy trình AI Engineering rút ngắn thời gian truy vết sự cố từ 30 phút xuống dưới 10 giây.',
    },
  },
};

export const HERO_METRICS: HeroMetric[] = [
  {
    id: 'fullstack-products',
    value: '4',
    label: { en: 'Full-Stack Products', vi: 'Sản Phẩm Full-Stack' },
    detail: { en: 'POS, Booking, MarTech & E-Commerce', vi: 'POS, Đặt lịch, MarTech & TMĐT' },
    lenses: ['all', 'fullstack'],
  },
  {
    id: 'live-demos',
    value: '3',
    label: { en: 'Live Cloud Demos', vi: 'Bản Demo Trực Tuyến' },
    detail: { en: 'Vercel, Render Docker & Aiven Cloud', vi: 'Vercel, Render Docker & Aiven Cloud' },
    lenses: ['all', 'fullstack', 'devops'],
  },
  {
    id: 'pagespeed-cwv',
    value: '90+',
    label: { en: 'PageSpeed CWV', vi: 'PageSpeed CWV' },
    detail: { en: 'Next.js 16 Core Web Vitals & SEO', vi: 'Tối ưu Core Web Vitals & SEO Next.js 16' },
    lenses: ['all', 'fullstack', 'ops'],
  },
  {
    id: 'prod-sla',
    value: '99.9%',
    label: { en: 'Prod SLA', vi: 'Prod SLA' },
    detail: { en: '29 Linux VMs with HA & Observability', vi: '29 Linux VM vận hành HA & giám sát' },
    lenses: ['all', 'devops', 'ops'],
  },
  {
    id: 'gemini-rca',
    value: '30m → <10s',
    label: { en: 'AI RCA (-95%)', vi: 'AI Truy Vết (-95%)' },
    detail: { en: 'Google Gemini AI incident diagnostics', vi: 'Chẩn đoán sự cố bằng Google Gemini AI' },
    lenses: ['all', 'ops', 'fullstack'],
  },
  {
    id: 'github-repos',
    value: '7',
    label: { en: 'GitHub Repos', vi: 'GitHub Repos' },
    detail: { en: 'Open-source FE & BE repositories', vi: 'Mã nguồn Frontend & Backend công khai' },
    lenses: ['all', 'fullstack'],
  },
];

export const ALI_CORP_META: AliCorpMeta = {
  company: {
    en: 'ALI Technology JSC',
    vi: 'Công ty CP Công nghệ ALI',
  },
  role: {
    en: 'Junior DevOps & System Engineer',
    vi: 'Junior DevOps & Kỹ Sư Hệ Thống',
  },
  period: '05/2026 – 10/2026',
  scope: {
    en: '29 Linux VMs · 99.9% SLA · HA, Security & AIOps',
    vi: '29 Máy chủ Linux · SLA 99.9% · HA, Bảo mật & AIOps',
  },
  platforms: ['Linux HA Fleet', 'Prometheus · ELK · WAF', 'Next.js 16 NOC + Gemini AI'],
};

export const ALI_PILLARS: AliPillar[] = [
  {
    id: 'production-infrastructure',
    index: '01',
    title: {
      en: 'Production Infrastructure',
      vi: 'Hạ Tầng Production HA',
    },
    metric: '29 Linux VMs · 99.9% SLA',
    summary: {
      en: 'Operated a 29-VM Linux production fleet sustaining 99.9% SLA: configured Nginx HA reverse proxies with Keepalived VRRP automatic failover, standardized provisioning and zero-downtime rollouts via Ansible playbooks, and maintained GitLab CI/CD pipelines for staging-to-production releases.',
      vi: 'Vận hành cụm 29 máy chủ Linux production duy trì 99.9% SLA: thiết lập Nginx HA reverse proxy kết hợp Keepalived VRRP tự động failover, chuẩn hóa cấu hình và rollout zero-downtime bằng Ansible playbook, đồng thời vận hành pipeline GitLab CI/CD từ staging lên production.',
    },
    tags: ['29 Linux VMs', 'Nginx HA', 'Keepalived', 'Ansible', 'GitLab CI/CD'],
  },
  {
    id: 'observability-security',
    index: '02',
    title: {
      en: 'Observability & Security',
      vi: 'Giám Sát & Bảo Mật Hệ Thống',
    },
    metric: 'Prometheus · ELK · WAF',
    summary: {
      en: 'Engineered centralized observability across all 29 VMs using Prometheus exporters, Grafana alerting dashboards, and ELK Stack log aggregation; hardened edge security with Fail2ban brute-force jails, custom Nginx WAF rules, SSL/TLS rotation, and rapid CVE vulnerability patching.',
      vi: 'Xây dựng hệ thống giám sát tập trung cho toàn bộ 29 VM với Prometheus exporter, dashboard cảnh báo Grafana và gom log ELK Stack; gia cố bảo mật lớp biên bằng Fail2ban chống brute-force, rule Nginx WAF tùy chỉnh, gia hạn SSL/TLS và vá lỗ hổng CVE kịp thời.',
    },
    tags: ['Prometheus', 'Grafana', 'ELK Stack', 'Fail2ban', 'Nginx WAF'],
  },
  {
    id: 'internal-tooling-aiops',
    index: '03',
    title: {
      en: 'Internal Tooling & AIOps',
      vi: 'Công Cụ Nội Bộ & AIOps',
    },
    metric: '30m → <10s (-95% RCA)',
    summary: {
      en: 'Designed and shipped an internal NOC Dashboard in Next.js 16 (App Router + real-time telemetry views) integrated with a Google Gemini AI triage assistant that correlates Prometheus alerts and ELK error traces, cutting incident root-cause analysis by 95% (from 30m manual triage to <10s).',
      vi: 'Thiết kế và triển khai NOC Dashboard nội bộ bằng Next.js 16 (App Router + theo dõi telemetry thời gian thực) tích hợp trợ lý Google Gemini AI tự động đối chiếu cảnh báo Prometheus và log lỗi ELK, rút ngắn 95% thời gian truy vết nguyên nhân sự cố (từ 30 phút xuống <10 giây).',
    },
    tags: ['Next.js 16 NOC', 'Google Gemini AI', 'Incident RCA', '-95% MTTR'],
  },
];

export const BATTLE_BEATS: BattleBeat[] = [
  {
    id: 'production-infrastructure',
    stepNumber: '01',
    tag: { en: '01 / Production Infrastructure', vi: '01 / Hạ Tầng Production HA' },
    title: {
      en: '29 Linux VMs · Nginx HA, Keepalived & Ansible',
      vi: '29 Máy Chủ Linux · Nginx HA, Keepalived & Ansible',
    },
    summary: {
      en: 'Sustained 99.9% production SLA across 29 Linux VMs with automated failover and GitLab CI/CD.',
      vi: 'Duy trì 99.9% SLA trên 29 máy chủ Linux với chuyển mạch tự động và GitLab CI/CD.',
    },
    bullets: {
      en: [
        'Configured Nginx HA reverse proxies and Keepalived VRRP failover for resilient service routing.',
        'Standardized server configuration with Ansible playbooks and controlled GitLab CI/CD rollouts.',
      ],
      vi: [
        'Cấu hình Nginx HA và chuyển mạch Keepalived VRRP đảm bảo định tuyến dịch vụ ổn định.',
        'Chuẩn hóa cấu hình máy chủ bằng Ansible và quy trình triển khai GitLab CI/CD an toàn.',
      ],
    },
    metrics: [
      { label: { en: 'Fleet Size', vi: 'Quy Mô' }, value: '29 VMs' },
      { label: { en: 'Availability', vi: 'Cam Kết SLA' }, value: '99.9%' },
      { label: { en: 'Automation', vi: 'Tự Động Hóa' }, value: 'Ansible + CI' },
    ],
    nodes: [
      { label: 'Nginx HA', sub: 'Load Balancing & TLS', status: 'healthy' },
      { label: 'Keepalived', sub: 'Active-Standby Failover', status: 'healthy' },
      { label: 'Ansible', sub: '29-Node Provisioning', status: 'automated' },
      { label: 'GitLab CI/CD', sub: 'Automated Rollout', status: 'automated' },
    ],
    terminalSnippet: 'CLUSTER HEALTH · 29 LINUX VMS · 99.9% SLA · HA ACTIVE',
  },
  {
    id: 'observability-security',
    stepNumber: '02',
    tag: { en: '02 / Observability & Security', vi: '02 / Giám Sát & Bảo Mật' },
    title: {
      en: 'Prometheus, Grafana, ELK Stack & Nginx WAF',
      vi: 'Prometheus, Grafana, ELK Stack & Nginx WAF',
    },
    summary: {
      en: 'End-to-end fleet visibility and edge protection with Fail2ban, WAF filtering, and patching.',
      vi: 'Giám sát toàn diện hạ tầng và phòng thủ biên với Fail2ban, lọc WAF và vá lỗ hổng.',
    },
    bullets: {
      en: [
        'Unified host, web, and database telemetry into Prometheus, Grafana dashboards, and ELK Stack.',
        'Hardened production services with Fail2ban intrusion bans, Nginx WAF policies, and timely CVE patches.',
      ],
      vi: [
        'Hợp nhất số liệu hệ thống, web và cơ sở dữ liệu lên Prometheus, Grafana và ELK Stack.',
        'Tăng cường bảo vệ bằng Fail2ban, luật Nginx WAF và vá kịp thời các lỗ hổng bảo mật.',
      ],
    },
    metrics: [
      { label: { en: 'Metrics', vi: 'Giám Sát' }, value: 'Prometheus' },
      { label: { en: 'Logging', vi: 'Tập Trung Log' }, value: 'ELK Stack' },
      { label: { en: 'Edge Defense', vi: 'Bảo Vệ Biên' }, value: 'WAF + F2B' },
    ],
    nodes: [
      { label: 'Prometheus', sub: 'Real-Time Scraping', status: 'automated' },
      { label: 'Grafana', sub: 'Fleet Telemetry UI', status: 'healthy' },
      { label: 'ELK Stack', sub: 'Centralized Log Search', status: 'healthy' },
      { label: 'Nginx WAF + Fail2ban', sub: 'Active Mitigation', status: 'mitigated' },
    ],
    terminalSnippet: 'OBSERVABILITY ONLINE · PROMETHEUS + ELK · WAF ACTIVE',
  },
  {
    id: 'internal-tooling-aiops',
    stepNumber: '03',
    tag: { en: '03 / Internal Tooling & AIOps', vi: '03 / Công Cụ Nội Bộ & AIOps' },
    title: {
      en: 'Next.js 16 NOC Dashboard & Google Gemini AI RCA',
      vi: 'NOC Dashboard Next.js 16 & Trợ Lý Google Gemini AI',
    },
    summary: {
      en: 'AI-assisted incident diagnostics cutting root-cause analysis time by 95% (30m to <10s).',
      vi: 'Chẩn đoán sự cố ứng dụng AI giúp giảm 95% thời gian truy vết nguyên nhân (30 phút xuống <10 giây).',
    },
    bullets: {
      en: [
        'Developed an internal Next.js 16 NOC portal unifying alert feeds, health indicators, and diagnostics.',
        'Integrated Google Gemini AI to synthesize cross-tier error logs and recommend actionable fixes in <10s.',
      ],
      vi: [
        'Phát triển cổng NOC nội bộ bằng Next.js 16 tổng hợp cảnh báo, sức khỏe dịch vụ và chẩn đoán.',
        'Tích hợp Google Gemini AI tổng hợp log đa tầng và đề xuất phương án xử lý trong dưới 10 giây.',
      ],
    },
    metrics: [
      { label: { en: 'RCA Speed', vi: 'Tốc Độ RCA' }, value: '30m → <10s' },
      { label: { en: 'MTTR Drop', vi: 'Giảm MTTR' }, value: '-95%' },
      { label: { en: 'AI Engine', vi: 'Nền Tảng AI' }, value: 'Gemini AI' },
    ],
    nodes: [
      { label: 'Next.js 16 NOC', sub: 'React 19 Operations UI', status: 'automated' },
      { label: 'Google Gemini AI', sub: 'Automated Log Synthesis', status: 'automated' },
      { label: 'Alert Pipeline', sub: 'Telemetry Correlation', status: 'healthy' },
      { label: 'RCA Output', sub: '<10s Remediation Plan', status: 'healthy' },
    ],
    terminalSnippet: 'AIOPS RCA ENGINE · CORRELATING TELEMETRY · MTTR -95%',
  },
];

export const EDUCATION_LIST: EducationItem[] = [
  {
    id: 'fpt-polytechnic',
    institution: {
      en: 'FPT Polytechnic College',
      vi: 'Cao đẳng FPT Polytechnic',
    },
    degree: {
      en: 'Associate Degree in Software Application',
      vi: 'Cử nhân thực hành Ứng dụng Phần mềm',
    },
    period: '2021 – 2024',
    periodLocalized: {
      en: '2021 – 2024',
      vi: '2021 – 2024',
    },
    badge: 'GPA 8.0 / 10',
    badgeLocalized: {
      en: 'GPA 8.0 / 10',
      vi: 'GPA 8.0 / 10',
    },
    note: {
      en: 'Full-stack Java, PHP/Laravel, React/Next.js & Linux server administration.',
      vi: 'Phát triển Java, PHP/Laravel, React/Next.js và quản trị máy chủ Linux.',
    },
  },
  {
    id: 'uit-vnu',
    institution: {
      en: 'UIT – VNU-HCM',
      vi: 'ĐH Công nghệ Thông tin (UIT) – ĐHQG-HCM',
    },
    degree: {
      en: 'B.S. in Information Technology (Bridging Program)',
      vi: 'Cử nhân Công nghệ Thông tin (Liên thông ĐH)',
    },
    period: '2025 – Present',
    periodLocalized: {
      en: '2025 – Present',
      vi: '2025 – Hiện tại',
    },
    badge: 'Expected 2027',
    badgeLocalized: {
      en: 'Expected 2027',
      vi: 'Dự kiến tốt nghiệp 2027',
    },
    note: {
      en: 'Distributed systems, database internals & enterprise network security.',
      vi: 'Hệ thống phân tán, cơ sở dữ liệu và an toàn mạng doanh nghiệp.',
    },
  },
];

export const CERTIFICATES: CertificateItem[] = [
  {
    id: 'top-notch-2',
    title: {
      en: 'Top Notch 2 English Certificate',
      vi: 'Chứng chỉ Tiếng Anh Top Notch 2',
    },
    issuer: {
      en: 'FPT Polytechnic',
      vi: 'FPT Polytechnic',
    },
    detail: {
      en: 'Technical documentation, security advisories & engineering collaboration.',
      vi: 'Đọc hiểu tài liệu kỹ thuật, khuyến cáo bảo mật & giao tiếp công việc.',
    },
  },
];

export const HOBBIES_LIST: HobbyItem[] = [
  {
    id: 'chess',
    icon: 'chess',
    title: { en: 'Chess', vi: 'Cờ Vua' },
    description: {
      en: 'Multi-turn foresight & calm trade-offs under pressure.',
      vi: 'Tư duy nhiều nước đi & xử lý điềm tĩnh dưới áp lực.',
    },
  },
  {
    id: 'soccer',
    icon: 'soccer',
    title: { en: 'Soccer', vi: 'Bóng Đá' },
    description: {
      en: 'Fast team coordination & sustained endurance.',
      vi: 'Phối hợp đồng đội nhịp nhàng & bền bỉ.',
    },
  },
  {
    id: 'strategy-ai',
    icon: 'gamepad',
    title: { en: 'Strategy Games', vi: 'Game Chiến Thuật' },
    description: {
      en: 'Systems modeling & practical AI automation.',
      vi: 'Tư duy hệ thống & ứng dụng tự động hóa AI.',
    },
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'frontend-ui',
    track: 'engineering',
    title: { en: 'Frontend & Interface Architecture', vi: 'Kiến Trúc Frontend & Giao Diện' },
    summary: {
      en: 'High-contrast responsive web applications tuned for Core Web Vitals.',
      vi: 'Ứng dụng web đáp ứng nhanh, tối ưu trải nghiệm và điểm Core Web Vitals.',
    },
    items: [
      'React 19 / Next.js 16',
      'TypeScript',
      'Tailwind CSS v4',
      'Core Web Vitals 90+',
    ],
  },
  {
    id: 'backend-data',
    track: 'engineering',
    title: { en: 'Backend APIs & Data Layer', vi: 'Backend API & Cơ Sở Dữ Liệu' },
    summary: {
      en: 'Transactional REST APIs, relational modeling, and low-latency caching.',
      vi: 'Xây dựng REST API an toàn giao dịch, thiết kế CSDL và tối ưu bộ nhớ đệm.',
    },
    items: [
      'Java 25 / Spring Boot 4',
      'PHP 8.2 / Laravel 12',
      'PostgreSQL / MySQL / Redis',
    ],
  },
  {
    id: 'realtime-payments',
    track: 'engineering',
    title: { en: 'Realtime Sync & Payment Flows', vi: 'Đồng Bộ Thời Gian Thực & Thanh Toán' },
    summary: {
      en: 'Multi-device WebSocket state synchronization and automated VietQR checkout.',
      vi: 'Đồng bộ trạng thái đa thiết bị qua WebSocket và khớp lệnh VietQR tự động.',
    },
    items: [
      'STOMP WebSockets',
      'SePay VietQR',
      'Spring Security & Sanctum',
    ],
  },
  {
    id: 'cloud-containers',
    track: 'operations',
    title: { en: 'Containers, CI/CD & Cloud', vi: 'Container, CI/CD & Triển Khai Cloud' },
    summary: {
      en: 'Multi-stage Docker builds with automated delivery pipelines.',
      vi: 'Đóng gói Docker đa tầng cùng quy trình triển khai tự động liên tục.',
    },
    items: [
      'Docker',
      'GitHub Actions / GitLab CI',
      'Vercel / Render / Aiven',
    ],
  },
  {
    id: 'linux-ha-obs',
    track: 'operations',
    title: { en: 'Linux HA & Observability', vi: 'Hạ Tầng Linux HA & Giám Sát' },
    summary: {
      en: 'High-availability clusters, centralized logging, and WAF protection.',
      vi: 'Cụm máy chủ sẵn sàng cao, tập trung log và bảo vệ tầng ứng dụng.',
    },
    items: [
      'Linux HA (Nginx, Keepalived, Ansible, ELK)',
      'Prometheus & Grafana',
      'Fail2ban & Nginx WAF',
    ],
  },
  {
    id: 'ai-integration',
    track: 'operations',
    title: { en: 'AI Engineering & AIOps', vi: 'AI Coding & AIOps' },
    summary: {
      en: 'AI-assisted coding workflows, multi-agent engineering, and automated incident root-cause diagnostics.',
      vi: 'Quy trình AI Coding & Multi-Agent tăng tốc phát triển cùng tự động phân tích nguyên nhân sự cố.',
    },
    items: [
      'Google Gemini AI SDK',
      'AI-Assisted Coding & Agents',
      'Autonomous Incident RCA (-95%)',
    ],
  },
];
