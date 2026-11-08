import {
  HeaderEvaluation,
  ScoreResult,
  HeaderResult,
  WEIGHTS,
  SCORE_THRESHOLDS,
  HSTS_CONSTANTS,
  XFO_CONSTANTS,
  RP_CONSTANTS,
  PP_CONSTANTS,
  GRADE_BOUNDARIES,
  GRADE_MESSAGES,
} from './constants.js';

// Helper: case-insensitive header lookup
function getHeader(headers: Record<string, string>, name: string): string {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return lower[name.toLowerCase()] || '';
}

function evaluateCSP(value: string): HeaderEvaluation {
  if (!value) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.CSP_ZERO,
      maxScore: WEIGHTS['Content-Security-Policy'],
      explanation:
        'Content-Security-Policy header is missing. This leaves your site vulnerable to XSS attacks.',
      fix: "Add a CSP header with script-src 'self' and object-src 'none' at minimum.",
    };
  }

  const hasScriptSrcSelf = /script-src\s+[^;]*'self'/.test(value);
  const hasObjectSrcNone = /object-src\s+[^;]*'none'/.test(value);
  const hasUnsafeInline = /'unsafe-inline'/.test(value);
  const hasWildcard = /\*/.test(value);

  if (hasScriptSrcSelf && hasObjectSrcNone && !hasUnsafeInline && !hasWildcard) {
    return {
      status: 'full',
      score: SCORE_THRESHOLDS.CSP_FULL,
      maxScore: WEIGHTS['Content-Security-Policy'],
      explanation: 'Strong CSP with script-src self and object-src none.',
      fix: 'CSP is well configured.',
    };
  }

  if (hasUnsafeInline || hasWildcard) {
    return {
      status: 'partial',
      score: SCORE_THRESHOLDS.CSP_PARTIAL,
      maxScore: WEIGHTS['Content-Security-Policy'],
      explanation: 'CSP present but uses unsafe-inline or wildcards, weakening protection.',
      fix: "Remove 'unsafe-inline' and wildcards; use nonces or hashes for inline scripts.",
    };
  }

  return {
    status: 'partial',
    score: SCORE_THRESHOLDS.CSP_PARTIAL,
    maxScore: WEIGHTS['Content-Security-Policy'],
    explanation: 'CSP present but missing recommended directives.',
    fix: "Add script-src 'self' and object-src 'none' directives.",
  };
}

function evaluateHSTS(value: string): HeaderEvaluation {
  if (!value) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.HSTS_ZERO,
      maxScore: WEIGHTS['Strict-Transport-Security'],
      explanation: "Strict-Transport-Security header is missing. Browsers won't enforce HTTPS.",
      fix: 'Add HSTS with max-age=31536000 (1 year), includeSubDomains, and preload.',
    };
  }

  const maxAgeMatch = value.match(/max-age\s*=\s*(\d+)/i);
  const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 0;
  const hasIncludeSubDomains = /includeSubDomains/i.test(value);
  const hasPreload = /preload/i.test(value);

  if (maxAge >= HSTS_CONSTANTS.MAX_AGE_1_YEAR && hasIncludeSubDomains && hasPreload) {
    return {
      status: 'full',
      score: SCORE_THRESHOLDS.HSTS_FULL,
      maxScore: WEIGHTS['Strict-Transport-Security'],
      explanation: 'HSTS configured with max-age >= 1 year, includeSubDomains, and preload.',
      fix: 'HSTS is well configured.',
    };
  }

  if (maxAge >= HSTS_CONSTANTS.MAX_AGE_1_YEAR) {
    return {
      status: 'partial',
      score: HSTS_CONSTANTS.PARTIAL_SCORE,
      maxScore: WEIGHTS['Strict-Transport-Security'],
      explanation: 'HSTS present with max-age >= 1 year but missing includeSubDomains or preload.',
      fix: 'Add includeSubDomains and preload directives.',
    };
  }

  return {
    status: 'zero',
    score: SCORE_THRESHOLDS.HSTS_ZERO,
    maxScore: WEIGHTS['Strict-Transport-Security'],
    explanation: 'HSTS max-age is less than 1 year.',
    fix: 'Set max-age to at least 31536000 (1 year).',
  };
}

function evaluateXFrameOptions(value: string): HeaderEvaluation {
  if (!value) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.XFO_ZERO,
      maxScore: WEIGHTS['X-Frame-Options'],
      explanation:
        'X-Frame-Options header is missing. Your site can be embedded in iframes (clickjacking risk).',
      fix: 'Add X-Frame-Options: DENY (or SAMEORIGIN if you need self-framing).',
    };
  }

  const upper = value.toUpperCase();
  if (upper === 'DENY' || upper === 'SAMEORIGIN') {
    return {
      status: 'full',
      score: SCORE_THRESHOLDS.XFO_FULL,
      maxScore: WEIGHTS['X-Frame-Options'],
      explanation: `X-Frame-Options set to ${upper}.`,
      fix: 'X-Frame-Options is well configured.',
    };
  }

  return {
    status: 'partial',
    score: XFO_CONSTANTS.PARTIAL_SCORE,
    maxScore: WEIGHTS['X-Frame-Options'],
    explanation: `X-Frame-Options set to deprecated value: ${value}.`,
    fix: 'Use DENY or SAMEORIGIN instead.',
  };
}

function evaluateXContentTypeOptions(value: string): HeaderEvaluation {
  if (!value) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.XCTO_ZERO,
      maxScore: WEIGHTS['X-Content-Type-Options'],
      explanation: 'X-Content-Type-Options header is missing. Browsers may MIME-sniff responses.',
      fix: 'Add X-Content-Type-Options: nosniff',
    };
  }

  if (value.toLowerCase() === 'nosniff') {
    return {
      status: 'full',
      score: SCORE_THRESHOLDS.XCTO_FULL,
      maxScore: WEIGHTS['X-Content-Type-Options'],
      explanation: 'X-Content-Type-Options set to nosniff.',
      fix: 'X-Content-Type-Options is well configured.',
    };
  }

  return {
    status: 'zero',
    score: SCORE_THRESHOLDS.XCTO_ZERO,
    maxScore: WEIGHTS['X-Content-Type-Options'],
    explanation: `X-Content-Type-Options has unexpected value: ${value}.`,
    fix: 'Set to nosniff.',
  };
}

function evaluateReferrerPolicy(value: string): HeaderEvaluation {
  if (!value) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.RP_ZERO,
      maxScore: WEIGHTS['Referrer-Policy'],
      explanation: 'Referrer-Policy header is missing. Full URLs may leak to external sites.',
      fix: 'Add Referrer-Policy: strict-origin-when-cross-origin',
    };
  }

  const policies = value.split(',').map((p) => p.trim().toLowerCase());
  const hasStrict = policies.includes('strict-origin-when-cross-origin');
  const hasNoReferrer = policies.includes('no-referrer');
  const hasOrigin = policies.includes('origin') || policies.includes('origin-when-cross-origin');
  const hasUnsafe = policies.includes('unsafe-url');

  if (hasStrict || hasNoReferrer) {
    return {
      status: 'full',
      score: SCORE_THRESHOLDS.RP_FULL,
      maxScore: WEIGHTS['Referrer-Policy'],
      explanation: `Referrer-Policy set to ${hasStrict ? 'strict-origin-when-cross-origin' : 'no-referrer'}.`,
      fix: 'Referrer-Policy is well configured.',
    };
  }

  if (hasOrigin) {
    return {
      status: 'partial',
      score: RP_CONSTANTS.PARTIAL_SCORE,
      maxScore: WEIGHTS['Referrer-Policy'],
      explanation: 'Referrer-Policy present but less strict than recommended.',
      fix: 'Use strict-origin-when-cross-origin or no-referrer.',
    };
  }

  if (hasUnsafe) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.RP_ZERO,
      maxScore: WEIGHTS['Referrer-Policy'],
      explanation: 'Referrer-Policy set to unsafe-url, which leaks full URLs.',
      fix: 'Change to strict-origin-when-cross-origin or no-referrer.',
    };
  }

  return {
    status: 'zero',
    score: SCORE_THRESHOLDS.RP_ZERO,
    maxScore: WEIGHTS['Referrer-Policy'],
    explanation: `Referrer-Policy has unrecognized value: ${value}.`,
    fix: 'Use strict-origin-when-cross-origin or no-referrer.',
  };
}

function evaluatePermissionsPolicy(value: string): HeaderEvaluation {
  if (!value) {
    return {
      status: 'zero',
      score: SCORE_THRESHOLDS.PP_ZERO,
      maxScore: WEIGHTS['Permissions-Policy'],
      explanation:
        'Permissions-Policy header is missing. Browser features (camera, mic, location) are unrestricted.',
      fix: 'Add Permissions-Policy restricting sensitive features: camera=(), microphone=(), geolocation=()',
    };
  }

  const features = value.split(',').map((f) => f.trim().toLowerCase());
  const restricted = features.filter((f) => f.endsWith('=()') || f.endsWith('=() ')).length;

  if (restricted >= PP_CONSTANTS.FULL_MIN_FEATURES) {
    return {
      status: 'full',
      score: SCORE_THRESHOLDS.PP_FULL,
      maxScore: WEIGHTS['Permissions-Policy'],
      explanation: `Permissions-Policy restricts ${restricted} features.`,
      fix: 'Permissions-Policy is well configured.',
    };
  }

  if (restricted > 0) {
    return {
      status: 'partial',
      score: PP_CONSTANTS.PARTIAL_SCORE,
      maxScore: WEIGHTS['Permissions-Policy'],
      explanation: `Permissions-Policy restricts ${restricted} features (recommend ${PP_CONSTANTS.FULL_MIN_FEATURES}+).`,
      fix: `Add restrictions for camera, microphone, and geolocation at minimum.`,
    };
  }

  return {
    status: 'zero',
    score: SCORE_THRESHOLDS.PP_ZERO,
    maxScore: WEIGHTS['Permissions-Policy'],
    explanation: 'Permissions-Policy present but restricts no features.',
    fix: 'Add restrictions: camera=(), microphone=(), geolocation=()',
  };
}

export function scoreHeaders(headers: Record<string, string>): ScoreResult {
  const headerNames = [
    'Content-Security-Policy',
    'Strict-Transport-Security',
    'X-Frame-Options',
    'X-Content-Type-Options',
    'Referrer-Policy',
    'Permissions-Policy',
  ] as const;

  const evaluators = [
    evaluateCSP,
    evaluateHSTS,
    evaluateXFrameOptions,
    evaluateXContentTypeOptions,
    evaluateReferrerPolicy,
    evaluatePermissionsPolicy,
  ] as const;

  const headerResults: HeaderResult[] = headerNames.map((name, i) => {
    const value = getHeader(headers, name);
    const evaluation = evaluators[i](value);
    return {
      name,
      present: Boolean(value),
      value,
      status: evaluation.status,
      score: evaluation.score,
      maxScore: evaluation.maxScore,
      explanation: evaluation.explanation,
      fix: evaluation.fix,
    };
  });

  const breakdown: ScoreResult['breakdown'] = {};
  headerResults.forEach((h) => {
    breakdown[h.name] = {
      status: h.status,
      score: h.score,
      maxScore: h.maxScore,
      explanation: h.explanation,
      fix: h.fix,
    };
  });

  const totalScore = headerResults.reduce((sum, h) => sum + h.score, 0);

  return {
    totalScore,
    maxScore: 100,
    breakdown,
    headers: headerResults,
  };
}

export function gradeFromScore(score: number): string {
  for (const [grade, bounds] of Object.entries(GRADE_BOUNDARIES)) {
    if (score >= bounds.min && score <= bounds.max) {
      return grade;
    }
  }
  return 'F';
}

export function getGradeMessage(grade: string): string {
  return GRADE_MESSAGES[grade] || GRADE_MESSAGES['F'];
}
