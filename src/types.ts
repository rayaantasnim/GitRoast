export type RoastPersonaId =
  | 'grumpy-senior-dev'
  | 'gordon-ramsay'
  | 'exhausted-recruiter'
  | 'silicon-valley-vc';

export interface RoastPersonaOption {
  id: RoastPersonaId;
  label: string;
  tagline: string;
}

export interface GitHubTargetSummary {
  kind: 'repo' | 'user';
  title: string;
  subtitle: string;
  url: string;
  avatarUrl: string;
  stars: number;
  forks?: number;
  primaryLanguage: string;
  defaultBranch?: string;
  commitsAnalyzed: number;
  hasReadme: boolean;
}

export interface FixPackFiles {
  readmeMd: string;
  claudeMd: string;
  architectureMd: string;
  contributingMd: string;
}

export interface RoastPayload {
  roastScore: string;
  roastPoints: string[];
  personaLabel: string;
  fixPack: FixPackFiles;
}

export interface RoastApiResponse {
  target: GitHubTargetSummary;
  roast: RoastPayload;
}
