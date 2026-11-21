import { ObjectId } from 'mongodb';

export type ScheduleFrequency = 'daily' | 'weekly' | 'monthly';

export interface ScheduledScan {
  _id?: ObjectId;
  userId: ObjectId;
  url: string;
  frequency: ScheduleFrequency;
  nextRunAt: Date;
  lastRunAt?: Date;
  isActive: boolean;
  failureCount?: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginatedSchedules {
  schedules: ScheduledScan[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ScheduleRequest {
  url: string;
  frequency: ScheduleFrequency;
}

export interface ScheduleUpdate {
  frequency?: ScheduleFrequency;
  isActive?: boolean;
}
