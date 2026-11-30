import { ObjectId } from 'mongodb';
import {
  getScanById,
  generateShareToken,
  revokeShareToken,
  getScanByShareToken,
} from '../history/history.service.js';
import { AuthRequest } from '../auth/auth.middleware.js';
import { Response } from 'express';
import { ScanHistory } from '../history/history.model.js';

function getQueryParam(
  query: Record<string, string | string[] | undefined>,
  key: string
): string | undefined {
  const value = query[key];
  if (Array.isArray(value)) {
    return value[0];
  }
  if (typeof value === 'string') {
    return value;
  }
  return undefined;
}

export async function compareController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const scanId1 = getQueryParam(
      req.query as Record<string, string | string[] | undefined>,
      'scanId1'
    );
    const scanId2 = getQueryParam(
      req.query as Record<string, string | string[] | undefined>,
      'scanId2'
    );

    if (!scanId1 || !scanId2) {
      res.status(400).json({ error: 'Both scanId1 and scanId2 required' });
      return;
    }

    // Only your own scans: a shared scan is reachable by its token, never by its guessable ID.
    const userId = req.user?.userId ?? '';
    const [scan1, scan2] =
      ObjectId.isValid(scanId1) && ObjectId.isValid(scanId2)
        ? await Promise.all([getScanById(userId, scanId1), getScanById(userId, scanId2)])
        : [null, null];

    if (!scan1 || !scan2) {
      res.status(404).json({ error: 'One or both scans not found' });
      return;
    }

    const diff = computeDiff(scan1, scan2);

    res.json({
      scan1: {
        id: scan1._id?.toString() ?? '',
        url: scan1.url,
        grade: scan1.grade,
        score: scan1.score,
        scannedAt: scan1.scannedAt,
      },
      scan2: {
        id: scan2._id?.toString() ?? '',
        url: scan2.url,
        grade: scan2.grade,
        score: scan2.score,
        scannedAt: scan2.scannedAt,
      },
      diff,
    });
  } catch {
    res.status(500).json({ error: 'Failed to compare scans' });
  }
}

function computeDiff(scan1: ScanHistory, scan2: ScanHistory) {
  const gradeOrder = ['F', 'D-', 'D', 'D+', 'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];
  const grade1Idx = gradeOrder.indexOf(scan1.grade);
  const grade2Idx = gradeOrder.indexOf(scan2.grade);
  const gradeDelta = grade2Idx - grade1Idx;

  const allNames = new Set([
    ...scan1.headers.map((h) => h.name),
    ...scan2.headers.map((h) => h.name),
  ]);

  const headersDiff = Array.from(allNames).map((name) => {
    const h1 = scan1.headers.find((h) => h.name === name);
    const h2 = scan2.headers.find((h) => h.name === name);
    return {
      name,
      scan1: { status: h1?.status || 'zero', score: h1?.score || 0 },
      scan2: { status: h2?.status || 'zero', score: h2?.score || 0 },
      delta: (h2?.score || 0) - (h1?.score || 0),
    };
  });

  return {
    gradeDelta: gradeDelta > 0 ? `+${gradeDelta}` : gradeDelta.toString(),
    scoreDelta: scan2.score - scan1.score,
    headers: headersDiff,
  };
}

export async function shareController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const scanId = Array.isArray(id) ? id[0] : id;
    if (!scanId) {
      res.status(400).json({ error: 'Scan ID required' });
      return;
    }

    const token = await generateShareToken(scanId, req.user?.userId ?? '');
    const shareUrl = `${req.protocol}://${req.get('host')}/share/${token}`;

    res.json({ shareToken: token, shareUrl });
  } catch (e) {
    if (e instanceof Error && e.message === 'Scan not found') {
      res.status(404).json({ error: e.message });
      return;
    }
    res.status(500).json({ error: 'Failed to generate share link' });
  }
}

export async function revokeShareController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const scanId = Array.isArray(id) ? id[0] : id;
    if (!scanId) {
      res.status(400).json({ error: 'Scan ID required' });
      return;
    }

    const revoked = await revokeShareToken(scanId, req.user?.userId ?? '');
    if (!revoked) {
      res.status(404).json({ error: 'Scan not found' });
      return;
    }
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to revoke share link' });
  }
}

export async function publicShareController(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { token } = req.params;
    const shareToken = Array.isArray(token) ? token[0] : token;
    if (!shareToken) {
      res.status(400).json({ error: 'Share token required' });
      return;
    }

    const scan = await getScanByShareToken(shareToken);
    if (!scan) {
      res.status(404).json({ error: 'Shared scan not found or link expired' });
      return;
    }

    res.json({
      url: scan.url,
      scannedAt: scan.scannedAt,
      grade: scan.grade,
      score: scan.score,
      maxScore: scan.maxScore,
      headers: scan.headers,
      gradeMessage: scan.gradeMessage,
      isShared: true,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load shared scan' });
  }
}
