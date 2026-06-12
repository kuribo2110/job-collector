import 'dotenv/config';
import { crawlPage, initBrowser, closeBrowser } from '../src/crawler/page-crawler.js';
import { DIVE_KEYWORDS } from '../src/crawler/dictionaries.js';
import { resolveUrl, extractDomain } from '../src/utils/url-utils.js';
import { ALLOWED_ATS_DOMAINS } from '../src/config/constants.js';
import { isBlockedDomain } from '../src/config/blocked-domains.js';
import * as cheerio from 'cheerio';

const url = process.argv[2] || 'https://jobs.layerx.co.jp/';

async function main() {
  await initBrowser();
  const r = await crawlPage(url);
  await closeBrowser();

  const $ = cheerio.load(r.html);
  const baseDomain = extractDomain(url)!;

  console.log(`\nURL: ${url}`);
  console.log(`HTML: ${r.html.length} chars\n`);

  // Find ALL links that match dive keywords
  console.log('=== Links matching DIVE_KEYWORDS ===\n');
  let count = 0;

  $('a[href]').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href') ?? '';
    if (!href || href === '#') return;

    const resolved = resolveUrl(url, href);
    const linkDomain = extractDomain(resolved);
    if (!linkDomain) return;

    const isSameDomain = linkDomain === baseDomain || linkDomain.endsWith(`.${baseDomain}`);
    const isAllowedAts = Array.from(ALLOWED_ATS_DOMAINS).some(ats => linkDomain === ats || linkDomain.endsWith(`.${ats}`));
    if (!isSameDomain && !isAllowedAts) return;
    if (isBlockedDomain(linkDomain)) return;

    const text = $el.text().trim().toLowerCase();
    const match = DIVE_KEYWORDS.some(kw => text.includes(kw.toLowerCase()));

    if (match) {
      count++;
      console.log(`  [${count}] "${$el.text().trim().slice(0, 50)}" → ${resolved.slice(0, 80)}`);
    }
  });

  // Also show talentio links regardless of keyword match
  console.log('\n=== ALL Talentio links (regardless of keyword) ===\n');
  $('a[href*="talentio"]').each((_, el) => {
    const $el = $(el);
    const href = $el.attr('href') ?? '';
    const text = $el.text().trim();
    console.log(`  "${text.slice(0, 50)}" → ${href.slice(0, 80)}`);
  });

  console.log(`\nTotal dive-matching links: ${count}`);
}

main().catch(console.error);
