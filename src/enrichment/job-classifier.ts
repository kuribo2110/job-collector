/**
 * Job classifier using Gemini Flash AI.
 * Classifies contract type, scores relevance, and summarizes.
 */

import { TECH_KEYWORDS } from '../config/constants.js';
import type { ContractType, EnrichmentResult, LocationType } from '../types/schema.js';
import { containsContractKeyword, containsTechKeyword } from '../crawler/job-extractor.js';
import { generateJson } from './gemini-client.js';
import { buildEnrichmentPrompt } from './prompts.js';
import { logger } from '../utils/logger.js';

interface GeminiEnrichmentResponse {
  results: Array<{
    contract_type: string;
    tech_stack: string[];
    location: string;
    score: number;
    summary: string;
  }>;
}

interface JobInput {
  readonly title: string;
  readonly description: string;
  readonly companyName: string;
}

/**
 * Enrich a batch of jobs using Gemini Flash.
 * Falls back to keyword-based classification on AI failure.
 */
export async function enrichJobs(
  jobs: readonly JobInput[],
  batchSize = 5,
): Promise<EnrichmentResult[]> {
  const results: EnrichmentResult[] = [];
  const batches = chunk(jobs, batchSize);

  logger.info('Enriching jobs with AI', {
    totalJobs: jobs.length,
    batches: batches.length,
  });

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i]!;
    logger.debug(`Processing batch ${i + 1}/${batches.length}`);

    const prompt = buildEnrichmentPrompt(batch, TECH_KEYWORDS);
    const response = await generateJson<GeminiEnrichmentResponse>(prompt);

    if (response?.results && response.results.length === batch.length) {
      // AI succeeded — use its results
      for (const result of response.results) {
        results.push({
          contractType: normalizeContractType(result.contract_type),
          techStack: result.tech_stack ?? [],
          location: normalizeLocation(result.location),
          score: clamp(result.score, 0, 100),
          summary: result.summary ?? '',
        });
      }
    } else {
      // AI failed — fall back to keyword classification
      logger.warn('AI enrichment failed for batch, using fallback', { batchIndex: i });
      for (const job of batch) {
        results.push(fallbackClassify(job));
      }
    }
  }

  return results;
}

/**
 * Keyword-based fallback classification when AI is unavailable.
 */
function fallbackClassify(job: JobInput): EnrichmentResult {
  const fullText = `${job.title} ${job.description}`;

  const isContract = containsContractKeyword(fullText);
  const isTechRelevant = containsTechKeyword(fullText);

  // Extract tech keywords found in text
  const techStack = TECH_KEYWORDS.filter((keyword) =>
    fullText.toLowerCase().includes(keyword.toLowerCase()),
  );

  // Simple scoring
  let score = 0;
  if (isContract) score += 30;
  if (isTechRelevant) score += 30;
  if (techStack.length >= 2) score += 20;
  if (fullText.includes('リモート') || fullText.includes('フルリモート')) score += 20;

  return {
    contractType: isContract ? '業務委託' : '不明',
    techStack,
    location: detectLocation(fullText),
    score: clamp(score, 0, 100),
    summary: `${job.companyName}の${isContract ? '業務委託' : ''}案件。${techStack.slice(0, 3).join('/')}。`,
  };
}

function normalizeContractType(raw: string): ContractType {
  if (raw.includes('業務委託')) return '業務委託';
  if (raw.includes('準委任')) return '準委任';
  if (raw.includes('請負')) return '請負';
  return '不明';
}

function normalizeLocation(raw: string): LocationType {
  if (raw.includes('リモート')) return 'リモート';
  if (raw.includes('オンサイト') || raw.includes('出社')) return 'オンサイト';
  if (raw.includes('ハイブリッド')) return 'ハイブリッド';
  return '不明';
}

function detectLocation(text: string): LocationType {
  if (text.includes('フルリモート') || text.includes('完全リモート')) return 'リモート';
  if (text.includes('リモート') && text.includes('出社')) return 'ハイブリッド';
  if (text.includes('リモート')) return 'リモート';
  if (text.includes('出社') || text.includes('常駐')) return 'オンサイト';
  return '不明';
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function chunk<T>(array: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size) as T[]);
  }
  return chunks;
}
