import { Response } from 'express';
import { AuthRequest } from '../auth/auth.middleware.js';
import { scanUrl, ScanResult } from './scan.service.js';
import { saveScan } from '../history/history.service.js';

const isProduction = process.env.NODE_ENV === 'production';

function getErrorMessage(message: string): string {
  if (isProduction) {
    if (message.includes('Blocked')) return 'Invalid URL';
    if (message.includes('timeout') || message.includes('Timeout')) return 'Request timed out';
    if (message.includes('fetch') || message.includes('DNS') || message.includes('network'))
      return 'Failed to reach target';
    return 'Internal server error';
  }
  return message;
}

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
          catMessage: result.catMessage,
        });
        historyId = history._id!.toString();
      } catch (e) {
        console.error('Failed to save scan to history:', e);
      }
    }

    res.status(200).json({ ...result, _id: historyId });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Internal server error';

    if (message.includes('Blocked')) {
      res.status(400).json({ error: getErrorMessage(message) });
      return;
    }
    if (message.includes('timeout') || message.includes('Timeout')) {
      res.status(502).json({ error: getErrorMessage(message) });
      return;
    }
    if (message.includes('fetch') || message.includes('DNS') || message.includes('network')) {
      res.status(502).json({ error: getErrorMessage(message) });
      return;
    }

    console.error('Scan error:', e);
    res.status(500).json({ error: getErrorMessage(message) });
  }
}
