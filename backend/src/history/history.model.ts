import { ObjectId } from 'mongodb';
import { HeaderResult } from '../scan/scoring/constants.js';

// One definition of a graded header: the scoring single-source (see AGENTS.md).
// History persists and serves exactly what the scanner produced.
export type { HeaderResult };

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
