export type HeaderName =
  | 'Content-Security-Policy'
  | 'Strict-Transport-Security'
  | 'X-Frame-Options'
  | 'X-Content-Type-Options'
  | 'Referrer-Policy'
  | 'Permissions-Policy';

export const WEIGHTS: Readonly<Record<HeaderName, number>> = {
  'Content-Security-Policy': 30,
  'Strict-Transport-Security': 25,
  'X-Frame-Options': 15,
  'X-Content-Type-Options': 10,
  'Referrer-Policy': 10,
  'Permissions-Policy': 10,
} as const;

export const SCORE_THRESHOLDS: Readonly<Record<string, number>> = {
  CSP_FULL: 30,
  CSP_PARTIAL: 15,
  CSP_ZERO: 0,
  HSTS_MAX_AGE_1_YEAR: 31536000,
  HSTS_FULL: 25,
  HSTS_PARTIAL: 20,
  HSTS_ZERO: 0,
  XFO_FULL: 15,
  XFO_PARTIAL: 7,
  XFO_ZERO: 0,
  XCTO_FULL: 10,
  XCTO_ZERO: 0,
  RP_FULL: 10,
  RP_PARTIAL: 5,
  RP_ZERO: 0,
  PP_FULL: 10,
  PP_PARTIAL: 5,
  PP_ZERO: 0,
} as const;

export const HSTS_CONSTANTS: Readonly<{
  MAX_AGE_1_YEAR: number;
  PARTIAL_SCORE: number;
}> = {
  MAX_AGE_1_YEAR: 31536000,
  PARTIAL_SCORE: 20,
} as const;

export const XFO_CONSTANTS: Readonly<{
  PARTIAL_SCORE: number;
}> = {
  PARTIAL_SCORE: 7,
} as const;

export const RP_CONSTANTS: Readonly<{
  PARTIAL_SCORE: number;
}> = {
  PARTIAL_SCORE: 5,
} as const;

export const PP_CONSTANTS: Readonly<{
  PARTIAL_SCORE: number;
  FULL_MIN_FEATURES: number;
}> = {
  PARTIAL_SCORE: 5,
  FULL_MIN_FEATURES: 3,
} as const;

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

export interface HeaderEvaluation {
  status: 'full' | 'partial' | 'zero';
  score: number;
  maxScore: number;
  explanation: string;
  fix: string;
}

export interface HeaderResult {
  name: string;
  present: boolean;
  value: string;
  status: 'full' | 'partial' | 'zero';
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
