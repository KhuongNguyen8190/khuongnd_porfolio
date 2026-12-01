import type { Language } from '../types/portfolio';

export interface Translations {
  skipToContent: string;
  preloader: {
    terminalTitle: string;
    bootLines: string[];
    statusReady: string;
    skipButton: string;
    eyebrow: string;
    roleSubtitle: string;
    pillLeft: string;
    pillRight: string;
    startButton: string;
    preparingButton: string;
    dialogAriaLabel: string;
  };
  nav: {
    prologue: string;
    origin: string;
    skills: string;
    battleground: string;
    projects: string;
    demos: string;
    contact: string;
    primaryAriaLabel: string;
    mobileAriaLabel: string;
    openMenuAriaLabel: string;
    closeMenuAriaLabel: string;
  };
  controls: {
    langToggleLabel: string;
    printCv: string;
  };
  hero: {
    eyebrow: string;
    scrollCue: string;
    exploreProjects: string;
    contactCta: string;
    copyEmail: string;
    emailCopied: string;
    lensLabel: string;
    lenses: {
      all: string;
      devops: string;
      fullstack: string;
      ops: string;
    };
    telemetryTitle: string;
    telemetrySubtitle: string;
    liveStatus: string;
    architectureTitle: string;
    architectureSubtitle: string;
    featuredShowcaseLabel: string;
    viewProject: string;
    scrollHint: string;
  };
  origin: {
    chapterNum: string;
    title: string;
    subtitle: string;
    educationHeading: string;
    certHeading: string;
    mindsetHeading: string;
  };
  skills: {
    chapterNum: string;
    chapterEyebrow: string;
    title: string;
    subtitle: string;
    trackEngineering: string;
    trackOperations: string;
    aiSpotlightTitle: string;
    aiSpotlightSubtitle: string;
  };
  battleground: {
    chapterNum: string;
    chapterEyebrow: string;
    title: string;
    subtitle: string;
    companyBadge: string;
    periodLabel: string;
    scopeLabel: string;
    stageTitle: string;
    stepPrefix: string;
    prevStep: string;
    nextStep: string;
  };
  arsenal: {
    chapterNum: string;
    chapterEyebrow: string;
    title: string;
    subtitle: string;
    githubProfileLabel: string;
    syncLive: string;
    syncSnapshot: string;
    syncLoading: string;
    refreshSync: string;
    rawToggleShow: string;
    rawToggleHide: string;
    rawHeading: string;
    filters: {
      all: string;
      fullstack: string;
      ai: string;
      marketing: string;
      infra: string;
    };
    viewCaseStudy: string;
    caseStudyPreview: string;
    liveDemo: string;
    altDemo: string;
    sourceCode: string;
    capstoneBadge: string;
    capstoneLabel: string;
    viewReport: string;
    credentialsLabel: string;
    closeDialog: string;
    reposInProject: string;
    commitHighlights: string;
    techStackLabel: string;
    impactLabel: string;
    openLiveDemo: string;
    previewModeTab: string;
    caseStudyTab: string;
    viewportDesktop: string;
    viewportMobile: string;
    iframeNotice: string;
    openInNewTab: string;
    copyCreds: string;
    credsCopied: string;
    liveBadge: string;
    prevProjectAria: string;
    nextProjectAria: string;
    projectPageAria: string;
    repoRoleFrontend: string;
    repoRoleBackend: string;
    repoRoleFullstack: string;
  };
  aiopsSimulator: {
    badge: string;
    title: string;
    subtitle: string;
    triggerLabel: string;
    runningLabel: string;
    resetLabel: string;
    mttrBeforeLabel: string;
    mttrAfterLabel: string;
    logStreamHeading: string;
    rcaHeading: string;
    remediationHeading: string;
  };
  footer: {
    chapterNum: string;
    chapterEyebrow: string;
    title: string;
    subtitle: string;
    availability: string;
    copyEmail: string;
    copied: string;
    callPhone: string;
    visitGithub: string;
    printAction: string;
    copyright: string;
  };
  contactForm: {
    heading: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    scopeLabel: string;
    scopes: {
      devops: string;
      fullstack: string;
      ops: string;
      other: string;
    };
    messageLabel: string;
    messagePlaceholder: string;
    submitLabel: string;
    successHeading: string;
    successBody: string;
    mailtoFallback: string;
    errorRequired: string;
    errorEmail: string;
    addressLabel: string;
    educationHeading: string;
    certificatesHeading: string;
    interestsHeading: string;
  };
}

export type TranslationDictionary = Translations;

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    skipToContent: 'Skip to main content',
    preloader: {
      terminalTitle: 'portfolio // init',
      bootLines: [
        'Loading full-stack product architecture & interactive scenes',
        'Preparing live cloud demos & source repository index',
        'System ready — entering portfolio',
      ],
      statusReady: 'PORTFOLIO READY',
      skipButton: 'Start',
      eyebrow: 'PORTFOLIO · 2026',
      roleSubtitle: 'Full-Stack & DevOps Engineer',
      pillLeft: 'FULL-STACK · DEVOPS · AI',
      pillRight: '4 PRODUCTION SYSTEMS',
      startButton: 'Start',
      preparingButton: 'Preparing…',
      dialogAriaLabel: 'Portfolio entry screen',
    },
    nav: {
      prologue: 'Prologue',
      origin: 'Background',
      skills: 'Skills & AI',
      battleground: 'Experience',
      projects: 'Projects',
      demos: 'Demos',
      contact: 'Contact',
      primaryAriaLabel: 'Primary chapter navigation',
      mobileAriaLabel: 'Mobile chapter navigation',
      openMenuAriaLabel: 'Open navigation menu',
      closeMenuAriaLabel: 'Close navigation menu',
    },
    controls: {
      langToggleLabel: 'Switch language to Vietnamese',
      printCv: 'Print CV Summary',
    },
    hero: {
      eyebrow: '01 · FULL-STACK & DEVOPS ENGINEER',
      scrollCue: 'Scroll to explore',
      exploreProjects: 'Explore Demo Projects',
      contactCta: 'Contact',
      copyEmail: 'Copy Email',
      emailCopied: 'Email Copied',
      lensLabel: 'Focus Area',
      lenses: {
        all: 'Overview',
        devops: 'DevOps & Cloud',
        fullstack: 'Full-Stack Web & POS',
        ops: 'Observability & AI',
      },
      telemetryTitle: 'Production Delivery Metrics',
      telemetrySubtitle: 'Verified outcomes across live cloud deployments and Linux HA systems',
      liveStatus: 'OPEN TO COLLABORATE · HCMC & REMOTE',
      architectureTitle: 'End-to-End Product Architecture',
      architectureSubtitle: 'UI/UX · Backend API · Realtime & DB · Cloud & AI',
      featuredShowcaseLabel: 'Live Demo Spotlight',
      viewProject: 'Inspect Demo',
      scrollHint: 'Scroll to explore',
    },
    origin: {
      chapterNum: '06',
      title: 'Education, Credentials & Mindset',
      subtitle:
        'Hands-on software engineering paired with ongoing Computer Science studies and calm decision-making under pressure.',
      educationHeading: 'Academic Foundation',
      certHeading: 'Language & Certification',
      mindsetHeading: 'Strategic Habits',
    },
    skills: {
      chapterNum: '03',
      chapterEyebrow: '03 · SKILLS & AI ENGINEERING',
      title: 'Full-Stack, Cloud & AI',
      subtitle:
        'End-to-end product engineering paired with Linux HA infrastructure and Google Gemini AI integration.',
      trackEngineering: 'Track A · Full-Stack Engineering',
      trackOperations: 'Track B · DevOps, Cloud & AI Integration',
      aiSpotlightTitle: 'AI-Powered Engineering',
      aiSpotlightSubtitle:
        'From AI-assisted coding & agentic engineering workflows to automated incident root-cause diagnostics (-95% MTTR).',
    },
    battleground: {
      chapterNum: '02',
      chapterEyebrow: '02 · PRODUCTION EXPERIENCE',
      title: 'ALI Technology JSC',
      subtitle: '05/2026 – 10/2026 · 6 Months · Junior DevOps & System Engineer',
      companyBadge: 'ALI TECHNOLOGY JSC',
      periodLabel: 'Tenure',
      scopeLabel: 'Production Scope',
      stageTitle: 'Production Engineering Impact',
      stepPrefix: 'PILLAR',
      prevStep: 'Previous pillar',
      nextStep: 'Next pillar',
    },
    arsenal: {
      chapterNum: '04',
      chapterEyebrow: '04 · FEATURED PROJECTS',
      title: 'Production Systems',
      subtitle: '4 full-stack builds, 3 live cloud demos & 7 open GitHub repositories.',
      githubProfileLabel: 'GitHub Profile',
      syncLive: 'Live GitHub API',
      syncSnapshot: 'Verified Snapshot',
      syncLoading: 'Syncing GitHub…',
      refreshSync: 'Refresh Sync',
      rawToggleShow: 'Show All 7 GitHub Repositories',
      rawToggleHide: 'Hide 7 GitHub Repositories',
      rawHeading: 'Complete 7-Repository Index (@KhuongNguyen8190)',
      filters: {
        all: 'All Projects',
        fullstack: 'Full-Stack & POS',
        ai: 'Gemini AI',
        marketing: 'MarTech & Lead Gen',
        infra: 'Network & Security',
      },
      viewCaseStudy: 'Case Study & Architecture',
      caseStudyPreview: 'Case Study & Preview',
      liveDemo: 'Live Demo',
      altDemo: 'Mirror Demo',
      sourceCode: 'Source Repo',
      capstoneBadge: 'Enterprise Network Capstone',
      capstoneLabel: 'SD-WAN Enterprise Capstone',
      viewReport: 'View Full Report',
      credentialsLabel: 'Test Credentials',
      closeDialog: 'Close case study dialog',
      reposInProject: 'Linked GitHub Repositories',
      commitHighlights: 'Architecture & Implementation Highlights',
      techStackLabel: 'Technology Stack',
      impactLabel: 'Key Engineering Outcomes',
      openLiveDemo: 'Live Demo',
      previewModeTab: 'Live Preview',
      caseStudyTab: 'Architecture & Case Study',
      viewportDesktop: 'Desktop 1280px',
      viewportMobile: 'Mobile 390px',
      iframeNotice:
        'Embedded live cloud deployment. If blocked by browser settings or waking from cold start, open directly in a new tab.',
      openInNewTab: 'Open in New Tab',
      copyCreds: 'Copy Credentials',
      credsCopied: 'Credentials Copied',
      liveBadge: 'Live App',
      prevProjectAria: 'Previous project',
      nextProjectAria: 'Next project',
      projectPageAria: 'Select project',
      repoRoleFrontend: 'Frontend',
      repoRoleBackend: 'Backend',
      repoRoleFullstack: 'Full-Stack',
    },
    aiopsSimulator: {
      badge: 'AI-POWERED ENGINEERING',
      title: 'Gemini AI Diagnostics',
      subtitle:
        'Automated telemetry correlation and root-cause analysis from 30 minutes to under 10 seconds.',
      triggerLabel: 'Run AI Triage Demo',
      runningLabel: 'Correlating Telemetry & Logs…',
      resetLabel: 'Reset Demo',
      mttrBeforeLabel: 'Manual Triage',
      mttrAfterLabel: 'Gemini AI RCA',
      logStreamHeading: 'Multi-Tier Telemetry Stream',
      rcaHeading: 'Isolated Root Cause',
      remediationHeading: 'Recommended Remediation',
    },
    footer: {
      chapterNum: '06',
      chapterEyebrow: '06 · EDUCATION & CONTACT',
      title: 'Education & Contact',
      subtitle: 'Open for Full-Stack, DevOps & AI engineering roles or freelance collaboration.',
      availability: 'Open to Collaborate · HCMC & Remote',
      copyEmail: 'Copy Email',
      copied: 'Email Copied',
      callPhone: 'Call / Zalo',
      visitGithub: 'GitHub',
      printAction: 'Print / Save PDF',
      copyright: '© 2026 Nguyen Duy Khuong · Full-Stack & DevOps Engineer.',
    },
    contactForm: {
      heading: 'Start a Conversation',
      subtitle: 'Share your project scope or role details to open a pre-filled brief or copy my email directly.',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g. Tran Minh / Engineering Lead',
      emailLabel: 'Reply Email',
      emailPlaceholder: 'you@company.com',
      scopeLabel: 'Topic',
      scopes: {
        devops: 'DevOps, Linux HA & Cloud Infrastructure',
        fullstack: 'Full-Stack Web App / POS / VietQR System',
        ops: 'Observability & Google Gemini AI Integration',
        other: 'Engineering Role or Freelance Consultation',
      },
      messageLabel: 'Project or Role Brief',
      messagePlaceholder: 'Timeline, target stack, or architecture goals…',
      submitLabel: 'Prepare Email Brief',
      successHeading: 'Brief Ready',
      successBody: 'Your inquiry is validated. Open your email client below or copy ngkhg8190@gmail.com directly.',
      mailtoFallback: 'Open in Email Client',
      errorRequired: 'Please complete this field before submitting.',
      errorEmail: 'Please enter a valid email address.',
      addressLabel: 'Location',
      educationHeading: 'Education & Credentials',
      certificatesHeading: 'Language Certification',
      interestsHeading: 'Interests',
    },
  },
  vi: {
    skipToContent: 'Chuyển tới nội dung chính',
    preloader: {
      terminalTitle: 'portfolio // khởi tạo',
      bootLines: [
        'Đang tải kiến trúc sản phẩm Full-Stack & khung cảnh tương tác',
        'Đang chuẩn bị bản demo trực tuyến & danh mục mã nguồn',
        'Hệ thống sẵn sàng — vào portfolio',
      ],
      statusReady: 'SẴN SÀNG',
      skipButton: 'Bắt Đầu',
      eyebrow: 'HỒ SƠ NĂNG LỰC · 2026',
      roleSubtitle: 'Kỹ Sư Full-Stack & DevOps',
      pillLeft: 'FULL-STACK · DEVOPS · AI',
      pillRight: '4 HỆ THỐNG PRODUCTION',
      startButton: 'Bắt Đầu',
      preparingButton: 'Đang chuẩn bị…',
      dialogAriaLabel: 'Màn hình khởi đầu portfolio',
    },
    nav: {
      prologue: 'Mở đầu',
      origin: 'Nền tảng',
      skills: 'Kỹ năng & AI',
      battleground: 'Kinh nghiệm',
      projects: 'Dự án',
      demos: 'Video Demo',
      contact: 'Liên hệ',
      primaryAriaLabel: 'Điều hướng chương chính',
      mobileAriaLabel: 'Điều hướng chương trên di động',
      openMenuAriaLabel: 'Mở danh mục chương',
      closeMenuAriaLabel: 'Đóng danh mục chương',
    },
    controls: {
      langToggleLabel: 'Chuyển ngôn ngữ sang tiếng Anh',
      printCv: 'In tóm tắt CV',
    },
    hero: {
      eyebrow: '01 · KỸ SƯ FULL-STACK & DEVOPS',
      scrollCue: 'Cuộn để khám phá',
      exploreProjects: 'Xem Dự Án Demo',
      contactCta: 'Liên Hệ',
      copyEmail: 'Sao chép Email',
      emailCopied: 'Đã sao chép Email',
      lensLabel: 'Trọng tâm',
      lenses: {
        all: 'Tổng quan',
        devops: 'DevOps & Cloud',
        fullstack: 'Full-Stack Web & POS',
        ops: 'Giám sát & AI',
      },
      telemetryTitle: 'Chỉ Số Triển Khai Thực Tế',
      telemetrySubtitle: 'Kết quả đo lường từ các sản phẩm chạy live và hạ tầng Linux HA',
      liveStatus: 'SẴN SÀNG HỢP TÁC · TP.HCM & REMOTE',
      architectureTitle: 'Kiến Trúc Sản Phẩm Toàn Diện',
      architectureSubtitle: 'UI/UX · Backend API · Realtime & DB · Cloud & AI',
      featuredShowcaseLabel: 'Tiêu Điểm Demo Live',
      viewProject: 'Xem Chi Tiết',
      scrollHint: 'Cuộn để khám phá',
    },
    origin: {
      chapterNum: '06',
      title: 'Học Vấn, Chứng Chỉ & Tư Duy',
      subtitle:
        'Kết hợp kỹ nghệ phần mềm thực tế, liên thông đại học CNTT và tư duy giải quyết vấn đề điềm tĩnh.',
      educationHeading: 'Hành Trình Học Vấn',
      certHeading: 'Ngoại Ngữ & Chứng Chỉ',
      mindsetHeading: 'Sở Thích Chiến Lược',
    },
    skills: {
      chapterNum: '03',
      chapterEyebrow: '03 · KỸ NĂNG & TÍCH HỢP AI',
      title: 'Full-Stack, Cloud & AI',
      subtitle:
        'Phát triển sản phẩm trọn vẹn kết hợp hạ tầng Linux HA và tích hợp Google Gemini AI.',
      trackEngineering: 'Trục A · Kỹ Nghệ Full-Stack',
      trackOperations: 'Trục B · DevOps, Cloud & Tích Hợp AI',
      aiSpotlightTitle: 'Kỹ Nghệ Ứng Dụng AI',
      aiSpotlightSubtitle:
        'Từ quy trình AI Coding & Agentic Workflow tăng tốc phát triển Full-Stack đến tự động truy vết sự cố giảm 95% MTTR.',
    },
    battleground: {
      chapterNum: '02',
      chapterEyebrow: '02 · KINH NGHIỆM THỰC TẾ',
      title: 'ALI Technology JSC',
      subtitle: '05/2026 – 10/2026 · 6 Tháng · Junior DevOps & Kỹ Sư Hệ Thống',
      companyBadge: 'CÔNG TY CP CÔNG NGHỆ ALI',
      periodLabel: 'Thời gian',
      scopeLabel: 'Phạm vi hệ thống',
      stageTitle: 'Dấu Ấn Kỹ Thuật Production',
      stepPrefix: 'TRỤ CỘT',
      prevStep: 'Trụ cột trước',
      nextStep: 'Trụ cột tiếp theo',
    },
    arsenal: {
      chapterNum: '04',
      chapterEyebrow: '04 · DỰ ÁN TIÊU BIỂU',
      title: 'Sản Phẩm Thực Tế',
      subtitle: '4 sản phẩm Full-Stack, 3 bản demo trực tuyến & 7 repository mã nguồn trên GitHub.',
      githubProfileLabel: 'Hồ sơ GitHub',
      syncLive: 'GitHub API Trực tiếp',
      syncSnapshot: 'Dữ liệu Xác thực',
      syncLoading: 'Đang đồng bộ GitHub…',
      refreshSync: 'Làm mới dữ liệu',
      rawToggleShow: 'Xem Danh Mục 7 Repository GitHub',
      rawToggleHide: 'Thu gọn 7 Repository GitHub',
      rawHeading: 'Danh Mục 7 Repository (@KhuongNguyen8190)',
      filters: {
        all: 'Tất cả dự án',
        fullstack: 'Full-Stack & POS',
        ai: 'Gemini AI',
        marketing: 'MarTech & Bán hàng',
        infra: 'Mạng & Bảo mật',
      },
      viewCaseStudy: 'Xem Chi Tiết Kiến Trúc',
      caseStudyPreview: 'Chi tiết & Xem trước',
      liveDemo: 'Demo Trực Tiếp',
      altDemo: 'Link Dự Phòng',
      sourceCode: 'Mã nguồn',
      capstoneBadge: 'Đồ Án Mạng Doanh Nghiệp',
      capstoneLabel: 'Đồ Án Mạng SD-WAN Doanh Nghiệp',
      viewReport: 'Xem Báo Cáo',
      credentialsLabel: 'Tài khoản trải nghiệm',
      closeDialog: 'Đóng hộp thoại chi tiết dự án',
      reposInProject: 'Các Repository GitHub Liên Kết',
      commitHighlights: 'Điểm Nhấn Kiến Trúc & Triển Khai',
      techStackLabel: 'Công Nghệ Sử Dụng',
      impactLabel: 'Kết Quả Kỹ Thuật Đạt Được',
      openLiveDemo: 'Xem Demo Trực Tiếp',
      previewModeTab: 'Xem trực tiếp',
      caseStudyTab: 'Kiến trúc & Case Study',
      viewportDesktop: 'Máy tính 1280px',
      viewportMobile: 'Di động 390px',
      iframeNotice:
        'Bản triển khai cloud trực tiếp. Nếu trình duyệt chặn khung nhúng hoặc server đang khởi động lại, hãy mở trong tab mới.',
      openInNewTab: 'Mở Trong Tab Mới',
      copyCreds: 'Sao Chép Tài Khoản',
      credsCopied: 'Đã Sao Chép',
      liveBadge: 'Đang Chạy Live',
      prevProjectAria: 'Dự án trước',
      nextProjectAria: 'Dự án tiếp theo',
      projectPageAria: 'Chọn dự án',
      repoRoleFrontend: 'Frontend',
      repoRoleBackend: 'Backend',
      repoRoleFullstack: 'Full-Stack',
    },
    aiopsSimulator: {
      badge: 'KỸ NGHỆ ỨNG DỤNG AI',
      title: 'Chẩn Đoán Gemini AI',
      subtitle:
        'Đối chiếu telemetry và truy vết nguyên nhân gốc từ 30 phút xuống dưới 10 giây.',
      triggerLabel: 'Chạy Mô Phỏng AI RCA',
      runningLabel: 'Đang đối chiếu Telemetry & Log…',
      resetLabel: 'Chạy lại mô phỏng',
      mttrBeforeLabel: 'Tra cứu thủ công',
      mttrAfterLabel: 'Gemini AI RCA',
      logStreamHeading: 'Luồng Telemetry Đa Tầng',
      rcaHeading: 'Nguyên Nhân Gốc Khoanh Vùng',
      remediationHeading: 'Phương Án Khắc Phục Đề Xuất',
    },
    footer: {
      chapterNum: '06',
      chapterEyebrow: '06 · HỌC VẤN & LIÊN HỆ',
      title: 'Học Vấn & Liên Hệ',
      subtitle: 'Sẵn sàng cho vị trí kỹ sư Full-Stack, DevOps, AI hoặc hợp tác dự án freelance.',
      availability: 'Sẵn sàng hợp tác · TP.HCM & Làm việc từ xa',
      copyEmail: 'Sao chép Email',
      copied: 'Đã sao chép',
      callPhone: 'Gọi / Zalo',
      visitGithub: 'GitHub',
      printAction: 'In / Lưu PDF',
      copyright: '© 2026 Nguyễn Duy Khương · Kỹ Sư Full-Stack & DevOps.',
    },
    contactForm: {
      heading: 'Trao Đổi Công Việc',
      subtitle: 'Chia sẻ nhanh phạm vi dự án hoặc vị trí để mở email soạn sẵn hoặc sao chép địa chỉ liên hệ.',
      nameLabel: 'Tên của bạn',
      namePlaceholder: 'VD: Anh Minh / Engineering Lead',
      emailLabel: 'Email phản hồi',
      emailPlaceholder: 'ban@congty.com',
      scopeLabel: 'Chủ đề',
      scopes: {
        devops: 'DevOps, Linux HA & Hạ tầng Cloud',
        fullstack: 'Web App Full-Stack / POS / VietQR',
        ops: 'Giám sát hệ thống & Tích hợp Google Gemini AI',
        other: 'Vị trí kỹ sư hoặc Hợp tác Freelance',
      },
      messageLabel: 'Mô tả ngắn yêu cầu',
      messagePlaceholder: 'Thời gian dự kiến, công nghệ hoặc mục tiêu hệ thống…',
      submitLabel: 'Chuẩn bị Email Liên Hệ',
      successHeading: 'Đã Sẵn Sàng Gửi',
      successBody: 'Thông tin đã hợp lệ. Mở trình gửi Email bên dưới hoặc sao chép ngkhg8190@gmail.com.',
      mailtoFallback: 'Mở ứng dụng Email',
      errorRequired: 'Vui lòng nhập thông tin vào trường này.',
      errorEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
      addressLabel: 'Địa chỉ',
      educationHeading: 'Học Vấn & Chứng Chỉ',
      certificatesHeading: 'Chứng Chỉ Ngoại Ngữ',
      interestsHeading: 'Sở Thích',
    },
  },
};
