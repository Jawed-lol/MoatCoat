import { getDB } from '../db/mongo.js';
import { getDueSchedules, updateScheduleAfterRun, calculateNextRun } from './schedule.service.js';
import { scanUrl } from '../scan/scan.service.js';
import { saveScan } from '../history/history.service.js';
import { logger } from '../utils/logger.js';

const CRON_INTERVAL_MS = 60_000;

/** Auto-deactivate a schedule after this many consecutive scan failures. */
const MAX_CONSECUTIVE_FAILURES = 5;

export interface CronWorker {
  stop(): void;
}

export function startCronWorker(intervalMs = CRON_INTERVAL_MS): CronWorker {
  let running = false;
  let stopped = false;

  const run = async (): Promise<void> => {
    if (running || stopped) return;
    running = true;

    try {
      const dueSchedules = await getDueSchedules();
      if (dueSchedules.length === 0) return;

      logger.info(`Found ${dueSchedules.length} due schedule(s)`);

      for (const schedule of dueSchedules) {
        if (stopped) break;
        if (!schedule._id) continue;

        // Atomically advance the schedule before scanning so another worker
        // cannot claim the same run while this one is still in progress.
        // Step from the slot that was due, not from now, so runs don't creep later each
        // tick; after downtime, restart from now instead of replaying every missed slot.
        const now = new Date();
        let nextRunAt = calculateNextRun(schedule.nextRunAt, schedule.frequency);
        if (nextRunAt <= now) nextRunAt = calculateNextRun(now, schedule.frequency);

        const claimed = await getDB()
          .collection('scheduled_scans')
          .findOneAndUpdate(
            { _id: schedule._id, nextRunAt: { $lte: now }, isActive: true },
            { $set: { nextRunAt } },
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
            gradeMessage: result.gradeMessage,
            scheduledScanId: schedule._id,
          });

          await updateScheduleAfterRun(schedule._id);

          logger.info(
            `Completed scheduled scan for ${schedule.url} (grade: ${result.grade}, score: ${result.score})`
          );
        } catch (err) {
          logger.error(`Error running scheduled scan ${schedule._id}`, { error: err });

          // Track consecutive failures; auto-deactivate after MAX_CONSECUTIVE_FAILURES
          // so a broken schedule doesn't fail silently forever.
          const existing = schedule.failureCount ?? 0;
          const nextFailure = existing + 1;
          const update: { $set: { failureCount: number; updatedAt: Date; isActive?: boolean } } = {
            $set: { failureCount: nextFailure, updatedAt: new Date() },
          };
          if (nextFailure >= MAX_CONSECUTIVE_FAILURES) {
            update.$set.isActive = false;
          }
          await getDB().collection('scheduled_scans').updateOne({ _id: schedule._id }, update);
          if (nextFailure >= MAX_CONSECUTIVE_FAILURES) {
            logger.warn(
              `Schedule ${schedule._id} deactivated after ${nextFailure} consecutive failures`
            );
          }
        }
      }
    } catch (err) {
      // Mongo may still be starting. Keep the interval alive and retry later.
      logger.error('Error in cron worker', { error: err });
    } finally {
      running = false;
    }
  };

  const timer = setInterval(() => void run(), intervalMs);
  void run();
  logger.info(`Cron worker running (interval: ${intervalMs}ms)`);

  return {
    stop() {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      logger.info('Cron worker stopped');
    },
  };
}
