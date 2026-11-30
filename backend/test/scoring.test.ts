import { describe, it, expect } from 'bun:test';
import { SCORED_HEADERS, GRADE_BOUNDARIES, GRADE_MESSAGES } from '../src/scan/scoring/constants';
import { scoreHeaders, gradeFromScore } from '../src/scan/scoring/scoring';

const header = (result: ReturnType<typeof scoreHeaders>, name: string) =>
  result.headers.find((h) => h.name === name)!;

describe('scoring constants', () => {
  it('has correct weights summing to 100', () => {
    const sum = SCORED_HEADERS.reduce((total, rule) => total + rule.weight, 0);
    expect(sum).toBe(100);
  });

  it('has correct grade boundaries', () => {
    expect(GRADE_BOUNDARIES['A+']).toEqual({ min: 97, max: 100 });
    expect(GRADE_BOUNDARIES['F']).toEqual({ min: 0, max: 59 });
  });

  it('has grade messages for each grade band', () => {
    expect(GRADE_MESSAGES['A+']).toBeDefined();
    expect(GRADE_MESSAGES['F']).toBeDefined();
  });
});

describe('scoring functions', () => {
  it('scoreHeaders returns correct total for all full', () => {
    const headers = {
      'Content-Security-Policy': "default-src 'self'; script-src 'self'; object-src 'none'",
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
    const result = scoreHeaders(headers, { isHttps: true });
    expect(result.totalScore).toBe(100);
    expect(result.maxScore).toBe(100);
    expect(header(result, 'Content-Security-Policy').score).toBe(30);
    expect(header(result, 'Strict-Transport-Security').score).toBe(25);
  });

  it('scoreHeaders returns correct total for all missing', () => {
    const headers = {
      'Content-Security-Policy': '',
      'Strict-Transport-Security': '',
      'X-Frame-Options': '',
      'X-Content-Type-Options': '',
      'Referrer-Policy': '',
      'Permissions-Policy': '',
    };
    const result = scoreHeaders(headers);
    expect(result.totalScore).toBe(0);
  });

  it('does not award HSTS credit over plain HTTP', () => {
    const result = scoreHeaders(
      { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload' },
      { isHttps: false }
    );

    expect(header(result, 'Strict-Transport-Security').score).toBe(0);
    expect(header(result, 'Strict-Transport-Security').explanation).toContain('HTTP');
  });

  it('does not award full Permissions-Policy credit for harmless features', () => {
    const result = scoreHeaders({
      'Permissions-Policy': 'fullscreen=(), picture-in-picture=(), autoplay=()',
    });

    expect(header(result, 'Permissions-Policy').score).toBe(0);
  });

  it('does not treat subdomain wildcard *.example.com as a CSP wildcard', () => {
    const result = scoreHeaders(
      {
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self'; object-src 'none' image-src *.example.com",
      },
      { isHttps: true }
    );

    // Should be full score (30/30) because *.example.com is a legitimate subdomain wildcard,
    // not a bare * source expression.
    expect(header(result, 'Content-Security-Policy').score).toBe(30);
  });

  it('treats bare * source expression as a CSP wildcard', () => {
    const result = scoreHeaders(
      {
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self'; object-src 'none' img-src *",
      },
      { isHttps: true }
    );

    // Bare * is a real wildcard → partial score (partialScore for CSP weight 30 is 15)
    expect(header(result, 'Content-Security-Policy').status).toBe('partial');
  });

  it('does not treat nonce/hash values containing * as wildcards', () => {
    const result = scoreHeaders(
      {
        'Content-Security-Policy':
          "default-src 'self'; script-src 'nonce-abc123*' 'self'; object-src 'none'",
      },
      { isHttps: true }
    );

    // * inside a nonce string should NOT trigger wildcard penalty
    expect(header(result, 'Content-Security-Policy').status).toBe('full');
  });

  it('gradeFromScore returns correct letter grades', () => {
    expect(gradeFromScore(100)).toBe('A+');
    expect(gradeFromScore(97)).toBe('A+');
    expect(gradeFromScore(96)).toBe('A');
    expect(gradeFromScore(93)).toBe('A');
    expect(gradeFromScore(92)).toBe('A-');
    expect(gradeFromScore(90)).toBe('A-');
    expect(gradeFromScore(89)).toBe('B+');
    expect(gradeFromScore(87)).toBe('B+');
    expect(gradeFromScore(86)).toBe('B');
    expect(gradeFromScore(83)).toBe('B');
    expect(gradeFromScore(82)).toBe('B-');
    expect(gradeFromScore(80)).toBe('B-');
    expect(gradeFromScore(79)).toBe('C+');
    expect(gradeFromScore(77)).toBe('C+');
    expect(gradeFromScore(76)).toBe('C');
    expect(gradeFromScore(73)).toBe('C');
    expect(gradeFromScore(72)).toBe('C-');
    expect(gradeFromScore(70)).toBe('C-');
    expect(gradeFromScore(69)).toBe('D+');
    expect(gradeFromScore(67)).toBe('D+');
    expect(gradeFromScore(66)).toBe('D');
    expect(gradeFromScore(63)).toBe('D');
    expect(gradeFromScore(62)).toBe('D-');
    expect(gradeFromScore(60)).toBe('D-');
    expect(gradeFromScore(59)).toBe('F');
    expect(gradeFromScore(0)).toBe('F');
  });
});
describe('scoring edge cases', () => {
  const score = (name: string, value: string) =>
    header(scoreHeaders({ [name]: value }, { isHttps: true }), name);

  it('counts duplicated XFO and XCTO values joined by a proxy', () => {
    expect(score('X-Frame-Options', 'SAMEORIGIN, SAMEORIGIN').status).toBe('full');
    expect(score('X-Content-Type-Options', 'nosniff, nosniff').status).toBe('full');
    expect(score('X-Frame-Options', 'DENY, SAMEORIGIN').status).toBe('partial');
  });

  it('treats same-origin and strict-origin as full Referrer-Policy', () => {
    expect(score('Referrer-Policy', 'same-origin').status).toBe('full');
    expect(score('Referrer-Policy', 'strict-origin').status).toBe('full');
  });

  it('reads Referrer-Policy fallbacks the way browsers do: last known value wins', () => {
    expect(score('Referrer-Policy', 'no-referrer, unsafe-url').status).toBe('zero');
    expect(score('Referrer-Policy', 'unsafe-url, made-up-policy, same-origin').status).toBe('full');
    expect(score('Referrer-Policy', 'constructor').explanation).toContain('unrecognized');
  });

  it('lets default-src stand in for a missing script-src and object-src', () => {
    expect(score('Content-Security-Policy', "default-src 'self'; object-src 'none'").status).toBe(
      'full'
    );
    expect(score('Content-Security-Policy', "default-src 'none'; script-src 'self'").status).toBe(
      'full'
    );
    expect(score('Content-Security-Policy', "default-src 'self'").status).toBe('partial');
  });
});
