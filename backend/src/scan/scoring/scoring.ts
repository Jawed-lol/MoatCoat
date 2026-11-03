import { GRADE_BOUNDARIES, CAT_MESSAGES, ScoreResult } from './constants.js';
import {
  evaluateCSP,
  evaluateHSTS,
  evaluateXFrameOptions,
  evaluateXContentTypeOptions,
  evaluateReferrerPolicy,
  evaluatePermissionsPolicy,
} from './criteria.js';

export function scoreHeaders(headers: Record<string, string>): ScoreResult {
  const breakdown: ScoreResult['breakdown'] = {
    'Content-Security-Policy': evaluateCSP(headers['Content-Security-Policy'] || ''),
    'Strict-Transport-Security': evaluateHSTS(headers['Strict-Transport-Security'] || ''),
    'X-Frame-Options': evaluateXFrameOptions(headers['X-Frame-Options'] || ''),
    'X-Content-Type-Options': evaluateXContentTypeOptions(headers['X-Content-Type-Options'] || ''),
    'Referrer-Policy': evaluateReferrerPolicy(headers['Referrer-Policy'] || ''),
    'Permissions-Policy': evaluatePermissionsPolicy(headers['Permissions-Policy'] || ''),
  };

  const totalScore = Object.values(breakdown).reduce((sum, h) => sum + h.score, 0);

  return {
    totalScore,
    maxScore: 100,
    breakdown,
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

export function getCatMessage(grade: string): string {
  return CAT_MESSAGES[grade] || CAT_MESSAGES['F'];
}
