/**
 * Main pipeline orchestrator.
 * Coordinates company discovery and recursive scanning.
 */

import { logger } from '../utils/logger.js';
import { getActiveCompanies, addCompany, updateCompanyCrawlInfo } from '../storage/company-sheet.js';
import { ensureJobHeaders } from '../storage/jobs-sheet.js';
import { discoverCompanies } from '../discovery/company-discovery.js';
import { recursiveScan } from '../crawler/recursive-scanner.js';
import { initBrowser, closeBrowser } from '../crawler/page-crawler.js';
import { DEFAULT_PIPELINE_CONFIG } from '../config/constants.js';
import type { CompanyStatus } from '../types/schema.js';

export interface PipelineResult {
  readonly companiesScanned: number;
  readonly jobPagesFound: number;
  readonly jobsSaved: number;
  readonly companiesDiscovered: number;
  readonly errors: readonly string[];
}

/**
 * Run the full daily pipeline.
 */
export async function runPipeline(): Promise<PipelineResult> {
  const errors: string[] = [];
  let companiesScanned = 0;
  let totalJobPagesFound = 0;
  let totalJobsSaved = 0;
  let companiesDiscovered = 0;

  try {
    await initBrowser();
    await ensureJobHeaders();

    // Phase 1: Company discovery (weekly — run on Mondays)
    const dayOfWeek = new Date().getDay();
    if (dayOfWeek === 1) {
      companiesDiscovered = await runDiscovery(errors);
    }

    // Phase 2: Recursive scan of active companies
    const companies = await getActiveCompanies();
    const maxCompanies = Math.min(
      companies.length,
      DEFAULT_PIPELINE_CONFIG.maxCompaniesPerRun,
    );

    logger.info('Starting pipeline', {
      totalCompanies: companies.length,
      processingMax: maxCompanies,
    });

    for (let i = 0; i < maxCompanies; i++) {
      const company = companies[i]!;
      const today = new Date().toISOString().split('T')[0]!;

      // Skip if already scanned today
      if (company.lastCrawled === today) {
        logger.debug('Skipping (already scanned today)', { company: company.companyName });
        continue;
      }

      try {
        const result = await recursiveScan({
          companyName: company.companyName,
          companyUrl: company.companyUrl,
        });

        // Update lastCrawled date
        await updateCompanyCrawlInfo(company.companyUrl, null, today);

        companiesScanned++;
        totalJobPagesFound += result.jobPagesFound;
        totalJobsSaved += result.jobsSaved;
      } catch (error) {
        const msg = `Failed to scan ${company.companyName}: ${error}`;
        errors.push(msg);
        logger.error(msg);
      }
    }
  } finally {
    await closeBrowser();
  }

  const result: PipelineResult = {
    companiesScanned,
    jobPagesFound: totalJobPagesFound,
    jobsSaved: totalJobsSaved,
    companiesDiscovered,
    errors,
  };

  logger.info('Pipeline complete', result);
  return result;
}

/**
 * Run company discovery and add new companies to the sheet.
 */
async function runDiscovery(errors: string[]): Promise<number> {
  logger.info('Running weekly company discovery');

  try {
    const discovered = await discoverCompanies();
    let added = 0;

    for (const company of discovered) {
      const wasAdded = await addCompany({
        companyName: company.companyName,
        companyUrl: company.companyUrl,
        careerPageUrl: null,
        status: 'active' as CompanyStatus,
        lastCrawled: null,
        notes: `Discovered via ${company.source}`,
      });

      if (wasAdded) added++;
    }

    logger.info('Discovery complete', { discovered: discovered.length, added });
    return added;
  } catch (error) {
    errors.push(`Discovery failed: ${error}`);
    return 0;
  }
}
