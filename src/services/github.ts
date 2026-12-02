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
  options: { allow404?: boolean; throwOnEmpty409?: boolean; githubToken?: string } = {}
): Promise<T | null> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };

  const token = options.githubToken?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { headers });

  if (res.status === 404) {
    if (options.allow404) return null;
    throw new Error(`404: ${EMPTY_OR_PRIVATE_REPO_MESSAGE}`);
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
    let resetHint = 'in a few minutes';
    if (resetHeader) {
      const resetMs = Number(resetHeader) * 1000;
      if (!Number.isNaN(resetMs)) {
        const mins = Math.max(1, Math.ceil((resetMs - Date.now()) / 60000));
        resetHint = `in ~${mins} minute${mins === 1 ? '' : 's'}`;
      }
    }

    if (remaining === '0' || res.status === 403 || res.status === 429) {
      throw new Error(
        `GITHUB_RATE_LIMIT (${res.status}): GitHub API rate limit reached (remaining: ${remaining ?? '0'}, resets ${resetHint}).`
      );
    }
  }

  if (!res.ok) {
    throw new Error(`GitHub API returned status ${res.status}. Please try again.`);
  }

  return (await res.json()) as T;
}

/**
 * Fetches raw file contents from raw.githubusercontent.com, which does NOT count
 * against GitHub's 60/hr REST API rate limit.
 */
async function fetchRawGitHubFile(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): Promise<string> {
  try {
    const encodedPath = filePath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/');
    const url = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${encodedPath}`;
    const res = await fetch(url);
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  }
}

async function fetchRepoContext(
  owner: string,
  repo: string,
  githubToken?: string
): Promise<FetchedGitHubContext> {
  // Call 1: Repo metadata + default branch
  const repoData = await githubFetch<GitHubRepoData>(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    { githubToken }
  );
  if (!repoData) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  const defaultBranch = repoData.default_branch || 'main';

  // Calls 2 & 3 in parallel: Last 10 commits + recursive git tree
  const [commits, treeData] = await Promise.all([
    githubFetch<GitHubCommitItem[]>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits?per_page=10`,
      { throwOnEmpty409: true, githubToken }
    ),
    githubFetch<GitHubTreeResponse>(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`,
      { allow404: true, throwOnEmpty409: true, githubToken }
    ),
  ]);

  const commitList = Array.isArray(commits) ? commits : [];
  const treeItems = Array.isArray(treeData?.tree) ? treeData.tree : [];
  const treePaths = treeItems
    .slice(0, 100)
    .map((item) => (item.type === 'tree' ? `${item.path}/` : item.path));

  if (commitList.length === 0 && treePaths.length === 0) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  // Locate README & manifest paths from the full tree, then fetch raw (0 REST API quota!)
  const readmeEntry = treeItems.find(
    (item) => item.type === 'blob' && /^readme(\.(md|mdx|txt|rst))?$/i.test(item.path)
  );
  const manifestEntry = treeItems.find(
    (item) =>
      item.type === 'blob' &&
      ['package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml', 'go.mod'].includes(
        item.path
      )
  );

  const envExampleEntry = treeItems.find(
    (item) =>
      item.type === 'blob' &&
      ['.env.example', '.env.sample', '.env.template'].includes(item.path)
  );

  const [readmeContent, manifestRaw, envExampleRaw] = await Promise.all([
    readmeEntry
      ? fetchRawGitHubFile(owner, repo, defaultBranch, readmeEntry.path)
      : Promise.resolve(''),
    manifestEntry
      ? fetchRawGitHubFile(owner, repo, defaultBranch, manifestEntry.path)
      : Promise.resolve(''),
    envExampleEntry
      ? fetchRawGitHubFile(owner, repo, defaultBranch, envExampleEntry.path)
      : Promise.resolve(''),
  ]);

  const hasReadme = readmeContent.trim().length > 0;
  const commitMessages = commitList.map((c) => c.commit.message.split('\n')[0].slice(0, 180));
  const manifestSnippet =
    manifestEntry && manifestRaw ? `${manifestEntry.path}:\n${manifestRaw.slice(0, 2200)}` : null;
  const envExampleSnippet =
    envExampleEntry && envExampleRaw
      ? `${envExampleEntry.path}:\n${envExampleRaw.slice(0, 1500)}`
      : null;

  return {
    targetSummary: {
      kind: 'repo',
      title: repoData.full_name,
      subtitle: repoData.description || 'No description provided.',
      url: repoData.html_url,
      avatarUrl: repoData.owner.avatar_url,
      stars: repoData.stargazers_count,
      forks: repoData.forks_count,
      primaryLanguage: repoData.language || 'Unknown',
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
      defaultBranch,
      topics: repoData.topics ?? [],
      license: repoData.license?.spdx_id ?? null,
      last10CommitMessages: commitMessages,
      fileTreeTop100: treePaths,
      readmeStatus: hasReadme ? 'PRESENT' : 'MISSING_README',
      existingReadmeContent: hasReadme ? readmeContent.slice(0, 4500) : 'MISSING_README',
      manifestSnippet,
      envExampleSnippet,
    },
  };
}

async function fetchUserContext(
  username: string,
  githubToken?: string
): Promise<FetchedGitHubContext> {
  const userData = await githubFetch<GitHubUserData>(
    `https://api.github.com/users/${encodeURIComponent(username)}`,
    { githubToken }
  );
  if (!userData) {
    throw new Error(EMPTY_OR_PRIVATE_REPO_MESSAGE);
  }

  const [reposRes, eventsRes] = await Promise.allSettled([
    githubFetch<GitHubRepoData[]>(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8`,
      { allow404: true, githubToken }
    ),
    githubFetch<GitHubEventItem[]>(
      `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=25`,
      { allow404: true, githubToken }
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
    const [rCommits, rTree, rReadme] = await Promise.allSettled([
      githubFetch<GitHubCommitItem[]>(
        `https://api.github.com/repos/${flagshipRepo.full_name}/commits?per_page=10`,
        { allow404: true, githubToken }
      ),
      githubFetch<GitHubTreeResponse>(
        `https://api.github.com/repos/${flagshipRepo.full_name}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        { allow404: true, githubToken }
      ),
      fetchRawGitHubFile(flagshipRepo.owner.login, flagshipRepo.name, branch, 'README.md'),
    ]);

    if (rCommits.status === 'fulfilled' && Array.isArray(rCommits.value)) {
      flagshipCommits = rCommits.value.map((c) => c.commit.message.split('\n')[0].slice(0, 140));
    }
    if (rTree.status === 'fulfilled' && Array.isArray(rTree.value?.tree)) {
      flagshipTree = rTree.value.tree
        .slice(0, 100)
        .map((item) => (item.type === 'tree' ? `${item.path}/` : item.path));
    }
    if (rReadme.status === 'fulfilled' && rReadme.value) {
      flagshipReadme = rReadme.value;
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

function readStoredGithubToken(): string {
  try {
    return (
      window.localStorage.getItem('github_token')?.trim() ??
      window.localStorage.getItem('gitroast_github_token')?.trim() ??
      ''
    );
  } catch {
    return '';
  }
}

export async function fetchGitHubTargetData(
  rawInput: string,
  githubToken?: string
): Promise<FetchedGitHubContext> {
  const effectiveToken = githubToken?.trim() || readStoredGithubToken() || undefined;
  const parsed = parseGitHubInput(rawInput);
  if (parsed.kind === 'repo') {
    return fetchRepoContext(parsed.owner, parsed.repo, effectiveToken);
  }
  return fetchUserContext(parsed.username, effectiveToken);
}
