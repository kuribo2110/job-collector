import { describe, it, expect } from 'vitest';
import { parseRobotsTxt } from '../../src/crawler/robots-txt.js';

describe('parseRobotsTxt', () => {
  it('parses wildcard user-agent disallow rules', () => {
    const content = `
User-agent: *
Disallow: /admin
Disallow: /private
Allow: /public
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toContain('/admin');
    expect(rules.disallowedPaths).toContain('/private');
    expect(rules.disallowedPaths).not.toContain('/public');
  });

  it('uses specific user-agent section when available', () => {
    const content = `
User-agent: *
Disallow: /everything

User-agent: job-collector
Disallow: /secret
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toContain('/secret');
    expect(rules.disallowedPaths).not.toContain('/everything');
  });

  it('falls back to wildcard when no specific section exists', () => {
    const content = `
User-agent: *
Disallow: /admin

User-agent: Googlebot
Disallow: /google-only
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toContain('/admin');
    expect(rules.disallowedPaths).not.toContain('/google-only');
  });

  it('handles empty disallow (allow all)', () => {
    const content = `
User-agent: *
Disallow:
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toHaveLength(0);
  });

  it('ignores comments', () => {
    const content = `
# This is a comment
User-agent: *
# Another comment
Disallow: /secret
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toEqual(['/secret']);
  });

  it('handles inline comments after paths', () => {
    const content = `
User-agent: *
Disallow: /admin # admin area
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toContain('/admin');
  });

  it('returns empty rules for empty content', () => {
    const rules = parseRobotsTxt('');
    expect(rules.disallowedPaths).toHaveLength(0);
  });

  it('handles multiple user-agent lines for same section', () => {
    const content = `
User-agent: job-collector
User-agent: research-bot
Disallow: /blocked
    `;

    const rules = parseRobotsTxt(content);
    expect(rules.disallowedPaths).toContain('/blocked');
  });
});
