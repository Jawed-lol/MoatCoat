import {
  HeaderEvaluation,
  HeaderRule,
  HeaderName,
  ScoreResult,
  HeaderResult,
  HSTS_MAX_AGE_1_YEAR,
  PERMISSIONS_POLICY_FULL_MIN_FEATURES,
  PP_SENSITIVE_FEATURES,
  GRADE_BOUNDARIES,
  GRADE_MESSAGES,
  SCORED_HEADERS,
  MAX_SCORE,
} from './constants.js';

function getHeader(headers: Record<string, string>, name: string): string {
  const lower = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return lower[name.toLowerCase()] || '';
}

function evaluation(
  rule: HeaderRule,
  status: HeaderEvaluation['status'],
  explanation: string,
  fix: string
): HeaderEvaluation {
  let score = 0;
  if (status === 'full') score = rule.weight;
  else if (status === 'partial') score = rule.partialScore ?? 0;

  return { status, score, maxScore: rule.weight, explanation, fix };
}

function evaluateCSP(rule: HeaderRule, value: string): HeaderEvaluation {
  if (!value) {
    return evaluation(
      rule,
      'zero',
      'Content-Security-Policy header is missing. This leaves your site vulnerable to XSS attacks.',
      "Add a CSP header with script-src 'self' and object-src 'none' at minimum."
    );
  }

  // A missing fetch directive falls back to default-src, as browsers apply it.
  const directive = (name: string) =>
    value.match(new RegExp(`(?:^|;)\\s*${name}\\s+([^;]*)`, 'i'))?.[1];
  const defaultSources = directive('default-src') ?? '';
  const hasScriptSrcSelf = (directive('script-src') ?? defaultSources).includes("'self'");
  const hasObjectSrcNone = (directive('object-src') ?? defaultSources).includes("'none'");
  const hasUnsafeInline = /'unsafe-inline'/.test(value);
  const hasWildcard = /(?:^|[;\s])\*(?:[;\s]|$)/.test(value);

  if (hasScriptSrcSelf && hasObjectSrcNone && !hasUnsafeInline && !hasWildcard) {
    return evaluation(
      rule,
      'full',
      'Strong CSP with script-src self and object-src none.',
      'CSP is well configured.'
    );
  }

  if (hasUnsafeInline || hasWildcard) {
    return evaluation(
      rule,
      'partial',
      'CSP present but uses unsafe-inline or wildcards, weakening protection.',
      "Remove 'unsafe-inline' and wildcards; use nonces or hashes for inline scripts."
    );
  }

  return evaluation(
    rule,
    'partial',
    'CSP present but missing recommended directives.',
    "Add script-src 'self' and object-src 'none' directives."
  );
}

function evaluateHSTS(
  rule: HeaderRule,
  value: string,
  context: { isHttps: boolean }
): HeaderEvaluation {
  if (!value) {
    return evaluation(
      rule,
      'zero',
      "Strict-Transport-Security header is missing. Browsers won't enforce HTTPS.",
      'Add HSTS with max-age=31536000 (1 year), includeSubDomains, and preload.'
    );
  }

  if (!context.isHttps) {
    return evaluation(
      rule,
      'zero',
      'HSTS is ignored over HTTP, so this header provides no protection.',
      'Serve the site over HTTPS before relying on HSTS.'
    );
  }

  const maxAgeMatch = value.match(/max-age\s*=\s*(\d+)/i);
  const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 0;
  const hasIncludeSubDomains = /includeSubDomains/i.test(value);
  const hasPreload = /preload/i.test(value);

  if (maxAge >= HSTS_MAX_AGE_1_YEAR && hasIncludeSubDomains && hasPreload) {
    return evaluation(
      rule,
      'full',
      'HSTS configured with max-age >= 1 year, includeSubDomains, and preload.',
      'HSTS is well configured.'
    );
  }

  if (maxAge >= HSTS_MAX_AGE_1_YEAR) {
    return evaluation(
      rule,
      'partial',
      'HSTS present with max-age >= 1 year but missing includeSubDomains or preload.',
      'Add includeSubDomains and preload directives.'
    );
  }

  return evaluation(
    rule,
    'zero',
    'HSTS max-age is less than 1 year.',
    'Set max-age to at least 31536000 (1 year).'
  );
}

function evaluateXFrameOptions(rule: HeaderRule, value: string): HeaderEvaluation {
  if (!value) {
    return evaluation(
      rule,
      'zero',
      'X-Frame-Options header is missing. Your site can be embedded in iframes (clickjacking risk).',
      'Add X-Frame-Options: DENY (or SAMEORIGIN if you need self-framing).'
    );
  }

  // A proxy and the app both setting it arrive joined: "SAMEORIGIN, SAMEORIGIN".
  const values = new Set(value.split(',').map((v) => v.trim().toUpperCase()));
  const upper = [...values].join(', ');
  if (values.size === 1 && (upper === 'DENY' || upper === 'SAMEORIGIN')) {
    return evaluation(
      rule,
      'full',
      `X-Frame-Options set to ${upper}.`,
      'X-Frame-Options is well configured.'
    );
  }

  return evaluation(
    rule,
    'partial',
    `X-Frame-Options set to deprecated value: ${value}.`,
    'Use DENY or SAMEORIGIN instead.'
  );
}

function evaluateXContentTypeOptions(rule: HeaderRule, value: string): HeaderEvaluation {
  if (!value) {
    return evaluation(
      rule,
      'zero',
      'X-Content-Type-Options header is missing. Browsers may MIME-sniff responses.',
      'Add X-Content-Type-Options: nosniff'
    );
  }

  // Browsers read only the first value, so a duplicated "nosniff, nosniff" still counts.
  if (value.split(',')[0].trim().toLowerCase() === 'nosniff') {
    return evaluation(
      rule,
      'full',
      'X-Content-Type-Options set to nosniff.',
      'X-Content-Type-Options is well configured.'
    );
  }

  return evaluation(
    rule,
    'zero',
    `X-Content-Type-Options has unexpected value: ${value}.`,
    'Set to nosniff.'
  );
}

const REFERRER_POLICY_STATUS: Record<string, HeaderEvaluation['status']> = {
  'no-referrer': 'full',
  'same-origin': 'full',
  'strict-origin': 'full',
  'strict-origin-when-cross-origin': 'full',
  origin: 'partial',
  'origin-when-cross-origin': 'partial',
  'no-referrer-when-downgrade': 'zero',
  'unsafe-url': 'zero',
};

function evaluateReferrerPolicy(rule: HeaderRule, value: string): HeaderEvaluation {
  if (!value) {
    return evaluation(
      rule,
      'zero',
      'Referrer-Policy header is missing. Full URLs may leak to external sites.',
      'Add Referrer-Policy: strict-origin-when-cross-origin'
    );
  }

  // Browsers apply the last policy they recognise, so a fallback list is read right to left.
  const policy = value
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p) => Object.hasOwn(REFERRER_POLICY_STATUS, p))
    .pop();
  const status = policy ? REFERRER_POLICY_STATUS[policy] : undefined;

  if (status === 'full') {
    return evaluation(
      rule,
      'full',
      `Referrer-Policy set to ${policy}.`,
      'Referrer-Policy is well configured.'
    );
  }

  if (status === 'partial') {
    return evaluation(
      rule,
      'partial',
      'Referrer-Policy present but less strict than recommended.',
      'Use strict-origin-when-cross-origin or no-referrer.'
    );
  }

  if (policy) {
    return evaluation(
      rule,
      'zero',
      `Referrer-Policy set to ${policy}, which leaks full URLs.`,
      'Change to strict-origin-when-cross-origin or no-referrer.'
    );
  }

  return evaluation(
    rule,
    'zero',
    `Referrer-Policy has unrecognized value: ${value}.`,
    'Use strict-origin-when-cross-origin or no-referrer.'
  );
}

function evaluatePermissionsPolicy(rule: HeaderRule, value: string): HeaderEvaluation {
  if (!value) {
    return evaluation(
      rule,
      'zero',
      'Permissions-Policy header is missing. Browser features (camera, mic, location) are unrestricted.',
      'Add Permissions-Policy restricting sensitive features: camera=(), microphone=(), geolocation=()'
    );
  }

  const restricted = value
    .split(',')
    .map((feature) => feature.trim().toLowerCase())
    .filter((feature) => feature.endsWith('=()'))
    .map((feature) => feature.slice(0, -3))
    .filter((feature) => PP_SENSITIVE_FEATURES.has(feature)).length;

  if (restricted >= PERMISSIONS_POLICY_FULL_MIN_FEATURES) {
    return evaluation(
      rule,
      'full',
      `Permissions-Policy restricts ${restricted} features.`,
      'Permissions-Policy is well configured.'
    );
  }

  if (restricted > 0) {
    return evaluation(
      rule,
      'partial',
      `Permissions-Policy restricts ${restricted} features (recommend ${PERMISSIONS_POLICY_FULL_MIN_FEATURES}+).`,
      'Add restrictions for camera, microphone, and geolocation at minimum.'
    );
  }

  return evaluation(
    rule,
    'zero',
    'Permissions-Policy present but restricts no features.',
    'Add restrictions: camera=(), microphone=(), geolocation=()'
  );
}

const EVALUATORS: Record<
  HeaderName,
  (rule: HeaderRule, value: string, context: { isHttps: boolean }) => HeaderEvaluation
> = {
  'Content-Security-Policy': evaluateCSP,
  'Strict-Transport-Security': evaluateHSTS,
  'X-Frame-Options': evaluateXFrameOptions,
  'X-Content-Type-Options': evaluateXContentTypeOptions,
  'Referrer-Policy': evaluateReferrerPolicy,
  'Permissions-Policy': evaluatePermissionsPolicy,
};

export function scoreHeaders(
  headers: Record<string, string>,
  options: { isHttps?: boolean } = {}
): ScoreResult {
  const context = { isHttps: options.isHttps ?? false };

  const headerResults: HeaderResult[] = SCORED_HEADERS.map((rule) => {
    const value = getHeader(headers, rule.name);
    const evaluated = EVALUATORS[rule.name](rule, value, context);

    return {
      name: rule.name,
      present: Boolean(value),
      value,
      status: evaluated.status,
      score: evaluated.score,
      maxScore: evaluated.maxScore,
      explanation: evaluated.explanation,
      fix: evaluated.fix,
    };
  });

  const totalScore = headerResults.reduce((sum, h) => sum + h.score, 0);

  return {
    totalScore,
    maxScore: MAX_SCORE,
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
