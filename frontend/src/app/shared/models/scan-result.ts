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

export interface ScanResult {
  _id?: string;
  url: string;
  /** Live scans only: the HTTP status of the graded response. */
  statusCode?: number;
  scannedAt: string;
  grade: string;
  score: number;
  maxScore: number;
  headers: HeaderResult[];
  gradeMessage: string;
  isPublic?: boolean;
  shareToken?: string;
  isShared?: boolean;
}

export interface ScanRequest {
  url: string;
}

export interface UserResponse {
  id: string;
  email: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
}

export interface CompareResult {
  scan1: {
    id: string;
    url: string;
    grade: string;
    score: number;
    scannedAt: string;
  };
  scan2: {
    id: string;
    url: string;
    grade: string;
    score: number;
    scannedAt: string;
  };
  diff: {
    gradeDelta: string;
    scoreDelta: number;
    headers: HeaderDiff[];
  };
}

export interface HeaderDiff {
  name: string;
  scan1: { status: string; score: number };
  scan2: { status: string; score: number };
  delta: number;
}

export interface ShareResponse {
  shareToken: string;
  shareUrl: string;
}

export interface ScheduledScan {
  _id: string;
  userId: string;
  url: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  nextRunAt: string;
  lastRunAt?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleRequest {
  url: string;
  frequency: 'daily' | 'weekly' | 'monthly';
}

export interface PaginatedSchedules {
  schedules: ScheduledScan[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
