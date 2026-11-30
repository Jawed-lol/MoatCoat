import express from 'express';
import { ObjectId } from 'mongodb';
import helmet from 'helmet';
import cors from 'cors';
import { connectDB, closeDB, isDBHealthy } from './db/mongo.js';
import { rateLimit } from './middleware/rateLimit.js';
import { validateScanRequest } from './middleware/validation.js';
import { scanController } from './scan/scan.controller.js';
import { registerController, loginController, meController } from './auth/auth.controller.js';
import { authMiddleware, optionalAuthMiddleware } from './auth/auth.middleware.js';
import {
  historyListController,
  historyDetailController,
  historyChartController,
} from './history/history.controller.js';
import {
  compareController,
  shareController,
  revokeShareController,
  publicShareController,
} from './compare/compare.controller.js';
import {
  createScheduleController,
  listSchedulesController,
  getScheduleController,
  updateScheduleController,
  deleteScheduleController,
} from './schedule/schedule.controller.js';
import { setupSwagger } from './swagger.js';
import { mountSpa } from './spa.js';
import { logger } from './utils/logger.js';

import { startCronWorker } from './schedule/cron.worker.js';

const app = express();

const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || ['http://localhost:4200', 'http://localhost:4201'],
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Serve the built Angular SPA from the same origin when WEB_ROOT is set (the
// container). The frontend calls `/api/...` relatively, so one process can
// host both. Unset leaves the API-only dev behaviour untouched. Mounted before
// the rate limit so a page's JS chunks and fonts don't spend the scan budget;
// its fallback route never matches /api, /health or /api-docs.
const webRoot = process.env.WEB_ROOT;
if (webRoot) {
  mountSpa(app, webRoot);
}

app.use(express.json({ limit: '1mb' }));
app.use(rateLimit);

// Every `:id` route takes a Mongo ObjectId: a malformed one is a missing record, not a crash.
app.param('id', (_req, res, next, id: string) => {
  if (ObjectId.isValid(id)) next();
  else res.status(404).json({ error: 'Not found' });
});

// Health check
app.get('/health', async (_req, res) => {
  const dbHealthy = isDBHealthy();
  res.status(dbHealthy ? 200 : 503).json({
    status: dbHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    database: dbHealthy ? 'connected' : 'disconnected',
  });
});

// Scan route (optional auth - saves to history if authenticated)
app.post('/api/scan', optionalAuthMiddleware, validateScanRequest, scanController);

// Auth routes (rate limit is applied globally via `app.use(rateLimit)` above;
// applying it again here double-counts and rejects legitimate requests).
app.post('/api/auth/register', registerController);
app.post('/api/auth/login', loginController);
app.get('/api/auth/me', authMiddleware, meController);

// History routes (require auth)
app.get('/api/history', authMiddleware, historyListController);
app.get('/api/history/:id', authMiddleware, historyDetailController);
app.get('/api/history/chart/:url', authMiddleware, historyChartController);

// Compare & Share routes
app.get('/api/compare', authMiddleware, compareController);
app.post('/api/scans/:id/share', authMiddleware, shareController);
app.delete('/api/scans/:id/share', authMiddleware, revokeShareController);
app.get('/api/share/:token', publicShareController);

// Schedule routes (require auth)
app.post('/api/schedules', authMiddleware, createScheduleController);
app.get('/api/schedules', authMiddleware, listSchedulesController);
app.get('/api/schedules/:id', authMiddleware, getScheduleController);
app.patch('/api/schedules/:id', authMiddleware, updateScheduleController);
app.delete('/api/schedules/:id', authMiddleware, deleteScheduleController);

// Express error-handling middleware (must be after all routes, before SPA)
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ): void => {
    // body-parser errors (bad JSON 400, too large 413) carry their own client status.
    const status = (err as { status?: number }).status;
    if (status && status >= 400 && status < 500) {
      res.status(status).json({ error: (err as Error).message });
      return;
    }
    logger.error('Unhandled error', { error: err });
    res.status(500).json({ error: 'Internal server error' });
  }
);

// Setup Swagger UI
setupSwagger(app);

// Connect to DB and start server
// The listener starts immediately and never waits on Mongo: with a late or
// missing DB, /health answers 503 until db/mongo.ts's background reconnect
// lands (compose start order, a db restart, a slow first boot).
void connectDB()
  .then(() => true)
  .catch(() => false)
  .then((ok) => {
    if (!ok) {
      logger.warn(
        'Starting without MongoDB: DB-backed routes (auth, history, schedules) will fail until it connects'
      );
    }
  });
const server = app.listen(PORT, () => {
  logger.info(`Moat Coat backend running on http://localhost:${PORT}`);
  logger.info(`Swagger UI available at http://localhost:${PORT}/api-docs`);
});

const cronWorker = process.env.NODE_ENV === 'test' ? null : startCronWorker();
let shuttingDown = false;

function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info(`${signal} received, shutting down gracefully`);
  cronWorker?.stop();

  const forceExit = setTimeout(() => process.exit(1), 10_000);
  forceExit.unref();

  server.close(() => {
    void closeDB()
      .catch((error) => {
        logger.error('Failed to close MongoDB connection', { error });
      })
      .finally(() => {
        clearTimeout(forceExit);
        process.exit(0);
      });
  });
}

process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

export { app };
