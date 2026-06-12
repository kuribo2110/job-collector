import { describe, it, expect } from 'vitest';
import { isBlockedDomain, BLOCKED_DOMAINS } from '../../src/config/blocked-domains.js';

describe('isBlockedDomain', () => {
  it('blocks known job platform domains', () => {
    expect(isBlockedDomain('levtech.jp')).toBe(true);
    expect(isBlockedDomain('wantedly.com')).toBe(true);
    expect(isBlockedDomain('crowdtech.jp')).toBe(true);
    expect(isBlockedDomain('green-japan.com')).toBe(true);
    expect(isBlockedDomain('findy-code.io')).toBe(true);
  });

  it('blocks subdomains of blocked domains', () => {
    expect(isBlockedDomain('careers.levtech.jp')).toBe(true);
    expect(isBlockedDomain('www.wantedly.com')).toBe(true);
    expect(isBlockedDomain('jobs.crowdtech.jp')).toBe(true);
    expect(isBlockedDomain('freelance.midworks.com')).toBe(true);
  });

  it('blocks crowdsourcing platforms', () => {
    expect(isBlockedDomain('lancers.jp')).toBe(true);
    expect(isBlockedDomain('crowdworks.jp')).toBe(true);
    expect(isBlockedDomain('coconala.com')).toBe(true);
  });

  it('allows legitimate company domains', () => {
    expect(isBlockedDomain('smarthr.co.jp')).toBe(false);
    expect(isBlockedDomain('layerx.co.jp')).toBe(false);
    expect(isBlockedDomain('mercari.com')).toBe(false);
    expect(isBlockedDomain('example.co.jp')).toBe(false);
  });

  it('handles www prefix correctly', () => {
    expect(isBlockedDomain('www.levtech.jp')).toBe(true);
    expect(isBlockedDomain('www.smarthr.co.jp')).toBe(false);
  });

  it('is case-insensitive', () => {
    expect(isBlockedDomain('LEVTECH.JP')).toBe(true);
    expect(isBlockedDomain('Wantedly.Com')).toBe(true);
  });

  it('does not block partial matches', () => {
    // "type.jp" is blocked, but "prototype.jp" should not be
    expect(isBlockedDomain('type.jp')).toBe(true);
    expect(isBlockedDomain('prototype.jp')).toBe(false);
  });
});

describe('BLOCKED_DOMAINS', () => {
  it('contains expected number of domains', () => {
    expect(BLOCKED_DOMAINS.size).toBeGreaterThan(30);
  });

  it('is a Set for O(1) lookup', () => {
    expect(BLOCKED_DOMAINS).toBeInstanceOf(Set);
  });
});
