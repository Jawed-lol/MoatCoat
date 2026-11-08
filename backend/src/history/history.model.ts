import { ObjectId } from 'mongodb';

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

export interface ScanHistory {
  _id?: ObjectId;
  userId: ObjectId;
  url: string;
  scannedAt: Date;
  grade: string;
  score: number;
  maxScore: number;
  headers: HeaderResult[];
  gradeMessage: string;
  isPublic: boolean;
  shareToken?: string;
  scheduledScanId?: ObjectId;
}

export interface PaginatedScans {
  scans: ScanHistory[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ChartDataPoint {
  date: string;
  score: number;
  grade: string;
}
