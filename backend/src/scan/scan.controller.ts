import { Response } from 'express';
import { AuthRequest } from '../auth/auth.middleware.js';
import { scanUrl, ScanResult } from './scan.service.js';
import { saveScan } from '../history/history.service.js';
import { FetchError } from './fetch.service.js';
import { logger } from '../utils/logger.js';

const isProduction = process.env.NODE_ENV === 'production';

const FETCH_ERRORS: Record<FetchError['code'], { status: number; publicMessage: string }> = {
  BLOCKED: { status: 400, publicMessage: 'Invalid URL' },
  INVALID_URL: { status: 400, publicMessage: 'Invalid URL' },
  TIMEOUT: { status: 502, publicMessage: 'Request timed out' },
  NETWORK_ERROR: { status: 502, publicMessage: 'Failed to reach target' },
  DNS_ERROR: { status: 502, publicMessage: 'Failed to reach target' },
  REDIRECT_LIMIT: { status: 502, publicMessage: 'Too many redirects' },
};

export async function scanController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { url } = req.body;
    const result: ScanResult = await scanUrl(url);

    let historyId: string | undefined;
    if (req.user) {
      try {
        const history = await saveScan(req.user.userId, {
          url: result.url,
          grade: result.grade,
          score: result.score,
          maxScore: result.maxScore,
          headers: result.headers,
          gradeMessage: result.gradeMessage,
        });
        historyId = history._id?.toString() ?? '';
      } catch (e) {
        logger.error('Failed to save scan to history', { error: e });
      }
    }

    res.status(200).json({ ...result, _id: historyId });
  } catch (e) {
    if (e instanceof FetchError) {
      const { status, publicMessage } = FETCH_ERRORS[e.code];
      res.status(status).json({ error: isProduction ? publicMessage : e.message });
      return;
    }
    logger.error('Scan error', { error: e });
    res.status(500).json({ error: 'Internal server error' });
  }
}
