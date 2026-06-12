/**
 * Domains of job platforms and agencies that charge margins.
 * These are explicitly excluded from crawling.
 */
export const BLOCKED_DOMAINS: ReadonlySet<string> = new Set([
  // Major job platforms
  'levtech.jp',
  'freelance.levtech.jp',
  'crowdtech.jp',
  'wantedly.com',
  'green-japan.com',
  'findy-code.io',
  'findy.co.jp',

  // Freelance agents
  'freelance.midworks.com',
  'midworks.com',
  'pe-bank.jp',
  'geechs-job.com',
  'furien.jp',
  'freelancehub.jp',
  'techcareer.jp',
  'techstock.jp',
  'engineer-factory.com',
  'itpropartners.com',
  'at-engineer.jp',
  'emilee.jp',
  'join.bizhits.co.jp',
  'freelance-start.com',
  'flexy.biz',

  // General job boards
  'doda.jp',
  'en-japan.com',
  'mynavi.jp',
  'rikunabi.com',
  'type.jp',
  'bizreach.jp',
  'recruit.co.jp',
  'indeed.com',
  'linkedin.com',
  'glassdoor.com',

  // Crowdsourcing platforms
  'lancers.jp',
  'crowdworks.jp',
  'coconala.com',
]);

/**
 * Check if a domain (or any of its parent domains) is blocked.
 */
export function isBlockedDomain(domain: string): boolean {
  const normalized = domain.toLowerCase().replace(/^www\./, '');

  if (BLOCKED_DOMAINS.has(normalized)) {
    return true;
  }

  // Check parent domains (e.g., "careers.levtech.jp" → "levtech.jp")
  const parts = normalized.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join('.');
    if (BLOCKED_DOMAINS.has(parent)) {
      return true;
    }
  }

  return false;
}
