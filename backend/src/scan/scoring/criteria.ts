import { HeaderEvaluation } from './constants.js';

function hasDirective(header: string, directive: string): boolean {
  const parts = header.split(';').map((p) => p.trim().toLowerCase());
  return parts.some((p) => p.startsWith(directive.toLowerCase()));
}

function getMaxAge(header: string): number {
  const match = header.match(/max-age\s*=\s*(\d+)/i);
  return match ? parseInt(match[1], 10) : 0;
}

export function evaluateCSP(value: string): HeaderEvaluation {
  const v = value.trim();
  if (!v) {
    return {
      status: 'zero',
      score: 0,
      maxScore: 30,
      explanation:
        'Content-Security-Policy header is missing. This leaves your site vulnerable to XSS attacks.',
      fix: "Add a CSP header with script-src 'self' and object-src 'none' at minimum.",
    };
  }

  const lower = v.toLowerCase();
  const hasScriptSrc = hasDirective(v, 'script-src');
  const hasObjectSrcNone =
    hasDirective(v, 'object-src') && lower.includes('object-src') && lower.includes("'none'");
  const hasUnsafeInline = lower.includes("'unsafe-inline'");
  const hasWildcard = lower.includes('*');

  if (hasScriptSrc && hasObjectSrcNone && !hasUnsafeInline && !hasWildcard) {
    return {
      status: 'full',
      score: 30,
      maxScore: 30,
      explanation: "CSP is well-configured with script-src restrictions and object-src 'none'.",
      fix: 'No action needed.',
    };
  }

  return {
    status: 'partial',
    score: 15,
    maxScore: 30,
    explanation:
      "CSP is present but uses 'unsafe-inline' or wildcards, which weakens XSS protection.",
    fix: "Remove 'unsafe-inline' and wildcards. Use nonces or hashes for inline scripts.",
  };
}

export function evaluateHSTS(value: string): HeaderEvaluation {
  const v = value.trim();
  if (!v) {
    return {
      status: 'zero',
      score: 0,
      maxScore: 25,
      explanation: "Strict-Transport-Security header is missing. Browsers won't enforce HTTPS.",
      fix: 'Add HSTS with max-age=31536000 (1 year), includeSubDomains, and preload.',
    };
  }

  const maxAge = getMaxAge(v);
  const hasIncludeSubDomains = hasDirective(v, 'includesubdomains');
  const hasPreload = hasDirective(v, 'preload');

  if (maxAge >= 31536000 && hasIncludeSubDomains && hasPreload) {
    return {
      status: 'full',
      score: 25,
      maxScore: 25,
      explanation:
        'HSTS is perfectly configured with 1+ year max-age, includeSubDomains, and preload.',
      fix: 'No action needed. Consider submitting to hstspreload.org.',
    };
  }

  if (maxAge >= 31536000 && (hasIncludeSubDomains || hasPreload)) {
    return {
      status: 'partial',
      score: 20,
      maxScore: 25,
      explanation: `HSTS has sufficient max-age (${maxAge}s) but is missing ${!hasIncludeSubDomains ? 'includeSubDomains' : 'preload'}.`,
      fix: `Add the missing ${!hasIncludeSubDomains ? 'includeSubDomains' : 'preload'} directive.`,
    };
  }

  return {
    status: 'zero',
    score: 0,
    maxScore: 25,
    explanation: `HSTS max-age is only ${maxAge}s (recommend 31536000 = 1 year).`,
    fix: 'Set max-age to at least 31536000 and add includeSubDomains and preload.',
  };
}

export function evaluateXFrameOptions(value: string): HeaderEvaluation {
  const v = value.trim().toUpperCase();
  if (!v) {
    return {
      status: 'zero',
      score: 0,
      maxScore: 15,
      explanation:
        'X-Frame-Options header is missing. Your site can be embedded in iframes (clickjacking risk).',
      fix: 'Add X-Frame-Options: DENY (or SAMEORIGIN if you need self-framing).',
    };
  }

  if (v === 'DENY' || v === 'SAMEORIGIN') {
    return {
      status: 'full',
      score: 15,
      maxScore: 15,
      explanation: `X-Frame-Options is set to ${v}, preventing clickjacking.`,
      fix: 'No action needed.',
    };
  }

  if (v.startsWith('ALLOW-FROM')) {
    return {
      status: 'partial',
      score: 7,
      maxScore: 15,
      explanation: 'X-Frame-Options uses deprecated ALLOW-FROM. Modern browsers ignore it.',
      fix: 'Replace with DENY or SAMEORIGIN. Use CSP frame-ancestors for granular control.',
    };
  }

  return {
    status: 'zero',
    score: 0,
    maxScore: 15,
    explanation: `X-Frame-Options has unrecognized value: ${v}.`,
    fix: 'Use DENY or SAMEORIGIN.',
  };
}

export function evaluateXContentTypeOptions(value: string): HeaderEvaluation {
  const v = value.trim().toLowerCase();
  if (!v) {
    return {
      status: 'zero',
      score: 0,
      maxScore: 10,
      explanation: 'X-Content-Type-Options header is missing. Browsers may MIME-sniff responses.',
      fix: 'Add X-Content-Type-Options: nosniff',
    };
  }

  if (v === 'nosniff') {
    return {
      status: 'full',
      score: 10,
      maxScore: 10,
      explanation: 'X-Content-Type-Options: nosniff prevents MIME sniffing.',
      fix: 'No action needed.',
    };
  }

  return {
    status: 'zero',
    score: 0,
    maxScore: 10,
    explanation: `X-Content-Type-Options has invalid value: ${v}.`,
    fix: "Use 'nosniff'.",
  };
}

function getReferrerPolicyScore(policy: string): {
  status: 'full' | 'partial' | 'zero';
  score: number;
  explanation: string;
  fix: string;
} {
  const p = policy.trim().toLowerCase();

  const fullCreditPolicies = [
    'strict-origin-when-cross-origin',
    'strict-origin',
    'origin',
    'no-referrer',
  ];

  const partialCreditPolicies = ['origin-when-cross-origin', 'no-referrer-when-downgrade'];

  const unsafePolicies = ['unsafe-url'];

  if (fullCreditPolicies.includes(p)) {
    return {
      status: 'full',
      score: 10,
      explanation: `Referrer-Policy: ${p} limits referrer leakage appropriately.`,
      fix: 'No action needed.',
    };
  }

  if (partialCreditPolicies.includes(p)) {
    return {
      status: 'partial',
      score: 5,
      explanation: `Referrer-Policy: ${p} provides basic protection but leaks more than recommended.`,
      fix: 'Upgrade to strict-origin-when-cross-origin or stricter.',
    };
  }

  if (unsafePolicies.includes(p)) {
    return {
      status: 'zero',
      score: 0,
      explanation: `Referrer-Policy: ${p} sends full URLs to all destinations — privacy risk.`,
      fix: 'Change to strict-origin-when-cross-origin or stricter.',
    };
  }

  return {
    status: 'zero',
    score: 0,
    explanation: `Referrer-Policy has unrecognized value: ${p}.`,
    fix: 'Use a standard policy like strict-origin-when-cross-origin.',
  };
}

export function evaluateReferrerPolicy(value: string): HeaderEvaluation {
  const v = value.trim();
  if (!v) {
    return {
      status: 'zero',
      score: 0,
      maxScore: 10,
      explanation: 'Referrer-Policy header is missing. Full URLs may leak to external sites.',
      fix: 'Add Referrer-Policy: strict-origin-when-cross-origin',
    };
  }

  // Referrer-Policy can have multiple policies separated by commas
  // Browser uses the first one it understands, so we evaluate each and pick the best
  const policies = v.split(',').map((p) => p.trim());
  let bestResult: {
    status: 'full' | 'partial' | 'zero';
    score: number;
    explanation: string;
    fix: string;
  } = { status: 'zero', score: 0, explanation: '', fix: '' };

  for (const policy of policies) {
    const result = getReferrerPolicyScore(policy);
    if (result.status === 'full') {
      bestResult = result;
      break; // Full credit is the best possible
    }
    if (result.status === 'partial' && bestResult.status !== 'full') {
      bestResult = result;
    }
    if (result.status === 'zero' && bestResult.status === 'zero') {
      bestResult = result;
    }
  }

  return {
    status: bestResult.status,
    score: bestResult.score,
    maxScore: 10,
    explanation: bestResult.explanation,
    fix: bestResult.fix,
  };
}

export function evaluatePermissionsPolicy(value: string): HeaderEvaluation {
  const v = value.trim();
  if (!v) {
    return {
      status: 'zero',
      score: 0,
      maxScore: 10,
      explanation:
        'Permissions-Policy header is missing. Browser features (camera, mic, location) are unrestricted.',
      fix: 'Add Permissions-Policy restricting sensitive features: camera=(), microphone=(), geolocation=()',
    };
  }

  // Count restricted features (features set to () or (none))
  const features = v.split(',').map((f) => f.trim().toLowerCase());
  const restrictedCount = features.filter(
    (f) => f.endsWith('=()') || f.endsWith('=(none)') || f.endsWith('=(self)')
  ).length;

  if (restrictedCount >= 3) {
    return {
      status: 'full',
      score: 10,
      maxScore: 10,
      explanation: `Permissions-Policy restricts ${restrictedCount} sensitive features (camera, mic, location, etc.).`,
      fix: 'No action needed.',
    };
  }

  if (restrictedCount > 0) {
    return {
      status: 'partial',
      score: 5,
      maxScore: 10,
      explanation: `Permissions-Policy restricts only ${restrictedCount} feature(s). Recommend 3+.`,
      fix: 'Add restrictions for camera, microphone, geolocation, and payment.',
    };
  }

  return {
    status: 'zero',
    score: 0,
    maxScore: 10,
    explanation: 'Permissions-Policy is present but restricts no sensitive features.',
    fix: 'Add restrictions: camera=(), microphone=(), geolocation=()',
  };
}
