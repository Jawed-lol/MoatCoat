import { getScansCollection } from '../db/mongo.js';
import { ScanHistory, PaginatedScans, HeaderResult, ChartDataPoint } from './history.model.js';
import { ObjectId } from 'mongodb';
import { SCORED_HEADERS } from '../scan/scoring/constants.js';

const ALLOWED_HEADERS = new Set(SCORED_HEADERS.map((rule) => rule.name.toLowerCase()));

function scansCollection() {
  return getScansCollection();
}

function filterHeaders(headers: HeaderResult[]): HeaderResult[] {
  return headers.filter((h) => ALLOWED_HEADERS.has(h.name.toLowerCase()));
}

export async function saveScan(
  userId: string,
  scanData: {
    url: string;
    grade: string;
    score: number;
    maxScore: number;
    headers: HeaderResult[];
    gradeMessage: string;
    scheduledScanId?: ObjectId;
  }
): Promise<ScanHistory> {
  const scans = scansCollection();
  const now = new Date();

  const history: ScanHistory = {
    userId: new ObjectId(userId),
    url: scanData.url,
    scannedAt: now,
    grade: scanData.grade,
    score: scanData.score,
    maxScore: scanData.maxScore,
    headers: filterHeaders(scanData.headers),
    gradeMessage: scanData.gradeMessage,
    isPublic: false,
    scheduledScanId: scanData.scheduledScanId,
  };

  const result = await scans.insertOne(history);
  history._id = result.insertedId;
  return history;
}

export async function getScanHistory(
  userId: string,
  page = 1,
  limit = 20
): Promise<PaginatedScans> {
  const scans = scansCollection();
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    scans
      .find({ userId: new ObjectId(userId) })
      .sort({ scannedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    scans.countDocuments({ userId: new ObjectId(userId) }),
  ]);

  return {
    scans: items,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getScanById(userId: string, scanId: string): Promise<ScanHistory | null> {
  const scans = scansCollection();
  const scan = await scans.findOne({
    _id: new ObjectId(scanId),
    userId: new ObjectId(userId),
  });
  return scan || null;
}

export async function getScanHistoryByUrl(userId: string, url: string): Promise<ChartDataPoint[]> {
  const scans = scansCollection();
  const items = await scans
    .find({ userId: new ObjectId(userId), url })
    .sort({ scannedAt: 1 })
    .project({ scannedAt: 1, score: 1, grade: 1, _id: 0 })
    .toArray();

  return items.map((item) => ({
    date: item.scannedAt.toISOString(),
    score: item.score,
    grade: item.grade,
  }));
}

// getScanByIdIgnoreOwnership bypasses the ownership check. Only callers that
// perform their own access control (like compareController) may use it.
export async function getScanByIdIgnoreOwnership(scanId: string): Promise<ScanHistory | null> {
  const scans = scansCollection();
  const scan = await scans.findOne({ _id: new ObjectId(scanId) });
  return scan || null;
}

export async function getScanByShareToken(token: string): Promise<ScanHistory | null> {
  const scans = scansCollection();
  const scan = await scans.findOne({ shareToken: token, isPublic: true });
  return scan || null;
}

export async function generateShareToken(scanId: string, userId: string): Promise<string> {
  const { randomBytes } = await import('crypto');
  const scans = scansCollection();
  const token = randomBytes(16).toString('hex');

  const result = await scans.findOneAndUpdate(
    { _id: new ObjectId(scanId), userId: new ObjectId(userId) },
    { $set: { isPublic: true, shareToken: token } },
    { returnDocument: 'after' }
  );

  if (!result) throw new Error('Scan not found');
  return token;
}

export async function revokeShareToken(scanId: string, userId: string): Promise<void> {
  const scans = scansCollection();
  await scans.updateOne(
    { _id: new ObjectId(scanId), userId: new ObjectId(userId) },
    { $set: { isPublic: false }, $unset: { shareToken: '' } }
  );
}
