import { fetchHeaders, FetchError } from './fetch.service.js';
import { scoreHeaders, gradeFromScore, getCatMessage } from './scoring/scoring.js';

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
  catMessage: string;
}

// Helper: case-insensitive header lookup
function getHeader(headers: Record<string, string>, name: string): string {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
  );
  return lower[name.toLowerCase()] || '';
}

export async function scanUrl(inputUrl: string): Promise<ScanResult> {
  let fetchResult;
  try {
    fetchResult = await fetchHeaders(inputUrl);
  } catch (e) {
    if (e instanceof FetchError) {
      throw new Error(e.message);
    }
    throw new Error('Failed to fetch headers');
  }

  const headerMap = fetchResult.headers;

  const scoringResult = scoreHeaders(headerMap);
  const grade = gradeFromScore(scoringResult.totalScore);

  const headers = [
    {
      name: 'Content-Security-Policy',
      present: !!getHeader(headerMap, 'Content-Security-Policy'),
      value: getHeader(headerMap, 'Content-Security-Policy'),
      status: scoringResult.breakdown['Content-Security-Policy'].status,
      score: scoringResult.breakdown['Content-Security-Policy'].score,
      maxScore: scoringResult.breakdown['Content-Security-Policy'].maxScore,
      explanation: scoringResult.breakdown['Content-Security-Policy'].explanation,
      fix: scoringResult.breakdown['Content-Security-Policy'].fix,
    },
    {
      name: 'Strict-Transport-Security',
      present: !!getHeader(headerMap, 'Strict-Transport-Security'),
      value: getHeader(headerMap, 'Strict-Transport-Security'),
      status: scoringResult.breakdown['Strict-Transport-Security'].status,
      score: scoringResult.breakdown['Strict-Transport-Security'].score,
      maxScore: scoringResult.breakdown['Strict-Transport-Security'].maxScore,
      explanation: scoringResult.breakdown['Strict-Transport-Security'].explanation,
      fix: scoringResult.breakdown['Strict-Transport-Security'].fix,
    },
    {
      name: 'X-Frame-Options',
      present: !!getHeader(headerMap, 'X-Frame-Options'),
      value: getHeader(headerMap, 'X-Frame-Options'),
      status: scoringResult.breakdown['X-Frame-Options'].status,
      score: scoringResult.breakdown['X-Frame-Options'].score,
      maxScore: scoringResult.breakdown['X-Frame-Options'].maxScore,
      explanation: scoringResult.breakdown['X-Frame-Options'].explanation,
      fix: scoringResult.breakdown['X-Frame-Options'].fix,
    },
    {
      name: 'X-Content-Type-Options',
      present: !!getHeader(headerMap, 'X-Content-Type-Options'),
      value: getHeader(headerMap, 'X-Content-Type-Options'),
      status: scoringResult.breakdown['X-Content-Type-Options'].status,
      score: scoringResult.breakdown['X-Content-Type-Options'].score,
      maxScore: scoringResult.breakdown['X-Content-Type-Options'].maxScore,
      explanation: scoringResult.breakdown['X-Content-Type-Options'].explanation,
      fix: scoringResult.breakdown['X-Content-Type-Options'].fix,
    },
    {
      name: 'Referrer-Policy',
      present: !!getHeader(headerMap, 'Referrer-Policy'),
      value: getHeader(headerMap, 'Referrer-Policy'),
      status: scoringResult.breakdown['Referrer-Policy'].status,
      score: scoringResult.breakdown['Referrer-Policy'].score,
      maxScore: scoringResult.breakdown['Referrer-Policy'].maxScore,
      explanation: scoringResult.breakdown['Referrer-Policy'].explanation,
      fix: scoringResult.breakdown['Referrer-Policy'].fix,
    },
    {
      name: 'Permissions-Policy',
      present: !!getHeader(headerMap, 'Permissions-Policy'),
      value: getHeader(headerMap, 'Permissions-Policy'),
      status: scoringResult.breakdown['Permissions-Policy'].status,
      score: scoringResult.breakdown['Permissions-Policy'].score,
      maxScore: scoringResult.breakdown['Permissions-Policy'].maxScore,
      explanation: scoringResult.breakdown['Permissions-Policy'].explanation,
      fix: scoringResult.breakdown['Permissions-Policy'].fix,
    },
  ];

  return {
    url: fetchResult.url,
    scannedAt: new Date().toISOString(),
    grade,
    score: scoringResult.totalScore,
    maxScore: scoringResult.maxScore,
    headers,
    catMessage: getCatMessage(grade),
  };
}
