import type { GitHubTargetSummary } from '../types.ts';

type ParsedTarget =
  | { kind: 'repo'; owner: string; repo: string }
  | { kind: 'user'; username: string };

interface GitHubRepoData {
  full_name: string;
  name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string | null;
  topics?: string[];
  license?: { spdx_id?: string | null; name?: string | null } | null;
  default_branch: string;
  html_url: string;
  size: number;
  created_at: string;
  updated_at: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}

interface GitHubUserData {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  html_url: string;
  company: string | null;
  blog: string | null;
  location: string | null;
  created_at: string;
}

interface GitHubCommitItem {
  sha: string;
  commit: {
    message: string;
    author?: {
      date?: string;
    };
  };
}

interface GitHubTreeResponse {
  truncated?: boolean;
  tree?: Array<{
    path: string;
    type: 'blob' | 'tree' | 'commit';
    size?: number;
  }>;
}

interface GitHubEventItem {
  type: string;
  repo?: { name: string };
  payload?: {
    commits?: Array<{ message: string }>;
  };
}

export interface FetchedGitHubContext {
  targetSummary: GitHubTargetSummary;
  promptContext: Record<string, unknown>;
}

const EMPTY_OR_PRIVATE_REPO_MESSAGE =
  'This repo is private or completely empty—even AI has nothing to roast here!';

export function parseGitHubInput(rawInput: string): ParsedTarget {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Please enter a GitHub repository URL, owner/repo, or username.');
  }

  const normalized = trimmed.replace(/^@/, '');

  if (/^https?:\/\//i.test(normalized) || /^github\.com\//i.test(normalized)) {
    const withProtocol = /^https?:\/\//i.test(normalized)
      ? normalized
      : `https://${normalized}`;

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(withProtocol);
    } catch {
      throw new Error(
        'That URL does not look valid. Try https://github.com/owner/repo or a GitHub username.'
      );
    }

    const hostname = parsedUrl.hostname.toLowerCase();
    if (hostname !== 'github.com' && hostname !== 'www.github.com') {
      throw new Error(
        'Only github.com URLs are supported. Try https://github.com/owner/repo or a GitHub username.'
      );
    }

    const segments = parsedUrl.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length === 0) {
      throw new Error(
        'Please include a username or repository in the GitHub URL (e.g. https://github.com/facebook/react).'
      );
    }

    if (segments.length === 1) {
      const username = segments[0];
      if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(username)) {
        throw new Error(`Invalid GitHub username "${username}".`);
      }
      return { kind: 'user', username };
    }

    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, '');
    if (
      !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(owner) ||
      !/^[a-zA-Z0-9._-]+$/.test(repo)
    ) {
      throw new Error('Invalid GitHub owner or repository name.');
    }
    return { kind: 'repo', owner, repo };
  }

  const slashParts = normalized.split('/').filter(Boolean);
  if (slashParts.length === 2) {
    const [owner, rawRepo] = slashParts;
    const repo = rawRepo.replace(/\.git$/i, '');
    if (
      !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(owner) ||
      !/^[a-zA-Z0-9._-]+$/.test(repo)
    ) {
      throw new Error('Invalid owner/repo format. Example: facebook/react');
    }
    return { kind: 'repo', owner, repo };
  }

  if (slashParts.length === 1) {
    const username = slashParts[0];
    if (!/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/.test(username)) {
      throw new Error(
        'Invalid GitHub username. Example: torvalds or https://github.com/facebook/react'
      );
    }
    return { kind: 'user', username };
  }

  throw new Error(
    'Could not parse input. Use a GitHub URL (https://github.com/owner/repo), owner/repo, or username.'
  );
}

class GitHubEmptyRepoError extends Error {
  constructor() {
    super(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }
}

async function githubFetch<T>(
  url: string,
  options: { allow404?: boolean; throwOnEmpty409?: boolean } = {}
): Promise<T | null> {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
    },
  });

  if (res.status === 404) {
    if (options.allow404) return null;
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  if (res.status === 409) {
    if (options.throwOnEmpty409) {
      throw new GitHubEmptyRepoError();
    }
    return null;
  }

  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers.get('x-ratelimit-remaining');
    const resetHeader = res.headers.get('x-ratelimit-reset');
    if (remaining === '0' || res.status === 429) {
      let resetHint = 'in a few minutes';
      if (resetHeader) {
        const resetMs = Number(resetHeader) * 1000;
        if (!Number.isNaN(resetMs)) {
          const mins = Math.max(1, Math.ceil((resetMs - Date.now()) / 60000));
          resetHint = `in about ${mins} minute${mins === 1 ? '' : 's'}`;
        }
      }
      throw new Error(
        `GitHub REST API rate limit reached for unauthenticated browser requests (60/hr). Please try again ${resetHint}.`
      );
    }
    throw new Error(
      'GitHub denied access to this resource. Check if the repository is public.'
    );
  }

  if (!res.ok) {
    throw new Error(`GitHub API returned status ${res.status}. Please try again.`);
  }

  return (await res.json()) as T;
}

function decodeBase64Utf8(content?: string): string {
  if (!content) return '';
  try {
    const clean = content.replace(/\s/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8').decode(bytes);
  } catch {
    return '';
  }
}

async function fetchRepoContext(owner: string, repo: string): Promise<FetchedGitHubContext> {
  const repoData = await githubFetch<GitHubRepoData>(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  );
  if (!repoData) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  const defaultBranch = repoData.default_branch || 'main';

  const [commits, treeData, readmeData, languages] = await Promise.all([
    githubFetch<GitHubCommitItem[]>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?per_page=10`,
      { throwOnEmpty409: true }
    ),
    githubFetch<GitHubTreeResponse>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
      { allow404: true, throwOnEmpty409: true }
    ),
    githubFetch<{ content?: string }>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/readme`,
      { allow404: true }
    ),
    githubFetch<Record<string, number>>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/languages`,
      { allow404: true }
    ),
  ]);

  const commitList = Array.isArray(commits) ? commits : [];
  const treePaths = Array.isArray(treeData?.tree)
    ? treeData.tree.slice(0, 100).map((item) => (item.type === 'tree' ? `${item.path}/` : item.path))
    : [];

  if (commitList.length === 0 && treePaths.length === 0) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  const readmeContent = readmeData?.content ? decodeBase64Utf8(readmeData.content) : '';
  const hasReadme = readmeContent.trim().length > 0;

  const commitMessages = commitList.map((c) => c.commit.message.split('\n')[0].slice(0, 180));

  // Optionally fetch manifest file (package.json, pyproject.toml, etc.) if in tree for sharper Fix Pack output
  let manifestSnippet: string | null = null;
  const manifestPath = treePaths.find((p) =>
    ['package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod'].includes(p)
  );
  if (manifestPath) {
    try {
      const fileRes = await githubFetch<{ content?: string }>(
        `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodeURIComponent(manifestPath)}`,
        { allow404: true }
      );
      if (fileRes?.content) {
        manifestSnippet = `${manifestPath}:\n${decodeBase64Utf8(fileRes.content).slice(0, 2200)}`;
      }
    } catch {
      // Non-fatal
    }
  }

  const languageMap = languages ?? {};

  return {
    targetSummary: {
      kind: 'repo',
      title: repoData.full_name,
      subtitle: repoData.description || 'No description provided.',
      url: repoData.html_url,
      avatarUrl: repoData.owner.avatar_url,
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      primaryLanguage: repoData.language || Object.keys(languageMap)[0] || 'Unknown',
      defaultBranch,
      commitsAnalyzed: commitMessages.length,
      hasReadme,
    },
    promptContext: {
      type: 'repository',
      fullName: repoData.full_name,
      owner: repoData.owner.login,
      repo: repoData.name,
      url: repoData.html_url,
      description: repoData.description || 'MISSING_DESCRIPTION',
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      openIssues: repoData.open_issues_count,
      primaryLanguage: repoData.language,
      languages: Object.keys(languageMap),
      defaultBranch,
      topics: repoData.topics ?? [],
      license: repoData.license?.spdx_id ?? null,
      last10CommitMessages: commitMessages,
      fileTreeTop100: treePaths,
      readmeStatus: hasReadme ? 'PRESENT' : 'MISSING_README',
      existingReadmeContent: hasReadme ? readmeContent.slice(0, 4500) : 'MISSING_README',
      manifestSnippet,
    },
  };
}

async function fetchUserContext(username: string): Promise<FetchedGitHubContext> {
  const userData = await githubFetch<GitHubUserData>(
    `https://api.github.com/users/${encodeURIComponent(username)}`
  );
  if (!userData) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  const [reposRes, eventsRes] = await Promise.allSettled([
    githubFetch<GitHubRepoData[]>(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8`,
      { allow404: true }
    ),
    githubFetch<GitHubEventItem[]>(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=25`,
      { allow404: true }
    ),
  ]);

  const repos =
    reposRes.status === 'fulfilled' && Array.isArray(reposRes.value) ? reposRes.value : [];
  const events =
    eventsRes.status === 'fulfilled' && Array.isArray(eventsRes.value) ? eventsRes.value : [];

  if (repos.length === 0) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  const eventCommits: string[] = [];
  for (const ev of events) {
    if (ev.type === 'PushEvent' && ev.payload?.commits) {
      for (const c of ev.payload.commits) {
        eventCommits.push(`[${ev.repo?.name ?? username}] ${c.message.split('\n')[0].slice(0, 140)}`);
      }
    }
  }

  const flagshipRepo = repos.find((r) => !r.full_name.endsWith(`/${username}`)) ?? repos[0];
  let flagshipCommits: string[] = [];
  let flagshipReadme = '';
  let flagshipTree: string[] = [];

  if (flagshipRepo) {
    const branch = flagshipRepo.default_branch || 'main';
    const [rCommits, rReadme, rTree] = await Promise.allSettled([
      githubFetch<GitHubCommitItem[]>(
        `https://api.github.com/repos/${flagshipRepo.full_name}/commits?per_page=10`,
        { allow404: true }
      ),
      githubFetch<{ content?: string }>(
        `https://api.github.com/repos/${flagshipRepo.full_name}/readme`,
        { allow404: true }
      ),
      githubFetch<GitHubTreeResponse>(
        `https://api.github.com/repos/${flagshipRepo.full_name}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        { allow404: true }
      ),
    ]);
    if (rCommits.status === 'fulfilled' && Array.isArray(rCommits.value)) {
      flagshipCommits = rCommits.value.map((c) => c.commit.message.split('\n')[0].slice(0, 140));
    }
    if (rReadme.status === 'fulfilled' && rReadme.value?.content) {
      flagshipReadme = decodeBase64Utf8(rReadme.value.content);
    }
    if (rTree.status === 'fulfilled' && Array.isArray(rTree.value?.tree)) {
      flagshipTree = rTree.value.tree
        .slice(0, 100)
        .map((item) => (item.type === 'tree' ? `${item.path}/` : item.path));
    }
  }

  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const topLanguages = Array.from(
    new Set(repos.map((r) => r.language).filter((l): l is string => Boolean(l)))
  );
  const combinedCommits = [...eventCommits, ...flagshipCommits].slice(0, 10);

  return {
    targetSummary: {
      kind: 'user',
      title: userData.name ? `${userData.name} (@${userData.login})` : `@${userData.login}`,
      subtitle: userData.bio || 'No GitHub bio provided.',
      url: userData.html_url,
      avatarUrl: userData.avatar_url,
      stars: totalStars,
      primaryLanguage: topLanguages[0] || 'Multi-language',
      commitsAnalyzed: combinedCommits.length,
      hasReadme: flagshipReadme.trim().length > 0,
    },
    promptContext: {
      type: 'user_profile',
      login: userData.login,
      name: userData.name,
      bio: userData.bio || 'MISSING_BIO',
      publicRepos: userData.public_repos,
      followers: userData.followers,
      recentRepositories: repos.map((r) => ({
        name: r.name,
        description: r.description,
        stars: r.stargazers_count,
        language: r.language,
        defaultBranch: r.default_branch,
      })),
      flagshipRepoName: flagshipRepo?.full_name ?? null,
      last10CommitMessages: combinedCommits,
      fileTreeTop100: flagshipTree,
      readmeStatus: flagshipReadme.trim().length > 0 ? 'PRESENT' : 'MISSING_README',
      existingReadmeContent: flagshipReadme ? flagshipReadme.slice(0, 2500) : 'MISSING_README',
    },
  };
}

export async function fetchGitHubTargetData(rawInput: string): Promise<FetchedGitHubContext> {
  const parsed = parseGitHubInput(rawInput);
  if (parsed.kind === 'repo') {
    return fetchRepoContext(parsed.owner, parsed.repo);
  }
  return fetchUserContext(parsed.username);
}
