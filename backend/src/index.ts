import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { connectDB, isDBHealthy } from './db/mongo.js';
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
import { logger } from './utils/logger.js';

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
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit);

// Health check
app.get('/health', async (_req, res) => {
  const dbHealthy = isDBHealthy();
  res.status(dbHealthy ? 200 : 503).json({ 
    status: dbHealthy ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    database: dbHealthy ? 'connected' : 'disconnected'
  });
});

// Scan route (optional auth - saves to history if authenticated)
app.post('/api/scan', optionalAuthMiddleware, validateScanRequest, scanController);

// Auth routes
app.post('/api/auth/register', rateLimit, registerController);
app.post('/api/auth/login', rateLimit, loginController);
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

// Setup Swagger UI
setupSwagger(app);

// Connect to DB and start server
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      logger.info(`Moat Cat backend running on http://localhost:${PORT}`);
      logger.info(`Swagger UI available at http://localhost:${PORT}/api-docs`);
    });
  })
  .catch((err) => {
    logger.error('Failed to connect to MongoDB', { error: err });
    process.exit(1);
  });

export { app };
