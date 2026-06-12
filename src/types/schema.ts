/**
 * Core data schema for the job collector system.
 */

export const ContractType = {
  Gyomu_Itaku: '業務委託',
  Juninin: '準委任',
  Ukeoi: '請負',
  Unknown: '不明',
} as const;

export type ContractType = (typeof ContractType)[keyof typeof ContractType];

export const LocationType = {
  Remote: 'リモート',
  Onsite: 'オンサイト',
  Hybrid: 'ハイブリッド',
  Unknown: '不明',
} as const;

export type LocationType = (typeof LocationType)[keyof typeof LocationType];

export const JobStatus = {
  Active: 'active',
  Closed: 'closed',
  Excluded: 'excluded',
} as const;

export type JobStatus = (typeof JobStatus)[keyof typeof JobStatus];

export const CompanyStatus = {
  Active: 'active',
  Paused: 'paused',
  NoCareerPage: 'no_career_page',
  Dead: 'dead',
} as const;

export type CompanyStatus = (typeof CompanyStatus)[keyof typeof CompanyStatus];

export interface Company {
  readonly companyName: string;
  readonly companyUrl: string;
  readonly careerPageUrl: string | null;
  readonly status: CompanyStatus;
  readonly lastCrawled: string | null;
  readonly notes: string;
}

export interface JobPosting {
  readonly companyName: string;
  readonly companyUrl: string;
  readonly jobUrl: string;
  readonly title: string;
  readonly contractType: ContractType;
  readonly techStack: readonly string[];
  readonly description: string;
  readonly rateInfo: string | null;
  readonly location: LocationType;
  readonly aiScore: number;
  readonly aiSummary: string;
  readonly discoveredAt: string;
  readonly status: JobStatus;
}

export interface CrawlResult {
  readonly url: string;
  readonly html: string;
  readonly statusCode: number;
  readonly durationMs: number;
  readonly error: string | null;
}

export interface EnrichmentResult {
  readonly contractType: ContractType;
  readonly techStack: readonly string[];
  readonly location: LocationType;
  readonly score: number;
  readonly summary: string;
}

export interface PipelineConfig {
  readonly maxCompaniesPerRun: number;
  readonly maxJobsPerCompany: number;
  readonly rateLimitPerDomain: number;
  readonly geminiRateLimit: number;
  readonly minAiScore: number;
}
