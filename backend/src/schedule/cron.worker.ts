import { connectDB, getDB } from '../db/mongo.js';
import { getDueSchedules, updateScheduleAfterRun, calculateNextRun } from './schedule.service.js';
import { scanUrl } from '../scan/scan.service.js';
import { saveScan } from '../history/history.service.js';
import { logger } from '../utils/logger.js';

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
    // shortcut: no DB means no schedulable scans; log it and keep serving
    // the rest of the API instead of taking the whole process down.
    logger.warn('Cron worker idle: no MongoDB', { error: (err as Error).message });
    return;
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
        const claimed = await getDB()
          .collection('scheduled_scans')
          .findOneAndUpdate(
            { _id: schedule._id, nextRunAt: { $lte: new Date() }, isActive: true },
            { $set: { nextRunAt: calculateNextRun(new Date(), schedule.frequency) } },
            { returnDocument: 'after' }
          );

        if (!claimed) {
          logger.info(`Schedule ${schedule._id} already claimed by another worker`);
          continue;
        }

        if (!schedule._id) continue;

        try {
          logger.info(`Running scheduled scan for ${schedule.url} (schedule: ${schedule._id})`);

          const result = await scanUrl(schedule.url);

          await saveScan(schedule.userId.toString(), {
            url: result.url,
            grade: result.grade,
            score: result.score,
            maxScore: result.maxScore,
            headers: result.headers,
            gradeMessage: result.gradeMessage,
            scheduledScanId: schedule._id,
          });

          await updateScheduleAfterRun(schedule._id);

          logger.info(
            `Completed scheduled scan for ${schedule.url} (grade: ${result.grade}, score: ${result.score})`
          );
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

runCron().catch((err) => {
  logger.error('Failed to start cron worker', { error: err });
  process.exit(1);
});
