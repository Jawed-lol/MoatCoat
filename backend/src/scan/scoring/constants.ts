export type HeaderName =
  | 'Content-Security-Policy'
  | 'Strict-Transport-Security'
  | 'X-Frame-Options'
  | 'X-Content-Type-Options'
  | 'Referrer-Policy'
  | 'Permissions-Policy';

export type HeaderStatus = 'full' | 'partial' | 'zero';

export interface HeaderRule {
  name: HeaderName;
  /** Points awarded when the header is fully configured. */
  weight: number;
  /** Points awarded for a partial configuration, or null when the header has no partial tier. */
  partialScore: number | null;
}

export interface HeaderEvaluation {
  status: HeaderStatus;
  score: number;
  maxScore: number;
  explanation: string;
  fix: string;
}

export interface HeaderResult {
  name: string;
  present: boolean;
  value: string;
  status: HeaderStatus;
  score: number;
  maxScore: number;
  explanation: string;
  fix: string;
}

export interface ScoringBreakdown {
  [key: string]: HeaderEvaluation;
}

export interface ScoreResult {
  totalScore: number;
  maxScore: number;
  breakdown: ScoringBreakdown;
  headers: HeaderResult[];
}

export const HSTS_MAX_AGE_1_YEAR = 31536000;

export const PERMISSIONS_POLICY_FULL_MIN_FEATURES = 3;

export const PP_SENSITIVE_FEATURES: ReadonlySet<string> = new Set([
  'camera',
  'microphone',
  'geolocation',
  'payment',
  'usb',
]);

export const SCORED_HEADERS: readonly HeaderRule[] = [
  { name: 'Content-Security-Policy', weight: 30, partialScore: 15 },
  { name: 'Strict-Transport-Security', weight: 25, partialScore: 20 },
  { name: 'X-Frame-Options', weight: 15, partialScore: 7 },
  { name: 'X-Content-Type-Options', weight: 10, partialScore: null },
  { name: 'Referrer-Policy', weight: 10, partialScore: 5 },
  { name: 'Permissions-Policy', weight: 10, partialScore: 5 },
];

export const MAX_SCORE = SCORED_HEADERS.reduce((sum, rule) => sum + rule.weight, 0);

export const GRADE_BOUNDARIES: Readonly<Record<string, { min: number; max: number }>> = {
  'A+': { min: 97, max: 100 },
  A: { min: 93, max: 96 },
  'A-': { min: 90, max: 92 },
  'B+': { min: 87, max: 89 },
  B: { min: 83, max: 86 },
  'B-': { min: 80, max: 82 },
  'C+': { min: 77, max: 79 },
  C: { min: 73, max: 76 },
  'C-': { min: 70, max: 72 },
  'D+': { min: 67, max: 69 },
  D: { min: 63, max: 66 },
  'D-': { min: 60, max: 62 },
  F: { min: 0, max: 59 },
} as const;

export const GRADE_MESSAGES: Readonly<Record<string, string>> = {
  'A+': 'All six headers are in place. Nothing further to fix.',
  A: 'Strong posture — one header is close to full weight.',
  'A-': 'Strong posture, with a small gap worth closing.',
  'B+': 'Good posture — a couple of headers are holding you back.',
  B: 'Workable, with room to improve on the heavier headers.',
  'B-': 'Mixed posture — the weak headers are the heavy ones.',
  'C+': 'Average — several headers need attention, CSP first.',
  C: 'Below the mark — more than one header is missing outright.',
  'C-': 'Below the mark — fix the missing headers, then revisit.',
  'D+': 'Weak — the highest-weighted headers are carrying the loss.',
  D: 'Weak — most of the weight is being lost on missing headers.',
  'D-': 'Critical — several headers are absent and the grade shows it.',
  F: 'Critical — the scored headers are largely absent.',
} as const;
