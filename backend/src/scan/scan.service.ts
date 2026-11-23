import { fetchHeaders } from './fetch.service.js';
import { scoreHeaders, gradeFromScore, getGradeMessage } from './scoring/scoring.js';

export interface ScanResult {
  url: string;
  /** HTTP status of the graded response; non-2xx means an error page was graded. */
  statusCode: number;
  scannedAt: string;
  grade: string;
  score: number;
  maxScore: number;
  headers: Array<{
    name: string;
    present: boolean;
    value: string;
    status: 'full' | 'partial' | 'zero';
    score: number;
    maxScore: number;
    explanation: string;
    fix: string;
  }>;
  gradeMessage: string;
}

export async function scanUrl(inputUrl: string): Promise<ScanResult> {
  const fetchResult = await fetchHeaders(inputUrl);
  const headerMap = fetchResult.headers;

  const scoringResult = scoreHeaders(headerMap, {
    isHttps: new URL(fetchResult.url).protocol === 'https:',
  });
  const grade = gradeFromScore(scoringResult.totalScore);

  return {
    url: fetchResult.url,
    statusCode: fetchResult.statusCode,
    scannedAt: new Date().toISOString(),
    grade,
    score: scoringResult.totalScore,
    maxScore: scoringResult.maxScore,
    headers: scoringResult.headers,
    gradeMessage: getGradeMessage(grade),
  };
}
