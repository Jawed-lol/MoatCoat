import { connectDB } from '../db/mongo.js';
import { getDueSchedules, updateScheduleAfterRun } from './schedule.service.js';
import { scanUrl } from '../scan/scan.service.js';
import { saveScan } from '../history/history.service.js';
import { logger } from '../utils/logger.js';

const CRON_INTERVAL_MS = 60_000; // Check every minute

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
    try {
      const dueSchedules = await getDueSchedules();

      if (dueSchedules.length === 0) {
        return;
      }

      logger.info(`Found ${dueSchedules.length} due schedule(s)`);

      for (const schedule of dueSchedules) {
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

          if (!schedule._id) return;
          await updateScheduleAfterRun(schedule._id);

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

runCron().catch((err) => {
  logger.error('Failed to start cron worker', { error: err });
  process.exit(1);
});
