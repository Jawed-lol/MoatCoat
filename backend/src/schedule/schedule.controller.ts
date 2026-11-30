import { AuthRequest } from '../auth/auth.middleware.js';
import { Response } from 'express';
import { httpUrlSchema } from '../middleware/validation.js';
import {
  createSchedule,
  getSchedules,
  getScheduleById,
  updateSchedule,
  deleteSchedule,
  MAX_SCHEDULES_PER_USER,
} from './schedule.service.js';

const SCHEDULE_FREQUENCIES = ['daily', 'weekly', 'monthly'] as const;

type ScheduleFrequency = (typeof SCHEDULE_FREQUENCIES)[number];

function isScheduleFrequency(value: unknown): value is ScheduleFrequency {
  return SCHEDULE_FREQUENCIES.includes(value as ScheduleFrequency);
}

export async function createScheduleController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { url, frequency } = req.body;
    if (!url || !frequency) {
      res.status(400).json({ error: 'URL and frequency required' });
      return;
    }
    const urlResult = httpUrlSchema.safeParse(url);
    if (!urlResult.success) {
      res.status(400).json({ error: urlResult.error.issues[0].message });
      return;
    }
    if (!isScheduleFrequency(frequency)) {
      res.status(400).json({ error: 'Invalid frequency' });
      return;
    }

    const schedule = await createSchedule(req.user?.userId ?? '', {
      url: urlResult.data,
      frequency,
    });
    res.status(201).json(schedule);
  } catch (e) {
    if (e instanceof Error && e.message === 'Schedule limit reached') {
      res.status(409).json({ error: `Limit of ${MAX_SCHEDULES_PER_USER} schedules reached` });
      return;
    }
    res.status(500).json({ error: 'Failed to create schedule' });
  }
}

export async function listSchedulesController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));
    const result = await getSchedules(req.user?.userId ?? '', page, limit);
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to list schedules' });
  }
}

export async function getScheduleController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const scheduleId = Array.isArray(id) ? id[0] : id;
    if (!scheduleId) {
      res.status(400).json({ error: 'Schedule ID required' });
      return;
    }
    const schedule = await getScheduleById(req.user?.userId ?? '', scheduleId);
    if (!schedule) {
      res.status(404).json({ error: 'Schedule not found' });
      return;
    }
    res.json(schedule);
  } catch {
    res.status(500).json({ error: 'Failed to get schedule' });
  }
}

export async function updateScheduleController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const scheduleId = Array.isArray(id) ? id[0] : id;
    if (!scheduleId) {
      res.status(400).json({ error: 'Schedule ID required' });
      return;
    }
    const { frequency, isActive } = req.body;
    // calculateNextRun throws on an unknown frequency; rejecting it here keeps it a 400
    // like the create route, instead of a 500 from the catch below.
    if (frequency !== undefined && !isScheduleFrequency(frequency)) {
      res.status(400).json({ error: 'Invalid frequency' });
      return;
    }
    const schedule = await updateSchedule(req.user?.userId ?? '', scheduleId, {
      frequency,
      isActive,
    });
    if (!schedule) {
      res.status(404).json({ error: 'Schedule not found' });
      return;
    }
    res.json(schedule);
  } catch {
    res.status(500).json({ error: 'Failed to update schedule' });
  }
}

export async function deleteScheduleController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const scheduleId = Array.isArray(id) ? id[0] : id;
    if (!scheduleId) {
      res.status(400).json({ error: 'Schedule ID required' });
      return;
    }
    const deleted = await deleteSchedule(req.user?.userId ?? '', scheduleId);
    if (!deleted) {
      res.status(404).json({ error: 'Schedule not found' });
      return;
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete schedule' });
  }
}
