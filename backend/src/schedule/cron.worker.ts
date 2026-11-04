import { connectDB } from '../db/mongo.js';
import { getDueSchedules, updateScheduleAfterRun } from './schedule.service.js';
import { scanUrl } from '../scan/scan.service.js';
import { saveScan } from '../history/history.service.js';
import { logger } from '../utils/logger.js';
import { getDB } from '../db/mongo.js';

const CRON_INTERVAL_MS = 60_000; // Check every minute

let shuttingDown = false;

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  shuttingDown = true;
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  shuttingDown = true;
});

process.on('beforeExit', async () => {
  logger.info('Process exiting, closing DB connection');
  const { closeDB } = await import('../db/mongo.js');
  await closeDB();
});

async function runCron(): Promise<void> {
  logger.info('Cron worker started');

  try {
    await connectDB();
    logger.info('Connected to MongoDB');
  } catch (err) {
    logger.error('Failed to connect to MongoDB', { error: err });
    process.exit(1);
  }

  setInterval(async () => {
    if (shuttingDown) {
      logger.info('Shutting down, stopping cron interval');
      return;
    }

    try {
      const dueSchedules = await getDueSchedules();

      if (dueSchedules.length === 0) {
        return;
      }

      logger.info(`Found ${dueSchedules.length} due schedule(s)`);

      for (const schedule of dueSchedules) {
        if (shuttingDown) break;

        // Atomically claim the schedule to prevent duplicate runs
        const claimed = await getDB().collection('scheduled_scans').findOneAndUpdate(
          { _id: schedule._id, nextRunAt: { $lte: new Date() }, isActive: true },
          { $set: { nextRunAt: calculateNextRun(new Date(), schedule.frequency) } },
          { returnDocument: 'after' }
        );

        if (!claimed) {
          logger.info(`Schedule ${schedule._id} already claimed by another worker`);
          continue;
        }

        try {
          logger.info(`Running scheduled scan for ${schedule.url} (schedule: ${schedule._id})`);

          const result = await scanUrl(schedule.url);

          await saveScan(schedule.userId.toString(), {
            url: result.url,
            grade: result.grade,
            score: result.score,
            maxScore: result.maxScore,
            headers: result.headers,
            catMessage: result.catMessage,
            scheduledScanId: schedule._id,
          });

          await updateScheduleAfterRun(schedule._id!);

          logger.info(`Completed scheduled scan for ${schedule.url} (grade: ${result.grade}, score: ${result.score})`);
        } catch (err) {
          logger.error(`Error running scheduled scan ${schedule._id}`, { error: err });
        }
      }
    } catch (err) {
      logger.error('Error in cron worker', { error: err });
    }
  }, CRON_INTERVAL_MS);

  logger.info(`Cron worker running (interval: ${CRON_INTERVAL_MS}ms)`);
}

function calculateNextRun(base: Date, frequency: 'daily' | 'weekly' | 'monthly'): Date {
  const next = new Date(base);
  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    default:
      throw new Error(`Unknown schedule frequency: ${frequency}`);
  }
  next.setHours(base.getHours(), base.getMinutes(), base.getSeconds(), 0);
  return next;
}

runCron().catch((err) => {
  logger.error('Failed to start cron worker', { error: err });
  process.exit(1);
});
