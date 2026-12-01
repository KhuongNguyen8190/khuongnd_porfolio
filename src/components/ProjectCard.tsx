import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Copy,
  FolderGit2,
  KeyRound,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../context/PreferencesContext';
import type {
  GitHubRepoRef,
  Language,
  LiveGitHubRepo,
  PortfolioProject,
} from '../types/portfolio';

export interface ProjectCardProps {
  project: PortfolioProject;
  repoMap: Record<string, LiveGitHubRepo>;
  onOpenDetail?: (project: PortfolioProject) => void;
  onInspect?: (project: PortfolioProject) => void;
  highlighted?: boolean;
  index?: number;
  ref?: React.Ref<HTMLElement>;
  disableEntryMotion?: boolean;
}

const CATEGORY_BADGE_STYLES: Record<PortfolioProject['category'], string> = {
  fullstack: 'border-[#0F766E]/30 bg-[#0F766E]/8 text-[#0F5E57]',
  ai: 'border-[#1E3A5F]/25 bg-[#1E3A5F]/8 text-[#1E3A5F]',
  marketing: 'border-[#9A3412]/25 bg-[#9A3412]/8 text-[#7C2D12]',
  infra: 'border-[#1F2937]/25 bg-[#1F2937]/8 text-[#1F2937]',
};

const LANGUAGE_DOT_STYLES: Record<string, string> = {
  JavaScript: 'bg-[#CA8A04]',
  TypeScript: 'bg-[#0369A1]',
  Java: 'bg-[#C2410C]',
  PHP: 'bg-[#475569]',
  Python: 'bg-[#15803D]',
  HTML: 'bg-[#BE123C]',
  CSS: 'bg-[#0E7490]',
};

export function ProjectDate({
  iso,
  lang,
  className = '',
}: {
  iso: string;
  lang: Language;
  className?: string;
}) {
  const parsed = new Date(iso);
  const formatted = Number.isNaN(parsed.getTime())
    ? iso
    : new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-US', {
      year: 'numeric',
      month: 'short',
    }).format(parsed);

  return (
    <time dateTime={iso} className={className}>
      {formatted}
    </time>
  );
}

export function RepoLanguageTag({
  language,
  className = '',
}: {
  language: string;
  className?: string;
}) {
  const dotColor = LANGUAGE_DOT_STYLES[language] ?? 'bg-slate-500';
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`.trim()}>
      <span className={`size-2 rounded-full ${dotColor}`} aria-hidden="true" />
      <span>{language}</span>
    </span>
  );
}

function resolveRepoMeta(
  repo: GitHubRepoRef,
  repoMap: Record<string, LiveGitHubRepo>,
) {
  const live = repoMap[repo.name];
  return {
    href: live?.html_url ?? repo.url,
    language: live?.language ?? repo.language,
  };
}

function resolveHostLabel(url?: string): string {
  if (!url) return 'github.com/KhuongNguyen8190';
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * Picks 5-6 representative technologies spanning Frontend, Backend, Database/AI,
 * and Cloud/Infra so full-stack breadth is immediately legible on the card.
 */
function selectRepresentativeStack(stack: string[], max = 6): string[] {
  if (stack.length <= max) return stack;

  const buckets: RegExp[] = [
    /(next\.js|react\b|typescript|vite|tailwind)/i,
    /(spring boot|laravel|java\b|php\b|node)/i,
    /(postgres|mysql|sqlite|redis|sanctum|security)/i,
    /(gemini|ai|chatbot|stomp|sockjs|sepay|vietqr|webhook|recharts|zustand|zod)/i,
    /(docker|github actions|ci\/cd|vercel|render|aiven)/i,
  ];

  const picked: string[] = [];
  const pickedSet = new Set<string>();

  for (const pattern of buckets) {
    const match = stack.find((item) => !pickedSet.has(item) && pattern.test(item));
    if (match && picked.length < max) {
      picked.push(match);
      pickedSet.add(match);
    }
  }

  for (const item of stack) {
    if (picked.length >= max) break;
    if (!pickedSet.has(item)) {
      picked.push(item);
      pickedSet.add(item);
    }
  }

  // Preserve original architectural ordering
  return stack.filter((item) => pickedSet.has(item));
}

export function ProjectCard({
  project,
  repoMap,
  onOpenDetail,
  onInspect,
  highlighted = false,
  index,
  ref,
}: ProjectCardProps) {
  const { lang, t, pick } = usePreferences();
  const [copiedCreds, setCopiedCreds] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const title = pick(project.title);
  const tagline = pick(project.tagline);
  const previewAlt = pick(project.previewAlt);
  const visibleStack = selectRepresentativeStack(project.techStack, 4);
  const remainingTechCount = Math.max(0, project.techStack.length - visibleStack.length);
  const hostLabel = resolveHostLabel(project.liveDemoUrl);
  const openDetailHandler = onOpenDetail ?? onInspect;

  const caseStudyButtonLabel = t.arsenal.caseStudyPreview;

  const handleCopyCredentials = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!project.demoCredentials) return;
    try {
      await navigator.clipboard.writeText(project.demoCredentials);
      setCopiedCreds(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCreds(false);
      }, 2200);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  const imageNode = (
    <div className="relative overflow-hidden rounded-[6px] border border-[#111113]/14 bg-[#111113]">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#111113] px-3 py-1.5 font-mono text-[10px] tracking-[0.06em] text-[#CBD5E1]">
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`size-1.5 shrink-0 rounded-full ${
              project.liveDemoUrl ? 'bg-[#2DD4BF]' : 'bg-[#94A3B8]'
            }`}
          />
          <span className="truncate font-medium text-[#E2E8F0]">{hostLabel}</span>
        </span>
        <span className="shrink-0 rounded-[4px] border border-[#2DD4BF]/35 bg-[#0F766E]/25 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.12em] text-[#5EEAD4] uppercase">
          {project.liveDemoUrl ? 'LIVE' : 'CODE'}
        </span>
      </div>
      <div className="relative aspect-[16/5.4] w-full overflow-hidden sm:aspect-[16/5.6]">
        <img
          src={project.previewImage}
          alt={previewAlt}
          width={1280}
          height={720}
          loading="eager"
          decoding="async"
          className="h-full w-full object-cover object-top transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111113]/45 via-transparent to-transparent"
        />
      </div>
    </div>
  );

  return (
    <article
      ref={ref}
      className={[
        'group relative flex h-full flex-col justify-between gap-2 rounded-[8px] border bg-[#F7F6F2]/96 p-3 text-[#111113] sm:gap-2.5 sm:p-3.5',
        'transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        highlighted
          ? 'border-[#0F766E] shadow-[0_24px_50px_-18px_rgba(17,17,19,0.36)]'
          : 'border-[#111113]/18 shadow-[0_18px_38px_-18px_rgba(17,17,19,0.28)] hover:border-[#0F766E]/70',
      ].join(' ')}
    >
      <div className="space-y-2">
        {openDetailHandler ? (
          <button
            type="button"
            onClick={() => openDetailHandler(project)}
            aria-label={`${caseStudyButtonLabel} — ${title}`}
            className="block w-full cursor-pointer rounded-[8px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          >
            {imageNode}
          </button>
        ) : (
          imageNode
        )}

        {/* Top Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {typeof index === 'number' ? (
              <span className="rounded-[4px] border border-[#0F766E]/30 bg-[#0F766E]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] text-[#0F5E57]">
                0{index + 1}
              </span>
            ) : null}
            <span
              className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] uppercase ${CATEGORY_BADGE_STYLES[project.category]}`}
            >
              {t.arsenal.filters[project.category]}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium tracking-[0.04em] text-[#475569]">
            <Calendar className="size-3 shrink-0" aria-hidden="true" />
            {project.period}
          </span>
        </div>

        {/* Display Title + Full 2-3 Line Description */}
        <div>
          <h3 className="font-display line-clamp-1 text-[16px] leading-[1.2] font-extrabold tracking-[-0.025em] text-[#111113] sm:text-[17px]">
            {title}
          </h3>
          <p className="mt-1 line-clamp-2 text-[12.5px] leading-[1.45] text-[#273449] sm:text-[13px]">
            {tagline}
          </p>
        </div>

        {/* 5-6 Representative Tech Tags (FE + BE + DB/AI/Cloud) */}
        <ul
          role="list"
          className="flex flex-wrap gap-1.5"
          aria-label={t.arsenal.techStackLabel}
        >
          {visibleStack.map((tech) => (
            <li
              key={tech}
              className="rounded-[4px] border border-[#111113]/14 bg-white px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#1E293B]"
            >
              {tech}
            </li>
          ))}
          {remainingTechCount > 0 ? (
            <li className="rounded-[4px] border border-[#111113]/10 bg-[#F1EFE9] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#475569]">
              +{remainingTechCount}
            </li>
          ) : null}
        </ul>

        {/* 1-Tap Copy Test Credentials Box (Zero Clipping on 390px Mobile) */}
        {project.demoCredentials ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#0F766E]/28 bg-[#0F766E]/6 px-2.5 py-1.5 text-[11px] text-[#111113]">
            <div className="flex min-w-0 flex-1 items-start gap-2">
              <KeyRound
                className="mt-0.5 size-3.5 shrink-0 text-[#0F766E]"
                aria-hidden="true"
              />
              <code className="break-words whitespace-normal font-mono text-[11px] leading-[1.45] font-semibold text-[#111113]">
                {project.demoCredentials}
              </code>
            </div>
            <button
              type="button"
              onClick={handleCopyCredentials}
              aria-label={copiedCreds ? t.arsenal.credsCopied : t.arsenal.copyCreds}
              className="inline-flex min-h-[28px] shrink-0 cursor-pointer items-center gap-1 rounded-[4px] border border-[#0F766E]/35 bg-white px-2 py-1 font-mono text-[10px] font-bold tracking-[0.06em] text-[#0F5E57] uppercase transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
            >
              {copiedCreds ? (
                <Check className="size-3 shrink-0" aria-hidden="true" />
              ) : (
                <Copy className="size-3 shrink-0" aria-hidden="true" />
              )}
              <span>
                {copiedCreds
                  ? lang === 'vi'
                    ? 'Đã chép'
                    : 'Copied'
                  : lang === 'vi'
                    ? 'Sao chép'
                    : 'Copy'}
              </span>
            </button>
            <span className="sr-only" aria-live="polite">
              {copiedCreds ? t.arsenal.credsCopied : ''}
            </span>
          </div>
        ) : null}
      </div>

      {/* Footer: Repo Links + Dual Action Buttons */}
      <footer className="space-y-2 border-t border-[#111113]/12 pt-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {project.repos.map((repo) => {
            const resolved = resolveRepoMeta(repo, repoMap);
            return (
              <a
                key={repo.name}
                href={resolved.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold text-[#334155] transition-colors duration-150 hover:text-[#0F766E]"
              >
                <FolderGit2 className="size-3 shrink-0" aria-hidden="true" />
                <span>{pick(repo.label)}</span>
                <span aria-hidden="true" className="opacity-35">
                  /
                </span>
                <RepoLanguageTag language={resolved.language} />
              </a>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {openDetailHandler ? (
            <button
              type="button"
              onClick={() => openDetailHandler(project)}
              className="group/btn inline-flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-[#111113] bg-[#111113] px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#F7F6F2] transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E]"
            >
              <span>{caseStudyButtonLabel}</span>
              <ArrowRight
                className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-1 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </button>
          ) : null}

          {project.liveDemoUrl ? (
            <a
              href={project.liveDemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group/live inline-flex min-h-[34px] shrink-0 items-center justify-center gap-1 rounded-[4px] border border-[#0F766E]/45 bg-white px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#0F5E57] transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
            >
              <span>{t.arsenal.openLiveDemo}</span>
              <ArrowUpRight
                className="size-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/live:translate-x-0.5 group-hover/live:-translate-y-0.5 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </a>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
