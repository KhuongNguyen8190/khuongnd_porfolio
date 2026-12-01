import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GITHUB_PROFILE_FALLBACK,
  RAW_GITHUB_REPOS_FALLBACK,
} from '../data/githubProjects';
import type { LiveGitHubProfile, LiveGitHubRepo } from '../types/portfolio';

const GITHUB_USER_ENDPOINT = 'https://api.github.com/users/KhuongNguyen8190';
const GITHUB_REPOS_ENDPOINT =
  'https://api.github.com/users/KhuongNguyen8190/repos?per_page=100&sort=updated';
const CACHE_KEY = 'github-portfolio-cache-v2';
const CACHE_TTL_MS = 10 * 60 * 1000;
const EXCLUDED_REPOS = new Set(['20_10_beiucuaanh', 'alice_in_borderland_ai']);

export type GitHubSyncStatus = 'loading' | 'live' | 'snapshot';

interface GitHubCachePayload {
  profile: LiveGitHubProfile;
  repos: LiveGitHubRepo[];
  syncedAt: string;
  cachedAtMs: number;
}

function readCachedGitHubData(): GitHubCachePayload | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<GitHubCachePayload>;
    if (
      !parsed ||
      !parsed.profile ||
      !Array.isArray(parsed.repos) ||
      typeof parsed.cachedAtMs !== 'number' ||
      typeof parsed.syncedAt !== 'string'
    ) {
      return null;
    }
    if (Date.now() - parsed.cachedAtMs > CACHE_TTL_MS) {
      return null;
    }
    return parsed as GitHubCachePayload;
  } catch {
    return null;
  }
}

function writeCachedGitHubData(payload: GitHubCachePayload): void {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function normalizeProfile(raw: unknown): LiveGitHubProfile {
  const data = (raw ?? {}) as Record<string, unknown>;
  return {
    login:
      typeof data.login === 'string' && data.login.length > 0
        ? data.login
        : GITHUB_PROFILE_FALLBACK.login,
    name: typeof data.name === 'string' ? data.name : GITHUB_PROFILE_FALLBACK.name,
    bio: typeof data.bio === 'string' ? data.bio : GITHUB_PROFILE_FALLBACK.bio,
    avatar_url:
      typeof data.avatar_url === 'string' && data.avatar_url.length > 0
        ? data.avatar_url
        : GITHUB_PROFILE_FALLBACK.avatar_url,
    html_url:
      typeof data.html_url === 'string' && data.html_url.length > 0
        ? data.html_url
        : GITHUB_PROFILE_FALLBACK.html_url,
    public_repos:
      typeof data.public_repos === 'number'
        ? data.public_repos
        : GITHUB_PROFILE_FALLBACK.public_repos,
  };
}

function normalizeRepos(raw: unknown): LiveGitHubRepo[] {
  if (!Array.isArray(raw)) {
    return RAW_GITHUB_REPOS_FALLBACK;
  }

  const normalized: LiveGitHubRepo[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }
    const r = item as Record<string, unknown>;
    if (typeof r.name !== 'string' || typeof r.html_url !== 'string') {
      continue;
    }
    if (EXCLUDED_REPOS.has(r.name)) {
      continue;
    }
    normalized.push({
      name: r.name,
      html_url: r.html_url,
      homepage: typeof r.homepage === 'string' && r.homepage.trim() !== '' ? r.homepage : null,
      description: typeof r.description === 'string' ? r.description : null,
      language: typeof r.language === 'string' ? r.language : null,
      stargazers_count: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
      forks_count: typeof r.forks_count === 'number' ? r.forks_count : 0,
      updated_at: typeof r.updated_at === 'string' ? r.updated_at : '',
      created_at: typeof r.created_at === 'string' ? r.created_at : '',
      topics: Array.isArray(r.topics)
        ? r.topics.filter((topic): topic is string => typeof topic === 'string')
        : [],
    });
  }

  return normalized.length > 0 ? normalized : RAW_GITHUB_REPOS_FALLBACK;
}

async function fetchRemoteGitHubData(signal: AbortSignal): Promise<GitHubCachePayload> {
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
  };

  const [profileRes, reposRes] = await Promise.all([
    fetch(GITHUB_USER_ENDPOINT, { headers, signal }),
    fetch(GITHUB_REPOS_ENDPOINT, { headers, signal }),
  ]);

  if (!profileRes.ok || !reposRes.ok) {
    throw new Error(`GitHub API HTTP ${profileRes.status}/${reposRes.status}`);
  }

  const [profileJson, reposJson] = await Promise.all([
    profileRes.json() as Promise<unknown>,
    reposRes.json() as Promise<unknown>,
  ]);

  const payload: GitHubCachePayload = {
    profile: normalizeProfile(profileJson),
    repos: normalizeRepos(reposJson),
    syncedAt: new Date().toISOString(),
    cachedAtMs: Date.now(),
  };

  writeCachedGitHubData(payload);
  return payload;
}

export interface UseGitHubReposResult {
  profile: LiveGitHubProfile;
  repos: LiveGitHubRepo[];
  repoMap: Record<string, LiveGitHubRepo>;
  status: GitHubSyncStatus;
  lastSyncedAt: string | null;
  refresh: () => void;
}

export function useGitHubRepos(): UseGitHubReposResult {
  const initialCache = useMemo(() => readCachedGitHubData(), []);
  const [profile, setProfile] = useState<LiveGitHubProfile>(
    initialCache?.profile ?? GITHUB_PROFILE_FALLBACK,
  );
  const [repos, setRepos] = useState<LiveGitHubRepo[]>(
    initialCache?.repos ?? RAW_GITHUB_REPOS_FALLBACK,
  );
  const [status, setStatus] = useState<GitHubSyncStatus>(
    initialCache ? 'live' : 'loading',
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    initialCache?.syncedAt ?? null,
  );
  const activeControllerRef = useRef<AbortController | null>(null);

  const runRemoteSync = useCallback(() => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    void fetchRemoteGitHubData(controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) {
          return;
        }
        setProfile(payload.profile);
        setRepos(payload.repos);
        setLastSyncedAt(payload.syncedAt);
        setStatus('live');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        // Keep verified snapshot data when rate-limited or offline.
        setStatus('snapshot');
      });

    return controller;
  }, []);

  useEffect(() => {
    if (!initialCache) {
      const controller = runRemoteSync();
      return () => {
        controller.abort();
      };
    }
    return () => {
      activeControllerRef.current?.abort();
    };
  }, [initialCache, runRemoteSync]);

  const refresh = useCallback(() => {
    setStatus('loading');
    runRemoteSync();
  }, [runRemoteSync]);

  const repoMap = useMemo<Record<string, LiveGitHubRepo>>(() => {
    const map: Record<string, LiveGitHubRepo> = {};
    for (const repo of repos) {
      map[repo.name] = repo;
    }
    return map;
  }, [repos]);

  return {
    profile,
    repos,
    repoMap,
    status,
    lastSyncedAt,
    refresh,
  };
}
