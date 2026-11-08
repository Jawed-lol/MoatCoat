import { Response } from 'express';
import { AuthRequest } from '../auth/auth.middleware.js';
import { getScanHistory, getScanById, getScanHistoryByUrl } from './history.service.js';

export async function historyListController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || '20', 10)));
    const result = await getScanHistory(req.user?.userId ?? '', page, limit);
    res.json(result);
  } catch {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
}

export async function historyDetailController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const scanId = Array.isArray(id) ? id[0] : id;
    if (!scanId) {
      res.status(400).json({ error: 'Scan ID required' });
      return;
    }

    const scan = await getScanById(req.user?.userId ?? '', scanId);
    if (!scan) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }

    res.json(scan);
  } catch {
    res.status(500).json({ error: 'Failed to fetch scan' });
  }
}

export async function historyChartController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { url } = req.params;
    const decodedUrl = Array.isArray(url) ? url[0] : url;
    if (!decodedUrl) {
      res.status(400).json({ error: 'URL required' });
      return;
    }

    const chartData = await getScanHistoryByUrl(
      req.user?.userId ?? '',
      decodeURIComponent(decodedUrl)
    );
    res.json(chartData);
  } catch {
    res.status(500).json({ error: 'Failed to fetch chart data' });
  }
}
