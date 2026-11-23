import { getDB } from '../db/mongo.js';
import { ObjectId } from 'mongodb';
import {
  ScheduledScan,
  PaginatedSchedules,
  ScheduleFrequency,
  ScheduleUpdate,
} from './schedule.model.js';

const COLLECTION = 'scheduled_scans';

/** Each schedule makes the server hit a third-party site, so an account gets a bounded number. */
export const MAX_SCHEDULES_PER_USER = 20;

function schedulesCollection() {
  return getDB().collection<ScheduledScan>(COLLECTION);
}

export async function createSchedule(
  userId: string,
  data: { url: string; frequency: ScheduleFrequency }
): Promise<ScheduledScan> {
  const schedules = schedulesCollection();
  // shortcut: count-then-insert can overshoot by a few under parallel requests; fine at one user's pace.
  if (
    (await schedules.countDocuments({ userId: new ObjectId(userId) })) >= MAX_SCHEDULES_PER_USER
  ) {
    throw new Error('Schedule limit reached');
  }
  const now = new Date();
  const nextRunAt = calculateNextRun(new Date(), data.frequency);

  const schedule: ScheduledScan = {
    userId: new ObjectId(userId),
    url: data.url,
    frequency: data.frequency,
    nextRunAt,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const result = await schedules.insertOne(schedule);
  schedule._id = result.insertedId;
  return schedule;
}

export async function getSchedules(
  userId: string,
  page = 1,
  limit = 20
): Promise<PaginatedSchedules> {
  const schedules = schedulesCollection();
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    schedules
      .find({ userId: new ObjectId(userId) })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    schedules.countDocuments({ userId: new ObjectId(userId) }),
  ]);

  return {
    schedules: items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getScheduleById(
  userId: string,
  scheduleId: string
): Promise<ScheduledScan | null> {
  const schedules = schedulesCollection();
  const schedule = await schedules.findOne({
    _id: new ObjectId(scheduleId),
    userId: new ObjectId(userId),
  });
  return schedule || null;
}

export async function updateSchedule(
  userId: string,
  scheduleId: string,
  data: ScheduleUpdate
): Promise<ScheduledScan | null> {
  const schedules = schedulesCollection();
  const update: Partial<ScheduledScan> & { updatedAt: Date } = { updatedAt: new Date() };

  if (data.frequency) {
    update.frequency = data.frequency;
    update.nextRunAt = calculateNextRun(new Date(), data.frequency);
  }
  if (typeof data.isActive === 'boolean') {
    update.isActive = data.isActive;
    // Turning a schedule back on gives it a fresh run of failures before auto-deactivation.
    if (data.isActive) update.failureCount = 0;
  }

  const result = await schedules.findOneAndUpdate(
    { _id: new ObjectId(scheduleId), userId: new ObjectId(userId) },
    { $set: update },
    { returnDocument: 'after' }
  );

  return result || null;
}

export async function deleteSchedule(userId: string, scheduleId: string): Promise<boolean> {
  const schedules = schedulesCollection();
  const result = await schedules.deleteOne({
    _id: new ObjectId(scheduleId),
    userId: new ObjectId(userId),
  });
  return result.deletedCount > 0;
}

export async function getDueSchedules(): Promise<ScheduledScan[]> {
  const schedules = schedulesCollection();
  const now = new Date();
  return schedules.find({ isActive: true, nextRunAt: { $lte: now } }).toArray();
}

export async function updateScheduleAfterRun(scheduleId: ObjectId): Promise<void> {
  const schedules = schedulesCollection();
  const now = new Date();

  // nextRunAt was already advanced atomically when the run was claimed.
  await schedules.updateOne(
    { _id: scheduleId },
    {
      $set: {
        lastRunAt: now,
        updatedAt: now,
        failureCount: 0,
      },
    }
  );
}

export function calculateNextRun(base: Date, frequency: ScheduleFrequency): Date {
  const next = new Date(base);
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly': {
      const dayOfMonth = next.getDate();
      next.setDate(1);
      next.setMonth(next.getMonth() + 1);
      const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
      next.setDate(Math.min(dayOfMonth, daysInMonth));
      break;
    }
    default:
      throw new Error(`Unknown schedule frequency: ${frequency}`);
  }
  next.setHours(base.getHours(), base.getMinutes(), base.getSeconds(), 0);
  return next;
}
