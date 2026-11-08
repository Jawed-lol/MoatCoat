import { Response } from 'express';
import { AuthRequest } from '../auth/auth.middleware.js';
import { scanUrl, ScanResult } from './scan.service.js';
import { saveScan } from '../history/history.service.js';
import { FetchError } from './fetch.service.js';
import { logger } from '../utils/logger.js';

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
          gradeMessage: result.gradeMessage,
        });
        historyId = history._id?.toString() ?? '';
      } catch (e) {
        logger.error('Failed to save scan to history', { error: e });
      }
    }

    res.status(200).json({ ...result, _id: historyId });
  } catch (e) {
    let status = 500;
    let message = e instanceof Error ? e.message : 'Internal server error';

    if (e instanceof FetchError) {
      switch (e.code) {
        case 'BLOCKED':
        case 'INVALID_URL':
          status = 400;
          break;
        case 'TIMEOUT':
        case 'NETWORK_ERROR':
        case 'DNS_ERROR':
          status = 502;
          break;
        case 'REDIRECT_LIMIT':
          status = 502;
          break;
        default:
          status = 500;
      }
      message = getErrorMessage(message);
    } else if (message.includes('Blocked')) {
      status = 400;
      message = getErrorMessage(message);
    } else if (message.includes('timeout') || message.includes('Timeout')) {
      status = 502;
      message = getErrorMessage(message);
    } else if (
      message.includes('fetch') ||
      message.includes('DNS') ||
      message.includes('network')
    ) {
      status = 502;
      message = getErrorMessage(message);
    } else {
      logger.error('Scan error', { error: e });
      message = getErrorMessage(message);
    }

    res.status(status).json({ error: message });
  }
}
