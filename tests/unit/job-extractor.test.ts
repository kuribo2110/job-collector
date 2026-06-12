import { describe, it, expect } from 'vitest';
import {
  extractJobs,
  containsContractKeyword,
  containsTechKeyword,
} from '../../src/crawler/job-extractor.js';

describe('containsContractKeyword', () => {
  it('detects 業務委託', () => {
    expect(containsContractKeyword('【業務委託】フロントエンドエンジニア')).toBe(true);
  });

  it('detects フリーランス', () => {
    expect(containsContractKeyword('フリーランスエンジニア募集')).toBe(true);
  });

  it('detects 準委任', () => {
    expect(containsContractKeyword('準委任契約でのご参画')).toBe(true);
  });

  it('returns false for regular employment', () => {
    expect(containsContractKeyword('正社員募集 エンジニア')).toBe(false);
  });
});

describe('containsTechKeyword', () => {
  it('detects TypeScript', () => {
    expect(containsTechKeyword('TypeScript開発経験必須')).toBe(true);
  });

  it('detects React', () => {
    expect(containsTechKeyword('React.jsでのフロントエンド開発')).toBe(true);
  });

  it('detects Node.js', () => {
    expect(containsTechKeyword('Node.jsバックエンド')).toBe(true);
  });

  it('is case-insensitive', () => {
    expect(containsTechKeyword('typescript experience required')).toBe(true);
    expect(containsTechKeyword('REACT DEVELOPER')).toBe(true);
  });

  it('detects Japanese tech terms', () => {
    expect(containsTechKeyword('フロントエンドエンジニア')).toBe(true);
    expect(containsTechKeyword('バックエンド開発')).toBe(true);
  });

  it('returns false for unrelated tech', () => {
    expect(containsTechKeyword('Java開発者募集')).toBe(false);
    expect(containsTechKeyword('Python機械学習エンジニア')).toBe(false);
  });
});

describe('extractJobs', () => {
  const baseUrl = 'https://example.co.jp/careers';

  it('extracts jobs from JSON-LD structured data', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@type": "JobPosting",
              "title": "【業務委託】TypeScriptエンジニア",
              "description": "React/Next.jsでのフロントエンド開発",
              "url": "/careers/ts-engineer"
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const jobs = extractJobs(html, baseUrl);
    expect(jobs.length).toBeGreaterThanOrEqual(1);

    const job = jobs[0]!;
    expect(job.title).toContain('TypeScriptエンジニア');
    expect(job.isContract).toBe(true);
    expect(job.isTechRelevant).toBe(true);
    expect(job.url).toBe('https://example.co.jp/careers/ts-engineer');
  });

  it('extracts jobs from HTML with job-related class names', () => {
    const html = `
      <html>
        <body>
          <div class="job-listing">
            <h3 class="title"><a href="/careers/frontend">業務委託 フロントエンドエンジニア（React）</a></h3>
            <p>TypeScript, React, Next.jsを使用したWebアプリケーション開発</p>
          </div>
          <div class="job-listing">
            <h3 class="title"><a href="/careers/backend">正社員 Javaエンジニア</a></h3>
            <p>Spring Bootを使用したバックエンド開発</p>
          </div>
        </body>
      </html>
    `;

    const jobs = extractJobs(html, baseUrl);
    // Should find the contract React job
    const contractJobs = jobs.filter((j) => j.isContract && j.isTechRelevant);
    expect(contractJobs.length).toBeGreaterThanOrEqual(1);
    expect(contractJobs[0]!.title).toContain('フロントエンドエンジニア');
  });

  it('deduplicates jobs by URL', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {"@type": "JobPosting", "title": "業務委託 React開発", "url": "/careers/react"}
          </script>
        </head>
        <body>
          <div class="job-listing">
            <a href="/careers/react"><h3>業務委託 React開発</h3></a>
          </div>
        </body>
      </html>
    `;

    const jobs = extractJobs(html, baseUrl);
    const reactJobs = jobs.filter((j) => j.url.includes('/careers/react'));
    expect(reactJobs.length).toBe(1);
  });

  it('returns empty array for pages with no jobs', () => {
    const html = `
      <html>
        <body>
          <h1>会社概要</h1>
          <p>私たちは素晴らしい会社です。</p>
        </body>
      </html>
    `;

    const jobs = extractJobs(html, baseUrl);
    expect(jobs).toHaveLength(0);
  });
});
