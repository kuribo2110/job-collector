import { describe, it, expect } from 'vitest';
import {
  extractDomain,
  normalizeUrl,
  isCareerPath,
  isCrawlable,
  resolveUrl,
} from '../../src/utils/url-utils.js';

describe('extractDomain', () => {
  it('extracts domain from valid URLs', () => {
    expect(extractDomain('https://smarthr.co.jp/recruit')).toBe('smarthr.co.jp');
    expect(extractDomain('https://www.example.com/jobs')).toBe('www.example.com');
    expect(extractDomain('http://careers.layerx.co.jp')).toBe('careers.layerx.co.jp');
  });

  it('returns null for invalid URLs', () => {
    expect(extractDomain('not-a-url')).toBeNull();
    expect(extractDomain('')).toBeNull();
    expect(extractDomain('ftp://')).toBeNull();
  });

  it('lowercases the domain', () => {
    expect(extractDomain('https://EXAMPLE.COM/path')).toBe('example.com');
  });
});

describe('normalizeUrl', () => {
  it('removes trailing slashes', () => {
    expect(normalizeUrl('https://example.com/careers/')).toBe('https://example.com/careers');
  });

  it('preserves root path slash', () => {
    expect(normalizeUrl('https://example.com/')).toBe('https://example.com/');
  });

  it('removes fragments', () => {
    expect(normalizeUrl('https://example.com/jobs#section')).toBe('https://example.com/jobs');
  });

  it('sorts query parameters', () => {
    expect(normalizeUrl('https://example.com/jobs?b=2&a=1')).toBe(
      'https://example.com/jobs?a=1&b=2',
    );
  });

  it('returns original string for invalid URLs', () => {
    expect(normalizeUrl('not-a-url')).toBe('not-a-url');
  });
});

describe('isCareerPath', () => {
  it('detects common career paths', () => {
    expect(isCareerPath('https://example.com/careers')).toBe(true);
    expect(isCareerPath('https://example.com/jobs')).toBe(true);
    expect(isCareerPath('https://example.com/recruit')).toBe(true);
    expect(isCareerPath('https://example.com/hiring')).toBe(true);
  });

  it('detects Japanese career paths', () => {
    expect(isCareerPath('https://example.com/採用情報')).toBe(true);
  });

  it('detects nested career paths', () => {
    expect(isCareerPath('https://example.com/recruit/engineer')).toBe(true);
    expect(isCareerPath('https://example.com/careers/engineer')).toBe(true);
  });

  it('rejects non-career paths', () => {
    expect(isCareerPath('https://example.com/about')).toBe(false);
    expect(isCareerPath('https://example.com/products')).toBe(false);
    expect(isCareerPath('https://example.com/blog')).toBe(false);
  });

  it('is case-insensitive', () => {
    expect(isCareerPath('https://example.com/Careers')).toBe(true);
    expect(isCareerPath('https://example.com/RECRUIT')).toBe(true);
  });
});

describe('isCrawlable', () => {
  it('allows valid company URLs', () => {
    expect(isCrawlable('https://smarthr.co.jp/recruit')).toBe(true);
    expect(isCrawlable('http://example.co.jp/careers')).toBe(true);
  });

  it('blocks job platform URLs', () => {
    expect(isCrawlable('https://levtech.jp/jobs/123')).toBe(false);
    expect(isCrawlable('https://wantedly.com/projects/456')).toBe(false);
  });

  it('blocks non-HTTP protocols', () => {
    expect(isCrawlable('ftp://example.com/file')).toBe(false);
    expect(isCrawlable('file:///etc/passwd')).toBe(false);
  });

  it('returns false for invalid URLs', () => {
    expect(isCrawlable('not-a-url')).toBe(false);
    expect(isCrawlable('')).toBe(false);
  });
});

describe('resolveUrl', () => {
  it('resolves relative paths', () => {
    expect(resolveUrl('https://example.com/careers', '/jobs/123')).toBe(
      'https://example.com/jobs/123',
    );
  });

  it('resolves relative paths without leading slash', () => {
    expect(resolveUrl('https://example.com/careers/', 'detail')).toBe(
      'https://example.com/careers/detail',
    );
  });

  it('returns absolute URLs unchanged', () => {
    expect(resolveUrl('https://example.com', 'https://other.com/page')).toBe(
      'https://other.com/page',
    );
  });

  it('returns relative string on invalid base', () => {
    expect(resolveUrl('not-valid', '/path')).toBe('/path');
  });
});
