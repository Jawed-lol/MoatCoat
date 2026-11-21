import { fetchHeaders, FetchError } from './fetch.service.js';
import { scoreHeaders, gradeFromScore, getGradeMessage } from './scoring/scoring.js';

export interface ScanResult {
  url: string;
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
  let fetchResult;
  try {
    fetchResult = await fetchHeaders(inputUrl);
  } catch (e) {
    if (e instanceof FetchError) {
      throw e;
    }
    throw new Error('Failed to fetch headers', { cause: e });
  }

  const headerMap = fetchResult.headers;

  const scoringResult = scoreHeaders(headerMap, {
    isHttps: new URL(fetchResult.url).protocol === 'https:',
  });
  const grade = gradeFromScore(scoringResult.totalScore);

  return {
    url: fetchResult.url,
    scannedAt: new Date().toISOString(),
    grade,
    score: scoringResult.totalScore,
    maxScore: scoringResult.maxScore,
    headers: scoringResult.headers,
    gradeMessage: getGradeMessage(grade),
  };
}
