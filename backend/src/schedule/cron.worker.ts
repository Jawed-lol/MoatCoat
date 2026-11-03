import { connectDB } from '../db/mongo.js';
import { getDueSchedules, updateScheduleAfterRun } from './schedule.service.js';
import { scanUrl } from '../scan/scan.service.js';
import { saveScan } from '../history/history.service.js';

const CRON_INTERVAL_MS = 60_000; // Check every minute

async function runCron(): Promise<void> {
  console.log(`[${new Date().toISOString()}] Cron worker started`);

  try {
    await connectDB();
    console.log(`[${new Date().toISOString()}] Connected to MongoDB`);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  }

  setInterval(async () => {
    try {
      const dueSchedules = await getDueSchedules();

      if (dueSchedules.length === 0) {
        return;
      }

      console.log(`[${new Date().toISOString()}] Found ${dueSchedules.length} due schedule(s)`);

      for (const schedule of dueSchedules) {
        try {
          console.log(
            `[${new Date().toISOString()}] Running scheduled scan for ${schedule.url} (schedule: ${schedule._id})`
          );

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

          console.log(
            `[${new Date().toISOString()}] Completed scheduled scan for ${schedule.url} (grade: ${result.grade}, score: ${result.score})`
          );
        } catch (err) {
          console.error(
            `[${new Date().toISOString()}] Error running scheduled scan ${schedule._id}:`,
            err
          );
        }
      }
    } catch (err) {
      console.error(`[${new Date().toISOString()}] Error in cron worker:`, err);
    }
  }, CRON_INTERVAL_MS);

  console.log(
    `[${new Date().toISOString()}] Cron worker running (interval: ${CRON_INTERVAL_MS}ms)`
  );
}

runCron().catch((err) => {
  console.error('Failed to start cron worker:', err);
  process.exit(1);
});
