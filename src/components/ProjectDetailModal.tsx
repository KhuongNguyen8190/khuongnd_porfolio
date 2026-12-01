import {
  ArrowUpRight,
  Calendar,
  Check,
  Code2,
  Copy,
  FolderGit2,
  KeyRound,
  Layers,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import {
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { usePreferences } from '../context/PreferencesContext';
import type { LiveGitHubRepo, PortfolioProject } from '../types/portfolio';
import { ProjectDate, RepoLanguageTag } from './ProjectCard';

export type ProjectModalTab = 'case-study' | 'preview';

export interface ProjectDetailModalProps {
  project: PortfolioProject | null;
  repoMap: Record<string, LiveGitHubRepo>;
  initialTab?: ProjectModalTab;
  onClose: () => void;
}

export function ProjectDetailModal({
  project,
  repoMap,
  initialTab = 'case-study',
  onClose,
}: ProjectDetailModalProps) {
  const { lang, t, pick } = usePreferences();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const tabCaseRef = useRef<HTMLButtonElement | null>(null);
  const tabPreviewRef = useRef<HTMLButtonElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Keep last project rendered during exit transition so @starting-style exit stays filled
  const [prevProject, setPrevProject] = useState<PortfolioProject | null>(project);
  const [renderedProject, setRenderedProject] = useState<PortfolioProject | null>(project);
  const [activeTab, setActiveTab] = useState<ProjectModalTab>('case-study');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [copiedCreds, setCopiedCreds] = useState(false);

  if (project !== prevProject) {
    setPrevProject(project);
    if (project) {
      setRenderedProject(project);
      setActiveTab(
        initialTab === 'preview' && project.liveDemoUrl ? 'preview' : 'case-study',
      );
      setViewportMode('desktop');
      setCopiedCreds(false);
    }
  }

  const uid = useId();
  const titleId = `${uid}-title`;
  const tabCaseId = `${uid}-tab-case`;
  const tabPreviewId = `${uid}-tab-preview`;
  const panelCaseId = `${uid}-panel-case`;
  const panelPreviewId = `${uid}-panel-preview`;

  // Synchronize native <dialog>.showModal() / .close() with prop state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (project) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (bodyRef.current) {
        bodyRef.current.scrollTop = 0;
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [project]);

  // Native close event + Safari fallback for closedby="any" light-dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const handleClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
    };
    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native <dialog closedby="any"> (e.g. Safari):
    // Require pointerdown AND pointerup outside dialog rect so text-selection drags don't dismiss.
    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype;

    if (!supportsClosedBy) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);

      return () => {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const currentProject = project ?? renderedProject;
  const hasLivePreview = Boolean(currentProject?.liveDemoUrl);

  const handleRequestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    } else {
      onClose();
    }
  };

  const handleCopyCredentials = async () => {
    if (!currentProject?.demoCredentials) return;
    try {
      await navigator.clipboard.writeText(currentProject.demoCredentials);
      setCopiedCreds(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCreds(false);
      }, 2200);
    } catch {
      // Clipboard API unavailable
    }
  };

  // Prevent App.tsx global arrow/page keydown handler from scrubbing slides while modal is open
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'PageUp' ||
      event.key === 'PageDown'
    ) {
      event.stopPropagation();
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!hasLivePreview) return;
    if (
      event.key === 'ArrowRight' ||
      event.key === 'ArrowLeft' ||
      event.key === 'Home' ||
      event.key === 'End'
    ) {
      event.preventDefault();
      event.stopPropagation();
      const next: ProjectModalTab =
        event.key === 'Home'
          ? 'case-study'
          : event.key === 'End'
            ? 'preview'
            : activeTab === 'case-study'
              ? 'preview'
              : 'case-study';
      setActiveTab(next);
      if (next === 'case-study') {
        tabCaseRef.current?.focus();
      } else {
        tabPreviewRef.current?.focus();
      }
    }
  };

  const tabCaseLabel = t.arsenal.caseStudyTab;
  const tabPreviewLabel = t.arsenal.previewModeTab;

  const title = currentProject ? pick(currentProject.title) : '';
  const role = currentProject ? pick(currentProject.role) : '';
  const story = currentProject ? pick(currentProject.story) : '';
  const impacts: string[] = currentProject ? currentProject.impactBullets[lang] : [];

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      data-lenis-prevent=""
      onKeyDown={handleDialogKeyDown}
      className={[
        // NEVER set display unconditionally on <dialog>; scope flex to [open]
        'm-auto max-h-[90dvh] w-[min(96vw,1060px)] max-w-none flex-col overflow-hidden rounded-[8px] border border-[#111113]/22 bg-[#F7F6F2] p-0 text-[#111113] shadow-[0_32px_90px_-24px_rgba(17,17,19,0.65)]',
        'open:flex [&:modal]:overscroll-contain',
      ].join(' ')}
    >
      {currentProject ? (
        <>
          {/* Modal Sticky Editorial Header */}
          <header className="shrink-0 border-b border-[#111113]/14 bg-[#EFECE6] px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] font-semibold tracking-[0.1em] text-[#475569] uppercase">
                  <span className="rounded-[4px] border border-[#0F766E]/35 bg-[#0F766E]/10 px-2 py-0.5 font-bold text-[#0F5E57]">
                    {t.arsenal.filters[currentProject.category]}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3 shrink-0" aria-hidden="true" />
                    {currentProject.period}
                  </span>
                  <span aria-hidden="true" className="opacity-35">
                    /
                  </span>
                  <span className="text-[#1E293B]">{role}</span>
                </div>

                <h2
                  id={titleId}
                  className="font-display text-balance text-lg leading-[1.12] font-extrabold tracking-[-0.03em] text-[#111113] sm:text-2xl"
                >
                  {title}
                </h2>
              </div>

              <button
                type="button"
                autoFocus
                onClick={handleRequestClose}
                aria-label={t.arsenal.closeDialog}
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-[#111113]/18 bg-white text-[#111113] transition-[border-color,background-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#111113] hover:bg-[#111113] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Tab Bar + Quick External Action */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#111113]/10 pt-3">
              <div
                role="tablist"
                aria-label={
                  lang === 'vi' ? 'Chế độ xem dự án' : 'Project detail views'
                }
                className="inline-flex flex-wrap items-center gap-1.5"
              >
                <button
                  ref={tabCaseRef}
                  id={tabCaseId}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'case-study'}
                  aria-controls={panelCaseId}
                  tabIndex={activeTab === 'case-study' ? 0 : -1}
                  onClick={() => setActiveTab('case-study')}
                  onKeyDown={handleTabKeyDown}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.05em] transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                    activeTab === 'case-study'
                      ? 'border-[#111113] bg-[#111113] text-[#FAF9F5]'
                      : 'border-[#111113]/16 bg-white text-[#334155] hover:border-[#0F766E] hover:text-[#0F5E57]'
                  }`}
                >
                  <Layers className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{tabCaseLabel}</span>
                </button>

                {hasLivePreview ? (
                  <button
                    ref={tabPreviewRef}
                    id={tabPreviewId}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'preview'}
                    aria-controls={panelPreviewId}
                    tabIndex={activeTab === 'preview' ? 0 : -1}
                    onClick={() => setActiveTab('preview')}
                    onKeyDown={handleTabKeyDown}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[6px] border px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.05em] transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                      activeTab === 'preview'
                        ? 'border-[#0F766E] bg-[#0F766E] text-white'
                        : 'border-[#111113]/16 bg-white text-[#334155] hover:border-[#0F766E] hover:text-[#0F5E57]'
                    }`}
                  >
                    <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{tabPreviewLabel}</span>
                  </button>
                ) : null}
              </div>

              {currentProject.liveDemoUrl ? (
                <a
                  href={currentProject.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[6px] border border-[#0F766E]/45 bg-white px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#0F5E57] transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
                >
                  <span>{t.arsenal.openInNewTab}</span>
                  <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </header>

          {/* Scrollable Dialog Body (data-lenis-prevent isolates scroll from slide navigation) */}
          <div
            ref={bodyRef}
            data-lenis-prevent=""
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6"
          >
            {/* Credentials Strip (Shared across both tabs when demoCredentials exists) */}
            {currentProject.demoCredentials ? (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-[#0F766E]/30 bg-[#0F766E]/7 px-3.5 py-2.5">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <KeyRound
                    className="mt-0.5 size-4 shrink-0 text-[#0F766E]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#0F5E57] uppercase">
                      {t.arsenal.credentialsLabel}
                    </div>
                    <code className="mt-0.5 block break-words whitespace-normal font-mono text-xs leading-[1.45] font-semibold text-[#111113]">
                      {currentProject.demoCredentials}
                    </code>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCredentials}
                  className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#0F766E]/45 bg-white px-3 py-1.5 font-mono text-[11px] font-bold tracking-[0.04em] text-[#0F5E57] transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
                >
                  {copiedCreds ? (
                    <Check className="size-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Copy className="size-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {copiedCreds ? t.arsenal.credsCopied : t.arsenal.copyCreds}
                  </span>
                </button>
                <span className="sr-only" aria-live="polite">
                  {copiedCreds ? t.arsenal.credsCopied : ''}
                </span>
              </div>
            ) : null}

            {/* TAB 1: Architecture & Case Study */}
            <div
              id={panelCaseId}
              role="tabpanel"
              aria-labelledby={tabCaseId}
              tabIndex={0}
              hidden={activeTab !== 'case-study'}
              className="space-y-6 focus-visible:outline-none"
            >
              {/* Asymmetric Overview Grid: Problem/Solution + Visual Preview */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-7">
                  <h2 className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#0F5E57] uppercase">
                    {lang === 'vi'
                      ? '01 · Kiến Trúc & Bài Toán Triển Khai'
                      : '01 · Architecture & Problem Solving'}
                  </h2>
                  <p className="text-[14px] leading-[1.68] text-[#1E293B]">
                    {story}
                  </p>
                </div>

                <div className="lg:col-span-5">
                  <figure className="overflow-hidden rounded-[8px] border border-[#111113]/15 bg-[#111113]">
                    <img
                      src={currentProject.previewImage}
                      alt={pick(currentProject.previewAlt)}
                      width={1280}
                      height={720}
                      className="aspect-[16/10] w-full object-cover object-top"
                    />
                  </figure>
                </div>
              </div>

              {/* Technical Impact Outcomes — Indexed Editorial Hairline List */}
              <section className="border-t border-[#111113]/14 pt-5">
                <h2 className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#0F5E57] uppercase">
                  02 · {t.arsenal.impactLabel}
                </h2>
                <ol className="mt-3 divide-y divide-[#111113]/12 border-y border-[#111113]/12">
                  {impacts.map((bullet, idx) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-3 py-3 text-[13.5px] leading-[1.58] text-[#1E293B]"
                    >
                      <span className="mt-0.5 shrink-0 font-mono text-[11px] font-bold tracking-[0.08em] text-[#0F766E]">
                        0{idx + 1}
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Complete Technology Stack */}
              <section className="border-t border-[#111113]/14 pt-5">
                <h2 className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#0F5E57] uppercase">
                  03 · {t.arsenal.techStackLabel} ({currentProject.techStack.length})
                </h2>
                <ul role="list" className="mt-3 flex flex-wrap gap-2">
                  {currentProject.techStack.map((tech) => (
                    <li
                      key={tech}
                      className="rounded-[4px] border border-[#111113]/16 bg-white px-2.5 py-1 font-mono text-[11.5px] font-semibold text-[#111113]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              </section>

              {/* FE/BE Repository Breakdown + Verified Commit Highlights */}
              <section className="border-t border-[#111113]/14 pt-5">
                <h2 className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#0F5E57] uppercase">
                  04 · {t.arsenal.reposInProject}
                </h2>
                <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                  {currentProject.repos.map((repo) => {
                    const live = repoMap[repo.name];
                    const href = live?.html_url ?? repo.url;
                    const language = live?.language ?? repo.language;
                    const updatedAt = live?.updated_at ?? repo.updatedAt;

                    return (
                      <div
                        key={repo.name}
                        className="flex flex-col justify-between gap-3 rounded-[8px] border border-[#111113]/16 bg-white p-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111113]/10 pb-2.5">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#111113]">
                                <FolderGit2
                                  className="size-3.5 shrink-0 text-[#0F766E]"
                                  aria-hidden="true"
                                />
                                <span className="truncate">{repo.name}</span>
                              </div>
                              <div className="mt-0.5 text-[11.5px] font-medium text-[#475569]">
                                {pick(repo.label)}
                              </div>
                            </div>

                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-[5px] border border-[#111113]/18 bg-[#FAF9F5] px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#111113] transition-colors duration-150 hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
                            >
                              <Code2 className="size-3 shrink-0" aria-hidden="true" />
                              <span>GitHub</span>
                              <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
                            </a>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#475569]">
                            <RepoLanguageTag
                              language={language}
                              className="font-semibold text-[#1E293B]"
                            />
                            <span aria-hidden="true" className="opacity-35">
                              /
                            </span>
                            <ProjectDate iso={updatedAt} lang={lang} />
                          </div>

                          <div className="pt-1">
                            <div className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#475569] uppercase">
                              {t.arsenal.commitHighlights}
                            </div>
                            <ul
                              role="list"
                              className="mt-1.5 space-y-1.5 text-[12.5px] leading-[1.52] text-[#273449]"
                            >
                              {repo.highlights.map((hl) => (
                                <li key={hl} className="flex items-start gap-2">
                                  <span
                                    aria-hidden="true"
                                    className="mt-1.5 size-1 shrink-0 rounded-full bg-[#0F766E]"
                                  />
                                  <span>{hl}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* TAB 2: Live Preview Iframe */}
            {hasLivePreview ? (
              <div
                id={panelPreviewId}
                role="tabpanel"
                aria-labelledby={tabPreviewId}
                tabIndex={0}
                hidden={activeTab !== 'preview'}
                className="space-y-3.5 focus-visible:outline-none"
              >
                {/* Viewport Switcher & Notice Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[8px] border border-[#111113]/14 bg-[#F4F2EC] px-3.5 py-2.5">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-pressed={viewportMode === 'desktop'}
                      onClick={() => setViewportMode('desktop')}
                      className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors duration-150 ${
                        viewportMode === 'desktop'
                          ? 'border-[#111113] bg-[#111113] text-white'
                          : 'border-[#111113]/16 bg-white text-[#334155] hover:border-[#0F766E] hover:text-[#0F5E57]'
                      }`}
                    >
                      <Monitor className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.arsenal.viewportDesktop}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={viewportMode === 'mobile'}
                      onClick={() => setViewportMode('mobile')}
                      className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-[5px] border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors duration-150 ${
                        viewportMode === 'mobile'
                          ? 'border-[#111113] bg-[#111113] text-white'
                          : 'border-[#111113]/16 bg-white text-[#334155] hover:border-[#0F766E] hover:text-[#0F5E57]'
                      }`}
                    >
                      <Smartphone className="size-3.5 shrink-0" aria-hidden="true" />
                      <span>{t.arsenal.viewportMobile}</span>
                    </button>
                  </div>

                  <a
                    href={currentProject.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[32px] items-center gap-1 font-mono text-[11px] font-bold text-[#0F5E57] underline-offset-4 hover:underline"
                  >
                    <span>{currentProject.liveDemoUrl}</span>
                    <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>

                {/* Responsive Preview Frame (Only mounts iframe when preview tab is active) */}
                <div className="flex justify-center overflow-x-auto rounded-[8px] border border-[#111113]/18 bg-[#18191D] p-2 sm:p-3">
                  <div
                    className={`w-full transition-[max-width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      viewportMode === 'mobile' ? 'max-w-[390px]' : 'max-w-full'
                    }`}
                  >
                    {activeTab === 'preview' && currentProject.liveDemoUrl ? (
                      <iframe
                        key={`${currentProject.id}-${viewportMode}`}
                        src={currentProject.liveDemoUrl}
                        title={`${title} — ${t.arsenal.previewModeTab}`}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        allow="clipboard-write"
                        className="h-[58dvh] min-h-[420px] w-full rounded-[6px] border border-white/15 bg-white"
                      />
                    ) : null}
                  </div>
                </div>

                <p className="text-xs leading-[1.55] text-[#475569]">
                  {t.arsenal.iframeNotice}
                </p>
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </dialog>
  );
}
